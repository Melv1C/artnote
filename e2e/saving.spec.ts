import { accounts, expect, notices, test } from './fixtures';

const noticeUrl = `/artworks/${notices.icarus.id}`;

test('a signed-out reader is asked to sign in to save a notice', async ({ page }) => {
  await page.goto(noticeUrl);
  // A click before React hydrates the page does nothing
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Se connecter' })).toBeVisible();
});

// Readers signed up for each test: tests running at the same time never share a saved list

test('a reader saves a notice, finds it saved after a reload, then removes it', async ({
  page,
  signIn,
  newReader,
}) => {
  await signIn(newReader);
  await page.goto(noticeUrl);
  await page.waitForLoadState('networkidle');

  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Enregistrée', exact: true })).toBeVisible();

  await page.reload();
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: 'Enregistrée', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Enregistrer', exact: true })).toBeVisible();
});

test('a reader finds a saved notice on its list and removes it there', async ({
  page,
  signIn,
  newReader,
}) => {
  await signIn(newReader);
  await page.goto(noticeUrl);
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Enregistrée', exact: true })).toBeVisible();

  await page.getByRole('button', { name: /^Compte de / }).click();
  await page.getByRole('menuitem', { name: 'Notices enregistrées' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Notices enregistrées' })).toBeVisible();
  await expect(page.getByRole('heading', { name: notices.icarus.title })).toBeVisible();

  await page.getByRole('button', { name: `Retirer ${notices.icarus.title}` }).click();
  await expect(page.getByRole('heading', { name: 'Aucune notice enregistrée' })).toBeVisible();
  await expect(page.getByRole('heading', { name: notices.icarus.title })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Voir les notices' })).toHaveAttribute(
    'href',
    '/artworks',
  );
});

test('a saved notice that leaves publication is hidden from the list until published again', async ({
  page,
  signIn,
  newReader,
  db,
}) => {
  const title = 'Notice enregistrée puis archivée';
  const [admin, reader] = await Promise.all([
    db.user.findUniqueOrThrow({ where: { email: accounts.admin } }),
    db.user.findUniqueOrThrow({ where: { email: newReader.email } }),
  ]);
  const artwork = await db.artwork.create({
    data: { title, status: 'PUBLISHED', publishedAt: new Date(), writerId: admin.id },
  });
  try {
    await db.savedArtwork.create({ data: { userId: reader.id, artworkId: artwork.id } });
    await signIn(newReader);

    await page.goto('/notices-enregistrees');
    await expect(page.getByRole('heading', { name: title })).toBeVisible();

    await db.artwork.update({ where: { id: artwork.id }, data: { status: 'ARCHIVED' } });
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Aucune notice enregistrée' })).toBeVisible();

    await db.artwork.update({ where: { id: artwork.id }, data: { status: 'PUBLISHED' } });
    await page.reload();
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
  } finally {
    // Deleting the notice deletes its saved rows too
    await db.artwork.delete({ where: { id: artwork.id } });
  }
});

test('a signed-out visitor of the list is asked to sign in', async ({ page }) => {
  await page.goto('/notices-enregistrees');
  await expect(page.getByRole('heading', { name: 'Connectez-vous' })).toBeVisible();
});
