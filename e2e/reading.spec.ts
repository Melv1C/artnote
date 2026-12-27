import { E2E_SERVER_ENV } from '~/scripts/e2e-env';

import { artists, expect, notices, places, test, users } from './fixtures';

test.describe('a reader', () => {
  test('finds the published notices, not the drafts', async ({ page }) => {
    await page.goto('/artworks');

    await expect(page.getByRole('heading', { name: notices.icarus.title })).toBeVisible();

    await expect(page.getByText(notices.empire.title)).toHaveCount(0);
  });

  test('sorts the notices by artist surname, not first name', async ({ page }) => {
    await page.goto('/artworks?sort=artist&order=asc');

    await expect(page.getByRole('heading', { name: notices.lamb.title })).toBeVisible();

    const titles = await page.getByRole('heading', { level: 2 }).allInnerTexts();

    expect(
      titles.filter(title =>
        [notices.census.title, notices.icarus.title, notices.lamb.title].includes(title),
      ),
    ).toStrictEqual([notices.census.title, notices.icarus.title, notices.lamb.title]);
  });

  test('sorts the notices by year, whatever words the date starts with', async ({ page }) => {
    const byYear = [notices.lamb.title, notices.icarus.title, notices.census.title];

    const listedTitles = async () => {
      await expect(page.getByRole('heading', { name: notices.lamb.title })).toBeVisible();

      const titles = await page.getByRole('heading', { level: 2 }).allInnerTexts();

      return titles.filter(title => byYear.includes(title));
    };

    await page.goto('/artworks?sort=year&order=asc');

    expect(await listedTitles()).toStrictEqual(byYear);

    await page.goto('/artworks?sort=year&order=desc');

    expect(await listedTitles()).toStrictEqual(byYear.toReversed());
  });

  test('sees every notice, newest first, from the home page', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('link', { name: 'Tout voir' }).click();

    await expect(page).toHaveURL(/\/artworks\?sort=published&order=desc$/u);

    await expect(page.getByRole('combobox', { name: 'Trier les notices' })).toHaveText(
      'Dernières publiées',
    );
  });

  test('reads a published notice', async ({ page }) => {
    await page.goto(`/artworks/${notices.icarus.id}`);

    await expect(page.getByRole('heading', { level: 1, name: notices.icarus.title })).toBeVisible();

    await expect(page.getByText('Icare, lui, disparaît')).toBeVisible();
  });

  test('describes the painting to search engines, escaping its text', async ({ page, db }) => {
    const title = `Icare ${Date.now()} </script><script>alert(1)</script>`;
    const { admin } = users;

    const artwork = await db.artwork.create({
      data: {
        title,
        creationYear: 'vers 1560',
        medium: 'Huile sur toile',
        dimensions: '73,5 × 112 cm',
        status: 'PUBLISHED',
        publishedAt: new Date(),
        writerId: admin.id,
        artists: { create: { artistId: artists.bruegel.id } },
      },
    });

    try {
      const response = await page.request.get(`/artworks/${artwork.id}`);

      const html = await response.text();

      const scripts = [
        ...html.matchAll(/<script type="application\/ld\+json"[^>]*>(?<json>.*?)<\/script>/gsu),
      ].map(match => JSON.parse(match.groups?.json ?? ''));

      expect(scripts).toHaveLength(1);

      expect(scripts[0]).toMatchObject({
        '@type': 'VisualArtwork',
        name: title,
        creator: [{ name: 'Pieter Bruegel l’Ancien' }],
        dateCreated: 'vers 1560',
        artMedium: 'Huile sur toile',
        size: '73,5 × 112 cm',
      });
    } finally {
      await db.artwork.delete({ where: { id: artwork.id } });
    }
  });

  test('lands on the URL with the slug from an old or outdated link', async ({ page }) => {
    const url = new RegExp(`/artworks/${notices.icarus.id}/paysage-avec-la-chute-d-icare$`, 'u');

    for (const link of [`/artworks/${notices.icarus.id}`, `/artworks/${notices.icarus.id}/old`]) {
      const response = await page.request.get(link, { maxRedirects: 0 });

      expect(response.status()).toBe(301);

      await page.goto(link);

      await expect(page).toHaveURL(url);

      await expect(
        page.getByRole('heading', { level: 1, name: notices.icarus.title }),
      ).toBeVisible();
    }
  });

  test("counts a view without changing the notice's modified date", async ({ page, db }) => {
    const where = { id: notices.icarus.id };

    const before = await db.artwork.findUniqueOrThrow({ where });

    await page.setExtraHTTPHeaders({ [E2E_SERVER_ENV.CLIENT_IP_HEADER]: '203.0.113.7' });

    try {
      await page.goto(`/artworks/${notices.icarus.id}`);

      await expect
        .poll(async () => {
          const { viewCount } = await db.artwork.findUniqueOrThrow({ where });

          return viewCount;
        })
        .toBe(before.viewCount + 1);

      const after = await db.artwork.findUniqueOrThrow({ where });

      expect(after.updatedAt).toEqual(before.updatedAt);
    } finally {
      await db.viewRecord.deleteMany({ where: { artworkId: notices.icarus.id } });

      await db.artwork.update({
        where,
        data: {
          viewCount: before.viewCount,
          lastViewedAt: before.lastViewedAt,
          updatedAt: before.updatedAt,
        },
      });
    }
  });

  test('cannot open a draft notice', async ({ page }) => {
    await page.goto(`/artworks/${notices.empire.id}`);

    await expect(page.getByText('Page introuvable')).toBeVisible();

    await expect(page.getByText(notices.empire.title)).toHaveCount(0);
  });

  test('cannot preview a draft notice', async ({ page }) => {
    await page.goto(`/artworks/${notices.empire.id}/preview`);

    await expect(page.getByText('Accès non autorisé')).toBeVisible();

    await expect(page.getByText(notices.empire.title)).toHaveCount(0);
  });
});

test.describe('the notices list filtered by a place', () => {
  test('shows the place filter and lets the reader remove it', async ({ page }) => {
    await page.goto(`/artworks?place=${encodeURIComponent(places.saintBavo.name)}`);

    await expect(page.getByRole('status').getByText('1 notice')).toBeAttached();

    const filter = page.getByRole('button', {
      name: `Retirer le filtre Lieu : ${places.saintBavo.name}`,
    });

    await expect(filter).toBeVisible();

    await filter.click();

    await expect(page).toHaveURL(/\/artworks$/u);

    await expect(filter).toHaveCount(0);

    await expect(page.getByRole('heading', { name: notices.icarus.title })).toBeVisible();
  });
});
