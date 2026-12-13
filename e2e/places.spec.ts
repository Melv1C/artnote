import { expect, places, test } from './fixtures';

// This test moves a seed place: put it back for a rerun
test.afterEach(async ({ db }) => {
  const { latitude, longitude } = places.groeninge;
  await db.place.update({ where: { id: places.groeninge.id }, data: { latitude, longitude } });
});

test('a writer moves a place and finds the new position when editing it again', async ({
  page,
  signIn,
}) => {
  await signIn('admin');
  await page.goto(`/dashboard/places/${places.groeninge.id}`);

  await page.getByLabel('Latitude *').fill('51.2051');
  await page.getByLabel('Longitude *').fill('3.2253');
  await page.getByRole('button', { name: 'Modifier' }).click();
  await expect(page.getByText('Lieu modifié')).toBeVisible();
  await expect(page).toHaveURL(/\/dashboard\/places$/);

  // Opened again from the list, the form shows the saved position, not the page as first opened
  const groeninge = page.getByRole('row').filter({ hasText: places.groeninge.name });
  await groeninge.getByRole('button', { name: 'Plus d’actions' }).click();
  await page.getByRole('menuitem', { name: 'Modifier' }).click();
  await expect(page).toHaveURL(new RegExp(`/dashboard/places/${places.groeninge.id}$`));
  await expect(page.getByLabel('Latitude *')).toHaveValue('51.2051');
  await expect(page.getByLabel('Longitude *')).toHaveValue('3.2253');
});

test('a writer sees how many notices a place holds before deleting it', async ({
  page,
  signIn,
}) => {
  const { name } = places.saintBavo;
  await signIn('admin');
  await page.goto('/dashboard/places');
  await waitForHydration(page);
  const fineArts = page.getByRole('row').filter({ hasText: places.fineArts.name });
  await expect(fineArts).toBeVisible();
  await page.getByLabel('Rechercher un lieu').fill(name);
  await expect(fineArts).toHaveCount(0);

  const row = page.getByRole('row').filter({ hasText: name });
  await row.getByRole('button', { name: 'Plus d’actions' }).click();
  await page.getByRole('menuitem', { name: 'Supprimer' }).click();
  await expect(page.getByText('Ce lieu conserve 1 notice, qui n’aura plus de lieu.')).toBeVisible();
  await page.getByRole('button', { name: 'Annuler' }).click();
});
