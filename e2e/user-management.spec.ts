import { expect, PIXEL, test } from './fixtures';
import type { Page } from '@playwright/test';

/** Pick a role for an account from its row's action menu in /dashboard/users. */
async function setRole(page: Page, email: string, roleLabel: string) {
  await page.goto('/dashboard/users');
  const row = page.getByRole('row').filter({ hasText: email });
  await row.getByRole('button', { name: 'Plus d’actions' }).click();
  await page.getByRole('menuitem', { name: 'Modifier le rôle' }).hover();
  await page.getByRole('menuitem', { name: roleLabel, exact: true }).click();
  await expect(page.getByText(`Rôle mis à jour vers ${roleLabel}`)).toBeVisible();
}

// A reader signed up for this test, so the seeded one keeps its role whatever happens here
test('an admin changes a reader’s role, which opens and closes the dashboard to them', async ({
  page,
  signIn,
  newReader,
}) => {
  await signIn('admin');
  await setRole(page, newReader.email, 'Administrateur');

  await signIn(newReader);
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'Tableau de bord', exact: true })).toBeVisible();

  await signIn('admin');
  await setRole(page, newReader.email, 'Utilisateur');

  await signIn(newReader);
  await page.goto('/dashboard');
  await expect(page.getByText('Accès non autorisé')).toBeVisible();
});

// A reader signed up for this test, so a broken refusal deletes no seed account
test('an admin cannot delete an account that wrote a notice, and the account still signs in', async ({
  page,
  signIn,
  newReader,
  db,
}) => {
  const { id: writerId } = await db.user.findUniqueOrThrow({ where: { email: newReader.email } });
  const notice = await db.artwork.create({
    data: { title: 'Notice d’un compte à supprimer', status: 'DRAFT', writerId },
  });

  await signIn('admin');
  await page.goto('/dashboard/users');
  const row = page.getByRole('row').filter({ hasText: newReader.email });
  await row.getByRole('button', { name: 'Plus d’actions' }).click();
  await page.getByRole('menuitem', { name: 'Supprimer' }).click();
  await page.getByRole('button', { name: 'Supprimer le compte' }).click();
  await expect(page.getByText('Suspendez-le plutôt.', { exact: false })).toBeVisible();

  await signIn(newReader);
  await db.artwork.delete({ where: { id: notice.id } });
});

test('an admin deletes a reader’s account, and their avatar file goes with it', async ({
  page,
  signIn,
  newReader,
  db,
}) => {
  await signIn(newReader);
  await page.goto('/profile');
  const fileChooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Changer' }).click();
  await (await fileChooser).setFiles({ name: 'moi.png', mimeType: 'image/png', buffer: PIXEL });
  const avatarUrl = async () =>
    (await db.user.findUniqueOrThrow({ where: { email: newReader.email } })).image ?? '';
  await expect.poll(avatarUrl).not.toBe('');
  const avatar = await avatarUrl();
  expect((await page.request.get(avatar)).ok()).toBe(true);

  await signIn('admin');
  await page.goto('/dashboard/users');
  const row = page.getByRole('row').filter({ hasText: newReader.email });
  await row.getByRole('button', { name: 'Plus d’actions' }).click();
  await page.getByRole('menuitem', { name: 'Supprimer' }).click();
  await page.getByRole('button', { name: 'Supprimer le compte' }).click();
  await expect(page.getByText('Utilisateur supprimé')).toBeVisible();

  expect((await page.request.get(avatar)).status()).toBe(404);
});
