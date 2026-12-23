import { expect, test, users } from '~/e2e/fixtures';

const longText = (name: string) =>
  [
    `<p>${name}<sup id="fnref:1"><a class="footnote-ref" data-id="${name}" href="#fn:1" data-reference-number="1">1</a></sup></p>`,
    '<p>Une ligne de texte.</p>'.repeat(60),
    `<ol class="footnotes"><li id="fn:1" data-id="${name}"><p>Note : ${name}</p></li></ol>`,
  ].join('');

test('Back after a footnote returns the reader to the text it was in', async ({ page, db }) => {
  const exhibition = await db.exhibition.create({
    data: {
      title: `Exposition annotée ${Date.now()}`,
      startText: longText('introduction'),
      endText: longText('conclusion'),
      status: 'PUBLISHED',
      publishedAt: new Date(),
      writerId: users.admin.id,
      items: {
        create: [
          {
            id: crypto.randomUUID(),
            sortOrder: 0,
            title: 'Une œuvre annotée',
            text: longText('œuvre'),
          },
          { id: crypto.randomUUID(), sortOrder: 1, title: null, text: longText('transition') },
        ],
      },
    },
  });

  const path = `/expositions/${exhibition.id}`;

  await page.emulateMedia({ reducedMotion: 'reduce' });

  await page.goto('/expositions');

  await page.goto(path);

  for (const name of ['introduction', 'œuvre', 'transition', 'conclusion']) {
    const passage = page.getByRole('paragraph').filter({ hasText: new RegExp(`^${name}`, 'u') });
    const note = page.getByText(`Note : ${name}`);

    await passage.getByRole('link', { name: '1' }).click();

    await expect(note).toBeInViewport();

    await expect(passage).not.toBeInViewport();

    await page.goBack();

    await expect(passage).toBeInViewport();

    await expect(note).not.toBeInViewport();

    await expect(page).toHaveURL(path);
  }

  await db.exhibition.delete({ where: { id: exhibition.id } });
});
