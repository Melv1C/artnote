import type { Page } from '@playwright/test';

import { E2E_SERVER_ENV } from '~/scripts/e2e-env';

import { expect, notices, places, terms, test } from './fixtures';

const REFUSED = 'Accès non autorisé';
// WARNING: without a graphics card, as in CI, the room takes seconds to draw
const OPENING = { timeout: 30_000 };

const doorOf = (page: Page) => page.getByRole('link', { name: 'Entrer dans la salle' });
const labelOf = (page: Page, title: string) => page.getByRole('button', { name: title });
const sheetOf = (page: Page, title: string) => page.getByRole('dialog', { name: title });

test('an admin enters the room from the notices page and walks to a painting', async ({
  page,
  signIn,
}) => {
  await signIn('admin');

  await page.goto('/artworks');

  await doorOf(page).click();

  await expect(page).toHaveURL('/salle');

  await expect(page.getByText('Cliquez sur une œuvre')).toBeVisible(OPENING);

  await expect(page.getByRole('banner')).toBeHidden();

  const { width, height } = page.viewportSize()!;

  await page.mouse.click(width / 2, height / 2);

  await expect(labelOf(page, notices.lamb.title)).toBeVisible(OPENING);

  await expect(page.getByText('Cliquez sur une œuvre')).toBeHidden();

  await expect(page).toHaveURL(`/salle#${notices.lamb.id}`);

  await page.mouse.click(width / 2, height / 2);

  await expect(sheetOf(page, notices.lamb.title)).toBeVisible();
});

test('the address of a painting opens the room in front of it', async ({ page, signIn }) => {
  await signIn('admin');

  await page.goto(`/salle#${notices.lamb.id}`);

  const label = labelOf(page, notices.lamb.title);

  await expect(label).toContainText('Jan van Eyck', OPENING);

  await expect(page.getByText('Cliquez sur une œuvre')).toBeHidden();
});

test('an admin reads a notice in the room, and the keyboard only walks once it is closed', async ({
  page,
  signIn,
}) => {
  await signIn('admin');

  await page.goto(`/salle#${notices.lamb.id}`);

  const label = labelOf(page, notices.lamb.title);
  const sheet = sheetOf(page, notices.lamb.title);

  await label.click(OPENING);

  await expect(sheet.getByRole('region', { name: notices.lamb.title })).toBeVisible();

  await expect(sheet.getByText('Jan van Eyck')).toBeVisible();

  await expect(sheet.getByText(places.saintBavo.name)).toBeVisible();

  await sheet.getByRole('button', { name: terms.polyptyque.label }).click();

  await expect(page.getByText(terms.polyptyque.definition)).toBeVisible();

  await page.keyboard.press('Escape');

  await sheet.getByRole('button', { name: 'l’Agneau sur un autel' }).click();

  const viewer = page.getByRole('dialog', { name: `Images de ${notices.lamb.title}` });

  await expect(viewer.getByText('Détail : l’Agneau sur un autel')).toBeVisible();

  await viewer.getByRole('button', { name: 'Fermer' }).click();

  await expect(viewer).toBeHidden();

  await page.keyboard.press('ArrowRight', { delay: 2000 });

  await sheet.getByRole('button', { name: 'Fermer' }).click();

  await expect(sheet).toBeHidden();

  await expect(label).not.toHaveAttribute('inert');

  await page.keyboard.down('ArrowRight');

  await expect(label).toHaveAttribute('inert', '', OPENING);

  await page.keyboard.up('ArrowRight');
});

for (const { device, ip } of [
  { device: 'a computer', ip: '203.0.113.80' },
  { device: 'an iPhone', ip: '203.0.113.81' },
]) {
  test(`on ${device}, an admin follows a notice to its page and comes back to its painting`, async ({
    page,
    signIn,
    db,
  }) => {
    const { id, title } = notices.lamb;
    const where = { id };

    const { viewCount, lastViewedAt, updatedAt } = await db.artwork.findUniqueOrThrow({ where });

    await page.setExtraHTTPHeaders({ [E2E_SERVER_ENV.CLIENT_IP_HEADER]: ip });

    await signIn('admin');

    await page.goto(`/salle#${id}`);

    const label = labelOf(page, title);
    const sheet = sheetOf(page, title);

    await label.click(OPENING);

    await expect(sheet.getByText('entouré de groupes de fidèles')).toBeVisible();

    await page.keyboard.press('Escape');

    await expect(sheet).toBeHidden();

    await label.click();

    try {
      await sheet.getByRole('link', { name: 'Voir la page de la notice' }).click();

      await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();

      await expect
        .poll(async () => {
          const after = await db.artwork.findUniqueOrThrow({ where });

          return after.viewCount;
        })
        .toBe(viewCount + 1);

      await page.goBack();

      await expect(page).toHaveURL(`/salle#${id}`);

      await expect(label).toBeVisible(OPENING);

      await expect(sheet).toBeHidden();
    } finally {
      await db.viewRecord.deleteMany({ where: { artworkId: id } });

      await db.artwork.update({ where, data: { viewCount, lastViewedAt, updatedAt } });
    }
  });
}

test('an admin on an iPhone is told to touch', async ({ page, signIn }) => {
  await signIn('admin');

  await page.goto('/salle');

  await expect(page.getByText('Touchez une œuvre')).toBeVisible(OPENING);
});

test('the keyboard walks, and the help goes away', async ({ page, signIn }) => {
  await signIn('admin');

  await page.goto('/salle');

  const help = page.getByText('Cliquez sur une œuvre');

  await expect(help).toBeVisible(OPENING);

  await page.keyboard.press('ArrowUp', { delay: 500 });

  await expect(help).toBeHidden(OPENING);
});

test('an anonymous reader and a signed-in one are refused', async ({ page, signIn }) => {
  await page.goto('/artworks');

  await expect(page.getByRole('heading', { level: 1, name: 'Notices' })).toBeVisible();

  await expect(doorOf(page)).toHaveCount(0);

  await page.goto('/salle');

  await expect(page.getByText(REFUSED)).toBeVisible();

  await signIn('user');

  await page.goto('/artworks');

  await expect(page.getByRole('button', { name: 'Se connecter' })).toHaveCount(0);

  await expect(doorOf(page)).toHaveCount(0);

  await page.goto('/salle');

  await expect(page.getByText(REFUSED)).toBeVisible();
});

test('a browser without 3D is led to the notices list', async ({ page, signIn }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });

  await signIn('admin');

  await page.goto('/salle');

  await expect(page.getByText('La salle ne peut pas s’ouvrir')).toBeVisible();

  await page.getByRole('link', { name: 'Parcourir les notices' }).click();

  await expect(page).toHaveURL('/artworks');
});
