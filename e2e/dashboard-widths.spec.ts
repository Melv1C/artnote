import type { Locator, Page } from '@playwright/test';

import { expect, notices, places, startNotice, test } from './fixtures';

async function expectNoSidewaysScroll(page: Page) {
  const overflows = await page.evaluate(() =>
    [document.documentElement, ...document.querySelectorAll('[data-slot=table-container]')].map(
      box => box.scrollWidth - box.clientWidth,
    ),
  );

  expect(overflows.every(overflow => overflow <= 0)).toBe(true);
}

const LISTS = [
  { path: '/dashboard/artworks', name: notices.lamb.title, search: 'Rechercher par titre' },
  { path: '/dashboard/artists', name: 'Jan van Eyck', search: 'Rechercher un artiste' },
  { path: '/dashboard/places', name: places.groeninge.name, search: 'Rechercher un lieu' },
  { path: '/dashboard/terms', name: 'glacis', search: 'Rechercher un terme' },
  { path: '/dashboard/users', name: 'Lecteur ArtNote', search: 'Rechercher par nom' },
];

async function widthOf(locator: Locator) {
  const box = await locator.boundingBox();

  return box?.width ?? 0;
}

for (const { label, viewport, phone } of [
  { label: 'a phone', viewport: { width: 390, height: 844 }, phone: true },
  { label: 'a tablet', viewport: { width: 768, height: 1024 }, phone: false },
  { label: 'a small laptop', viewport: { width: 1024, height: 768 }, phone: false },
]) {
  test.describe(`an admin on ${label}`, () => {
    test.use({ viewport, isMobile: phone, hasTouch: phone });

    test.beforeEach(async ({ signIn }) => {
      await signIn('admin');
    });

    test('reads the dashboard home without scrolling sideways', async ({ page }) => {
      await page.goto('/dashboard');

      await expect(page.getByRole('heading', { name: 'Reprendre l’écriture' })).toBeVisible();

      await expectNoSidewaysScroll(page);
    });

    for (const { path, name, search } of LISTS) {
      test(`reaches a row’s actions in ${path} without scrolling sideways`, async ({ page }) => {
        await page.goto(path);

        const menu = page
          .getByRole('row')
          .filter({ hasText: name })
          .getByRole('button', { name: 'Plus d’actions' });

        await expect(menu).toBeVisible();

        const box = await menu.boundingBox();

        expect((box?.x ?? Infinity) + (box?.width ?? 0)).toBeLessThanOrEqual(viewport.width);

        await expectNoSidewaysScroll(page);

        await expect
          .poll(async () => widthOf(page.getByRole('textbox', { name: search })))
          .toBeGreaterThanOrEqual(200);
      });
    }

    if (!phone) {
      test('writes a notice with the side cards under the text, not squeezing it', async ({
        page,
      }) => {
        await page.goto(`/dashboard/artworks/${notices.icarus.id}/edit`);

        const text = page.getByRole('textbox', { name: 'Notice', exact: true });
        const publication = page.getByRole('heading', { name: 'Publication' });

        await expect(publication).toBeVisible();

        const textBox = await text.boundingBox();

        const publicationBox = await publication.boundingBox();

        expect(publicationBox?.y ?? 0).toBeGreaterThan((textBox?.y ?? 0) + (textBox?.height ?? 0));
      });
    }

    test('tells administrators apart in the accounts list', async ({ page }) => {
      await page.goto('/dashboard/users');

      const admin = page.getByRole('row').filter({ hasText: 'Admin ArtNote' });

      await expect(admin.getByText('Administrateur').filter({ visible: true })).toHaveCount(1);
    });
  });
}

test('an admin reads a long notice title in full, with its date, on every width and the home', async ({
  page,
  signIn,
  db,
}) => {
  const title = `Une notice au titre assez long pour passer à la ligne dans la liste du tableau de bord, quelle que soit sa largeur ${Date.now()}`;

  await signIn('admin');

  await startNotice(page, title);

  await page.getByRole('button', { name: 'Créer la notice' }).click();

  await expect(page).toHaveURL(/\/dashboard\/artworks$/u);

  try {
    const list = page.getByRole('table', { name: 'Mes notices' });
    const row = list.getByRole('row').filter({ hasText: title });

    for (const width of [390, 768, 1024, 1100, 1180, 1226, 1280, 1440]) {
      await page.setViewportSize({ width, height: 900 });

      await expect(row.getByText(/il y a/u).filter({ visible: true }), `${width}px`).toHaveCount(1);

      const cut = await list
        .locator('a.work-title')
        .evaluateAll(
          links =>
            links.filter(
              link => link.scrollWidth > link.clientWidth || link.scrollHeight > link.clientHeight,
            ).length,
        );

      expect(cut, `titles cut at ${width}px`).toBe(0);
    }

    await page.setViewportSize({ width: 390, height: 844 });

    await page.goto('/dashboard');

    const recent = page.getByRole('region', { name: 'Reprendre l’écriture' });

    await expect(recent.getByText(title)).toBeVisible();

    const cutOnHome = await recent
      .locator('.work-title')
      .evaluateAll(titles => titles.filter(cut => cut.scrollWidth > cut.clientWidth).length);

    expect(cutOnHome, 'titles cut on the dashboard home').toBe(0);
  } finally {
    await db.artwork.deleteMany({ where: { title } });
  }
});
