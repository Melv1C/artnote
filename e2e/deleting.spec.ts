import { expect, notices, places, startNotice, test, users } from './fixtures';

test('a writer confirms in the page before a notice is deleted', async ({ page, signIn }) => {
  const title = `Notice à supprimer ${Date.now()}`;

  await signIn('admin');

  await startNotice(page, title);

  await page.getByRole('button', { name: 'Créer la notice' }).click();

  await expect(page).toHaveURL(/\/dashboard\/artworks$/u);

  const row = page.getByRole('row').filter({ hasText: title });

  const openMenu = async () => {
    await row.getByRole('button', { name: 'Plus d’actions' }).click();

    await page.getByRole('menuitem', { name: 'Supprimer' }).click();
  };

  await openMenu();

  const dialog = page.getByRole('alertdialog', { name: `Supprimer « ${title} » ?` });

  await expect(dialog).toBeVisible();

  await dialog.getByRole('button', { name: 'Annuler' }).click();

  await expect(dialog).toHaveCount(0);

  await expect(row).toBeVisible();

  await openMenu();

  await dialog.getByRole('button', { name: 'Supprimer la notice' }).click();

  await expect(page.getByText('Notice supprimée')).toBeVisible();

  await expect(row).toHaveCount(0);
});

test('a writer deletes an exhibition, and its notice and place stay', async ({
  page,
  browser,
  signIn,
  db,
}) => {
  const title = `Exposition à supprimer ${Date.now()}`;

  const { id } = await db.exhibition.create({
    data: {
      title,
      status: 'PUBLISHED',
      publishedAt: new Date(),
      writerId: users.admin.id,
      items: {
        create: {
          id: crypto.randomUUID(),
          sortOrder: 0,
          title: 'Une œuvre liée',
          artworkId: notices.icarus.id,
          placeId: places.groeninge.id,
        },
      },
    },
  });

  const reader = await browser.newPage();

  await reader.goto(`/expositions/${id}`);

  await expect(reader.getByRole('heading', { level: 1, name: title })).toBeVisible();

  await signIn('admin');

  await page.goto('/dashboard/expositions');

  const row = page.getByRole('listitem').filter({ hasText: title });

  await row.getByRole('button', { name: 'Plus d’actions' }).click();

  await page.getByRole('menuitem', { name: 'Supprimer' }).click();

  await page
    .getByRole('alertdialog', { name: `Supprimer « ${title} » ?` })
    .getByRole('button', { name: 'Supprimer l’exposition' })
    .click();

  await expect(page.getByText('Exposition supprimée')).toBeVisible();

  await expect(row).toHaveCount(0);

  await reader.reload();

  await expect(reader.getByText('Page introuvable')).toBeVisible();

  await reader.goto(`/artworks/${notices.icarus.id}`);

  await expect(reader.getByRole('heading', { level: 1, name: notices.icarus.title })).toBeVisible();

  await page.goto(`/dashboard/places/${places.groeninge.id}`);

  await expect(page.getByLabel('Nom *')).toHaveValue(places.groeninge.name);

  await reader.close();
});

test('a writer cannot delete another writer’s exhibition', async ({ page, signIn, db }) => {
  const own = await db.exhibition.create({
    data: {
      title: `Exposition de la rédactrice ${Date.now()}`,
      status: 'DRAFT',
      writerId: users.writer.id,
    },
  });

  await signIn('writer');

  await page.goto('/dashboard/expositions');

  const row = page.getByRole('listitem').filter({ hasText: own.title });

  await row.getByRole('button', { name: 'Plus d’actions' }).click();

  await page.getByRole('menuitem', { name: 'Supprimer' }).click();

  await db.exhibition.update({ where: { id: own.id }, data: { writerId: users.admin.id } });

  await page.getByRole('button', { name: 'Supprimer l’exposition' }).click();

  await expect(page.getByText('L’exposition n’a pas pu être supprimée.')).toBeVisible();

  await db.exhibition.delete({ where: { id: own.id } });
});
