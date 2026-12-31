import type { Page } from '@playwright/test';

import { expect, images, terms, test, users } from './fixtures';

const REJECTED =
  '<script>alert(1)</script><img src="x" onerror="alert(1)"><iframe></iframe>' +
  '<p><a href="https://a.be/" title="> https://evil">x</a> " onmouseover="alert(1)" x="</p><p>" ></p>';

const text = (name: string) =>
  `<p onclick="alert(1)">Texte : <strong>${name}</strong> <a href="javascript:alert(1)">piège</a></p>${REJECTED}`;

async function servedText(page: Page, path: string) {
  const response = await page.request.get(path);

  return page.evaluate(
    html => {
      const { body } = new DOMParser().parseFromString(html, 'text/html');

      for (const script of body.querySelectorAll('script')) {
        script.remove();
      }

      return body.innerHTML;
    },
    await response.text(),
  );
}

async function editorScripts(page: Page) {
  const urls = await page.evaluate(() =>
    performance
      .getEntriesByType('resource')
      .map(({ name }) => name)
      .filter(name => new URL(name).pathname.endsWith('.js')),
  );

  expect(urls).not.toHaveLength(0);

  const sources = await Promise.all(
    urls.map(async url => {
      const response = await page.request.get(url);

      return { url, source: await response.text() };
    }),
  );

  return sources.filter(({ source }) => source.includes('ProseMirror')).map(({ url }) => url);
}

test('a notice arrives with its text, filtered, and without the editor', async ({ page, db }) => {
  const artwork = await db.artwork.create({
    data: {
      title: `Notice servie ${Date.now()}`,
      status: 'PUBLISHED',
      publishedAt: new Date(),
      writerId: users.admin.id,
      notice: `${text('notice')}<p>Un <span data-term-id="${terms.polyptyque.id}">polyptyque</span>.</p>`,
      sources: text('bibliographie'),
      terms: { create: { termId: terms.polyptyque.id } },
      images: {
        create: { imageId: images.lamb.id, sortOrder: 0, isMain: true, legend: text('légende') },
      },
    },
  });

  try {
    const html = await servedText(page, `/artworks/${artwork.id}`);

    for (const name of ['notice', 'bibliographie', 'légende']) {
      expect(html).toContain(`Texte : <strong>${name}</strong>`);
    }

    expect(html).toMatch(/<span[^>]*role="button"[^>]*>polyptyque<\/span>/u);

    expect(html).not.toMatch(/alert\(1\)|<iframe/u);

    await page.goto(`/artworks/${artwork.id}`);

    await expect(page.getByText('Texte : notice')).toBeVisible();

    expect(await editorScripts(page)).toStrictEqual([]);
  } finally {
    await db.artwork.delete({ where: { id: artwork.id } });
  }
});

test('an exhibition arrives with its texts, filtered, and without the editor', async ({
  page,
  db,
}) => {
  const exhibition = await db.exhibition.create({
    data: {
      title: `Exposition servie ${Date.now()}`,
      startText: text('introduction'),
      endText: text('conclusion'),
      bibliography: text('bibliographie'),
      status: 'PUBLISHED',
      publishedAt: new Date(),
      writerId: users.admin.id,
      items: {
        create: [
          { id: crypto.randomUUID(), sortOrder: 0, title: 'Une œuvre', text: text('œuvre') },
          { id: crypto.randomUUID(), sortOrder: 1, title: null, text: text('transition') },
        ],
      },
    },
  });

  try {
    const html = await servedText(page, `/expositions/${exhibition.id}`);

    for (const name of ['introduction', 'œuvre', 'transition', 'conclusion', 'bibliographie']) {
      expect(html).toContain(`Texte : <strong>${name}</strong>`);
    }

    expect(html).not.toMatch(/alert\(1\)|<iframe/u);

    await page.goto(`/expositions/${exhibition.id}`);

    await expect(page.getByText('Texte : introduction')).toBeAttached();

    expect(await editorScripts(page)).toStrictEqual([]);
  } finally {
    await db.exhibition.delete({ where: { id: exhibition.id } });
  }
});
