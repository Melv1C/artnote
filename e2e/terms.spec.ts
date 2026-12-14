import type { Page } from '@playwright/test';
import { accounts, expect, notices, startNotice, test, waitForHydration } from './fixtures';

/**
 * Search the glossary for `label` and wait until the list shows only its matches: a row's menu
 * opened before then closes when the list refreshes.
 */
async function searchTerm(page: Page, label: string) {
  const seedTerm = page.getByRole('row').filter({ hasText: 'glacis' });
  await expect(seedTerm).toBeVisible();
  await page.getByLabel('Rechercher un terme').fill(label);
  await expect(seedTerm).toHaveCount(0);
}

test('an admin creates, edits and deletes a term', async ({ page, signIn }) => {
  // Unique to each run: a retry finds the term the first try created
  const label = `Empâtement ${Date.now()}`;
  await signIn('admin');
  await page.goto('/dashboard');
  await page.getByRole('link', { name: 'Glossaire' }).click();
  await expect(page.getByRole('heading', { name: 'Glossaire' })).toBeVisible();
  await page.getByRole('link', { name: 'Nouveau terme' }).click();
  await waitForHydration(page);

  await page.getByLabel('Libellé *').fill(label);
  await page.getByLabel('Définition *').fill('Couche de peinture épaisse.');
  await page.getByRole('button', { name: 'Créer' }).click();
  await expect(page.getByText('Terme créé')).toBeVisible();

  // The search ignores case and accents
  await page.getByLabel('Rechercher un terme').fill(label.replace('â', 'a').toLowerCase());
  const row = page.getByRole('row').filter({ hasText: label });
  await expect(row).toContainText('Couche de peinture épaisse.');
  await expect(row).toContainText('0 notice');

  // A second term with the same label, ignoring case and accents, is refused
  await page.goto('/dashboard/terms/create');
  await page.getByLabel('Libellé *').fill(label.replace('â', 'a').toUpperCase());
  await page.getByLabel('Définition *').fill('Doublon.');
  await page.getByRole('button', { name: 'Créer' }).click();
  await expect(page.getByText('Un terme porte déjà ce libellé.')).toBeVisible();

  await page.goto('/dashboard/terms');
  await searchTerm(page, label);
  await row.getByRole('button', { name: 'Plus d’actions' }).click();
  await page.getByRole('menuitem', { name: 'Modifier' }).click();
  await waitForHydration(page);
  await page
    .getByLabel('Définition *')
    .fill('Couche de peinture épaisse qui garde la trace du pinceau.');
  await page.getByRole('button', { name: 'Modifier' }).click();
  await expect(page.getByText('Terme modifié')).toBeVisible();

  await searchTerm(page, label);
  await expect(row).toContainText('garde la trace du pinceau');

  // Opened again from the list, the form shows the saved definition, not the page as first opened
  await row.getByRole('button', { name: 'Plus d’actions' }).click();
  await page.getByRole('menuitem', { name: 'Modifier' }).click();
  await expect(page.getByLabel('Définition *')).toHaveValue(
    'Couche de peinture épaisse qui garde la trace du pinceau.',
  );
  await page.getByRole('button', { name: 'Annuler' }).last().click();

  await searchTerm(page, label);
  await row.getByRole('button', { name: 'Plus d’actions' }).click();
  await page.getByRole('menuitem', { name: 'Supprimer' }).click();
  await expect(page.getByText('Ce terme est utilisé dans 0 notice.')).toBeVisible();
  await page.getByRole('button', { name: 'Supprimer', exact: true }).click();
  await expect(page.getByText('Terme supprimé')).toBeVisible();
  await expect(page.getByText('Aucun terme trouvé.')).toBeVisible();
});

