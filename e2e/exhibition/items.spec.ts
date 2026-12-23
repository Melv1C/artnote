import type { Page } from '@playwright/test';

import { artists, expect, PIXEL, places, test, users } from '~/e2e/fixtures';

const item = (page: Page, position: number) =>
  page.getByRole('group', { name: `Œuvre ${position}`, exact: true });

async function addItem(page: Page, position: number, title: string) {
  await page.getByRole('button', { name: 'Ajouter une œuvre' }).click();

  await item(page, position).getByLabel('Titre de l’œuvre *', { exact: true }).fill(title);
}

test('a writer adds and reorders items, and readers see them in that order', async ({
  page,
  browser,
  signIn,
  db,
}) => {
  const title = `Série d’œuvres ${Date.now()}`;
  const { magritte } = artists;
  const { groeninge } = places;

  await signIn('admin');

  await page.goto('/dashboard/expositions/create');

  await page.getByLabel('Titre *', { exact: true }).fill(title);

  await page
    .getByRole('textbox', { name: 'Texte d’introduction', exact: true })
    .fill('Une introduction à la série.');

  await addItem(page, 1, 'La première toile');

  const first = item(page, 1);

  const fileChooser = page.waitForEvent('filechooser');

  await first.getByRole('button', { name: 'Choisir une image' }).click();

  const chooser = await fileChooser;

  await chooser.setFiles({ name: 'toile.png', mimeType: 'image/png', buffer: PIXEL });

  await expect(first.getByRole('button', { name: 'Remplacer l’image' })).toBeVisible();

  await first.getByRole('button', { name: 'Sélectionner des artistes…' }).click();

  await page.getByRole('option', { name: `${magritte.firstName} ${magritte.lastName}` }).click();

  await page.keyboard.press('Escape');

  await expect(first.getByRole('button', { name: '1 artiste' })).toBeFocused();

  await first.getByRole('button', { name: 'Sélectionner un lieu…' }).click();

  await page.getByRole('option', { name: groeninge.name }).click();

  await first.getByRole('textbox', { name: 'Texte de l’œuvre 1' }).fill('Un texte propre.');

  await first.getByRole('textbox', { name: 'Légende de l’œuvre 1' }).fill('Une légende propre');

  await first.getByRole('textbox', { name: 'Source de l’œuvre 1' }).fill('Une source propre');

  await addItem(page, 2, 'La seconde toile');

  await page.getByRole('button', { name: 'Déplacer l’œuvre 2' }).focus();

  await page.keyboard.press('Space');

  await page.keyboard.press('ArrowUp');

  await page.keyboard.press('Space');

  await expect(item(page, 1).getByLabel('Titre de l’œuvre *', { exact: true })).toHaveValue(
    'La seconde toile',
  );

  await page.getByRole('combobox', { name: 'Statut', exact: true }).click();

  await page.getByRole('option', { name: 'Publiée', exact: true }).click();

  await page.getByRole('button', { name: 'Créer', exact: true }).click();

  await expect(page.getByText('Exposition créée')).toBeVisible();

  const { id } = await db.exhibition.findFirstOrThrow({ where: { title } });

  const reader = await browser.newPage({ reducedMotion: 'reduce' });

  await reader.goto(`/expositions/${id}`);

  await expect(reader.getByRole('heading', { level: 2 })).toHaveText([
    'La seconde toile',
    'La première toile',
  ]);

  const section = reader.getByRole('region', { name: 'La première toile' });

  await expect(section.getByText(`${magritte.firstName} ${magritte.lastName}`)).toBeVisible();

  await expect(section.getByText('Un texte propre.')).toBeVisible();

  await expect(section.getByText(groeninge.name)).toBeVisible();

  await expect(section.getByText('Une légende propre')).toBeVisible();

  await expect(section.getByText('Une source propre')).toBeVisible();

  await expect(section.getByRole('img', { name: 'La première toile' })).toBeVisible();

  const anchor = (await section.getAttribute('id')) ?? '';

  await page.getByRole('link', { name: title }).click();

  await page.getByRole('button', { name: 'Supprimer l’œuvre 1' }).click();

  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();

  await expect(page.getByText('Exposition modifiée')).toBeVisible();

  await reader.setViewportSize({ width: 800, height: 300 });

  await reader.goto('/expositions');

  await reader.goto(`/expositions/${id}#${anchor}`);

  await expect(reader.getByRole('heading', { level: 2 })).toHaveText(['La première toile']);

  await expect(section).toHaveAttribute('id', anchor);

  await expect(section.getByText('Un texte propre.')).toBeVisible();

  await expect(section.getByText(groeninge.name)).toBeVisible();

  await expect(section).toBeInViewport();

  await expect(reader.getByRole('heading', { level: 1 })).not.toBeInViewport();

  await reader.close();
});

