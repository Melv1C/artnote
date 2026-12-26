import type { Page } from '@playwright/test';

import { expect, notices, test } from './fixtures';

const REFUSED = 'Accès non autorisé';
// WARNING: without a graphics card, as in CI, the room takes seconds to draw
const OPENING = { timeout: 30_000 };

const doorOf = (page: Page) => page.getByRole('link', { name: 'Entrer dans la salle' });
const labelOf = (page: Page, title: string) => page.getByRole('link', { name: title });

test('an admin enters the room from the notices page and walks to a painting', async ({
  page,
  signIn,
}) => {
  await signIn('admin');

  await page.goto('/artworks');

  await doorOf(page).click();

  await expect(page).toHaveURL('/salle');

  await expect(page.getByText('Ouverture de la salle…')).toBeHidden(OPENING);

  await expect(page.getByText('Cliquez sur une œuvre')).toBeVisible();

  await expect(page.getByRole('banner')).toBeHidden();

  const { width, height } = page.viewportSize()!;

  await page.mouse.click(width / 2, height / 2);

  await expect(labelOf(page, notices.lamb.title)).toBeVisible(OPENING);

  await expect(page.getByText('Cliquez sur une œuvre')).toBeHidden();

  await expect(page).toHaveURL(`/salle#${notices.lamb.id}`);
});

test('the address of a painting opens the room in front of it', async ({ page, signIn }) => {
  await signIn('admin');

  await page.goto(`/salle#${notices.lamb.id}`);

  const label = labelOf(page, notices.lamb.title);

  await expect(label).toContainText('Jan van Eyck', OPENING);

  await expect(page.getByText('Cliquez sur une œuvre')).toBeHidden();

  await label.click();

  await expect(page.getByRole('heading', { level: 1, name: notices.lamb.title })).toBeVisible();
});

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