test('a signed-in reader is refused from the glossary', async ({ page, signIn }) => {
  await signIn('user');
  await page.goto('/dashboard/terms');
  await expect(page.getByText('Accès non autorisé')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Glossaire' })).toHaveCount(0);
});

test('a writer links words of a notice to terms, and the glossary counts the notice', async ({
  page,
  signIn,
  db,
}) => {
  const title = `Notice aux termes ${Date.now()}`;
  const newLabel = `Repentir ${Date.now()}`;
  await signIn('admin');
  await startNotice(page, title);
  const notice = page.getByRole('textbox', { name: 'Notice' });
  const termButton = page.getByRole('button', { name: 'Terme' });
  const selectBack = async (text: string) => {
    for (const _ of text) await page.keyboard.press('Shift+ArrowLeft');
  };

  // Only the notice field marks terms, not the bibliography
  await expect(termButton).toHaveCount(1);
  // Marking starts from a selection
  await notice.click();
  await page.keyboard.type('Un sfumato');
  await expect(termButton).toBeDisabled();
  await selectBack('sfumato');
  await termButton.click();
  // The palette searches the selection and shows the start of each definition
  await expect(page.getByRole('combobox')).toHaveValue('sfumato');
  await page.getByRole('option', { name: /sfumato.*adoucit les contours/ }).click();
  // The closing palette keeps the focus until its animation ends: keys typed before are lost
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(notice).toBeFocused();

  await page.keyboard.press('End');
  await page.keyboard.type(` et un ${newLabel}`);
  await selectBack(newLabel);
  await termButton.click();
  await page.getByRole('option', { name: `Créer le terme « ${newLabel} »` }).click();
  await expect(page.getByLabel('Libellé *')).toHaveValue(newLabel);
  await page.getByLabel('Définition *').fill('Changement fait par le peintre en cours de travail.');
  await page.getByRole('button', { name: 'Créer', exact: true }).click();
  await expect(page.getByText('Terme créé')).toBeVisible();

  const marks = notice.locator('span[data-term-id]');
  await expect(marks).toHaveText(['sfumato', newLabel]);
  await page.getByRole('button', { name: 'Créer la notice' }).click();
  await expect(page).toHaveURL(/\/dashboard\/artworks$/);

  // The marks survive a reload of the editor
  await page.getByRole('row').filter({ hasText: title }).getByRole('link', { name: title }).click();
  await expect(marks).toHaveText(['sfumato', newLabel]);

  await page.goto('/dashboard/terms');
  for (const label of ['sfumato', newLabel]) {
    await page.getByLabel('Rechercher un terme').fill(label);
    await expect(page.getByRole('row').filter({ hasText: label })).toContainText('1 notice');
  }

  // Leave the seed term's count as it was
  await db.artwork.deleteMany({ where: { title } });
});

test('a reader opens the definition of a marked term', async ({ page }) => {
  await page.goto(`/artworks/${notices.lamb.id}`);
  const term = page.getByRole('button', { name: 'polyptyque' });
  await term.click();
  const popover = page.getByRole('dialog');
  await expect(popover).toContainText('polyptyque');
  await expect(popover).toContainText('plusieurs panneaux assemblés');
  await page.keyboard.press('Escape');
  await expect(popover).toHaveCount(0);

  // From the keyboard, and closed by a tap outside
  await term.focus();
  await page.keyboard.press('Enter');
  await expect(popover).toContainText('plusieurs panneaux assemblés');
  await page.getByRole('heading', { level: 1 }).click();
  await expect(popover).toHaveCount(0);
});

test('a deleted term reads as plain text in the notices that marked it', async ({
  page,
  signIn,
  db,
}) => {
  const label = `Craquelure ${Date.now()}`;
  const admin = await db.user.findUniqueOrThrow({ where: { email: accounts.admin } });
  const audit = { createdById: admin.id, updatedById: admin.id };
  const term = await db.term.create({
    data: { label, definition: 'Fissure du vernis.', ...audit },
  });
  const artwork = await db.artwork.create({
    data: {
      title: `Notice à la craquelure ${Date.now()}`,
      status: 'PUBLISHED',
      publishedAt: new Date(),
      writerId: admin.id,
      notice: `<p>Une <span data-term-id="${term.id}">${label}</span> fine.</p>`,
      terms: { create: { termId: term.id } },
    },
  });
  try {
    await page.goto(`/artworks/${artwork.id}`);
    await expect(page.getByRole('button', { name: label })).toBeVisible();

    await signIn('admin');
    await page.goto('/dashboard/terms');
    await searchTerm(page, label);
    const row = page.getByRole('row').filter({ hasText: label });
    await row.getByRole('button', { name: 'Plus d’actions' }).click();
    await page.getByRole('menuitem', { name: 'Supprimer' }).click();
    await expect(page.getByText('Ce terme est utilisé dans 1 notice.')).toBeVisible();
    await page.getByRole('button', { name: 'Supprimer', exact: true }).click();
    await expect(page.getByText('Terme supprimé')).toBeVisible();

    await page.goto(`/artworks/${artwork.id}`);
    await expect(page.getByText(`Une ${label} fine.`)).toBeVisible();
    await expect(page.getByRole('button', { name: label })).toHaveCount(0);
  } finally {
    await db.artwork.delete({ where: { id: artwork.id } });
    await db.term.deleteMany({ where: { id: term.id } });
  }
});