test('a writer leaving an unsaved exhibition is asked first', async ({ page, signIn }) => {
  await signIn('admin');

  await page.goto('/dashboard/expositions/create');

  await addItem(page, 1, 'Une œuvre jamais enregistrée');

  const leave = page.getByRole('button', { name: 'Annuler', exact: true }).last();

  await leave.click();

  const dialog = page.getByRole('alertdialog', { name: 'Quitter sans enregistrer ?' });

  await expect(dialog).toBeVisible();

  await dialog.getByRole('button', { name: 'Annuler' }).click();

  await expect(item(page, 1).getByLabel('Titre de l’œuvre *', { exact: true })).toHaveValue(
    'Une œuvre jamais enregistrée',
  );

  await leave.click();

  await dialog.getByRole('button', { name: 'Quitter sans enregistrer' }).click();

  await expect(page).toHaveURL(/\/dashboard\/expositions$/u);
});

test('the published list does not send the exhibitions’ texts', async ({ page, db }) => {
  const { admin } = users;
  const title = `Exposition listée ${Date.now()}`;

  const exhibition = await db.exhibition.create({
    data: {
      title,
      startText: '<p>Un texte réservé à la page</p>',
      status: 'PUBLISHED',
      publishedAt: new Date(),
      writerId: admin.id,
    },
  });

  try {
    const response = await page.request.get('/expositions');

    const html = await response.text();

    expect(html).toContain(title);

    expect(html).not.toContain('Un texte réservé à la page');
  } finally {
    await db.exhibition.delete({ where: { id: exhibition.id } });
  }
});

test('a writer removes an item’s image, and its legend and source go with it', async ({
  page,
  browser,
  signIn,
  db,
}) => {
  const { id } = await db.exhibition.create({
    data: {
      title: `Exposition sans image ${Date.now()}`,
      status: 'PUBLISHED',
      publishedAt: new Date(),
      writerId: users.admin.id,
      items: {
        create: {
          id: crypto.randomUUID(),
          sortOrder: 0,
          title: 'La toile retirée',
          legend: '<p>Une légende</p>',
          source: '<p>Une source</p>',
          image: { create: { url: 'https://example.com/toile-retiree.png' } },
        },
      },
    },
  });

  await signIn('admin');

  await page.goto(`/dashboard/expositions/${id}`);

  await page.getByRole('button', { name: 'La toile retirée', exact: true }).click();

  const first = item(page, 1);
  const legend = first.getByRole('textbox', { name: 'Légende de l’œuvre 1' });
  const source = first.getByRole('textbox', { name: 'Source de l’œuvre 1' });

  await expect(legend).toHaveText('Une légende');

  await expect(source).toHaveText('Une source');

  await first.getByRole('button', { name: 'Retirer l’image' }).click();

  await expect(first.getByRole('button', { name: 'Choisir une image' })).toBeVisible();

  await expect(legend).toHaveCount(0);

  await expect(source).toHaveCount(0);

  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();

  await expect(page.getByText('Exposition modifiée')).toBeVisible();

  const saved = await db.exhibitionItem.findFirstOrThrow({ where: { exhibitionId: id } });

  expect(saved).toMatchObject({ imageId: null, legend: null, source: null });

  const reader = await browser.newPage({ reducedMotion: 'reduce' });

  await reader.goto(`/expositions/${id}`);

  const section = reader.getByRole('region', { name: 'La toile retirée' });

  await expect(section).toBeVisible();

  await expect(section.getByRole('img')).toHaveCount(0);

  await reader.close();

  await db.exhibition.delete({ where: { id } });

  await db.image.deleteMany({ where: { url: 'https://example.com/toile-retiree.png' } });
});
