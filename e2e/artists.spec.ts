import { artists, expect, test, users } from './fixtures';

test('a writer gives an artist dates as the sources state them', async ({ page, signIn }) => {
  const lastName = `Patinir ${Date.now()}`;

  await signIn('admin');

  await page.goto('/dashboard/artists/create');

  await page.getByLabel('Prénom *', { exact: true }).fill('Joachim');

  await page.getByLabel('Nom', { exact: true }).fill(lastName);

  await page.getByLabel('Date de naissance').fill('vers 1480');

  await page.getByLabel('Date de décès').fill('05/10/1524');

  await page.getByRole('button', { name: 'Créer' }).click();

  await expect(page.getByText('Artiste créé')).toBeVisible();

  const row = page.getByRole('row').filter({ hasText: lastName });

  await expect(row).toContainText('vers 1480');

  await expect(row).toContainText('05/10/1524');
});

test('a writer creates an artist known by a single name', async ({ page, signIn }) => {
  const name = `Giotto ${Date.now()}`;

  await signIn('admin');

  await page.goto('/dashboard/artists/create');

  await page.getByLabel('Prénom *', { exact: true }).fill(name);

  await page.getByRole('button', { name: 'Créer' }).click();

  await expect(page.getByText('Artiste créé')).toBeVisible();

  await expect(page.getByRole('row').filter({ hasText: name })).toBeVisible();
});

test('a writer formats an artist’s biography', async ({ page, signIn, db }) => {
  const { magritte } = artists;

  await signIn('admin');

  await page.goto(`/dashboard/artists/${magritte.id}`);

  const biography = page.getByRole('textbox', { name: 'Biographie', exact: true });

  await expect(biography).toHaveText('Peintre surréaliste belge.');

  try {
    await biography.click();

    await page.keyboard.press('ControlOrMeta+a');

    await page.getByRole('button', { name: 'Gras', exact: true }).click();

    await page.getByRole('button', { name: 'Modifier', exact: true }).click();

    await expect(page.getByText('Artiste modifié')).toBeVisible();

    await page
      .getByRole('row')
      .filter({ hasText: magritte.lastName })
      .getByRole('button', { name: 'Plus d’actions' })
      .click();

    await page.getByRole('menuitem', { name: 'Modifier' }).click();

    await expect(page).toHaveURL(new RegExp(`/dashboard/artists/${magritte.id}$`, 'u'));

    await expect(biography.locator('strong')).toHaveText('Peintre surréaliste belge.');
  } finally {
    await db.artist.update({
      where: { id: magritte.id },
      data: { biography: magritte.biography },
    });
  }
});

test('a writer sees how many notices credit an artist before deleting it', async ({
  page,
  signIn,
}) => {
  const name = artists.vanEyck.lastName;

  await signIn('admin');

  await page.goto('/dashboard/artists');

  const bruegel = page.getByRole('row').filter({ hasText: artists.bruegel.lastName });

  await expect(bruegel).toBeVisible();

  await page.getByLabel('Rechercher un artiste').fill(name);

  await expect(bruegel).toHaveCount(0);

  const row = page.getByRole('row').filter({ hasText: name });

  await row.getByRole('button', { name: 'Plus d’actions' }).click();

  await page.getByRole('menuitem', { name: 'Supprimer' }).click();

  await expect(
    page.getByText('Cet artiste est crédité dans 1 notice, qui perdra ce crédit.'),
  ).toBeVisible();
});

test('a writer sees the exhibition items that use an artist before deleting it', async ({
  page,
  signIn,
  db,
}) => {
  const { vanEyck } = artists;

  const exhibition = await db.exhibition.create({
    data: {
      title: 'Exposition en cours',
      status: 'DRAFT',
      writerId: users.admin.id,
      items: {
        create: ['Une toile', 'Une autre toile'].map((title, sortOrder) => ({
          id: crypto.randomUUID(),
          sortOrder,
          title,
          artists: { create: { artistId: vanEyck.id } },
        })),
      },
    },
  });

  await signIn('admin');

  await page.goto('/dashboard/artists');

  await page
    .getByRole('row')
    .filter({ hasText: vanEyck.lastName })
    .getByRole('button', { name: 'Plus d’actions' })
    .click();

  await page.getByRole('menuitem', { name: 'Supprimer' }).click();

  await expect(
    page.getByText(
      'Cet artiste est crédité dans 1 notice et 2 œuvres d’exposition, qui perdront ce crédit.',
    ),
  ).toBeVisible();

  await db.exhibition.delete({ where: { id: exhibition.id } });
});
