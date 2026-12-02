import { expect, notices, test } from './fixtures';

const noticeUrl = `/artworks/${notices.icarus.id}`;

test('a signed-out reader is asked to sign in to save a notice', async ({ page }) => {
  await page.goto(noticeUrl);
  // A click before React hydrates the page does nothing
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Se connecter' })).toBeVisible();
});

test('a reader saves a notice, finds it saved after a reload, then removes it', async ({
  page,
  signIn,
}) => {
  await signIn('user');
  await page.goto(noticeUrl);
  await page.waitForLoadState('networkidle');

  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Enregistrée', exact: true })).toBeVisible();

  await page.reload();
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: 'Enregistrée', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Enregistrer', exact: true })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('button', { name: 'Enregistrer', exact: true })).toBeVisible();
});
