import { expect, test } from './fixtures';

test('an admin creates, edits and deletes a term', async ({ page, signIn }) => {
  // Unique to each run: a retry finds the term the first try created
  const label = `Empâtement ${Date.now()}`;
  await signIn('admin');
  await page.goto('/dashboard');
  await page.getByRole('link', { name: 'Glossaire' }).click();
  await expect(page.getByRole('heading', { name: 'Glossaire' })).toBeVisible();
  await page.getByRole('link', { name: 'Nouveau terme' }).click();
  await page.waitForLoadState('networkidle');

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
  await page.waitForLoadState('networkidle');
  await page.getByLabel('Libellé *').fill(label.replace('â', 'a').toUpperCase());
  await page.getByLabel('Définition *').fill('Doublon.');
  await page.getByRole('button', { name: 'Créer' }).click();
  await expect(page.getByText('Un terme porte déjà ce libellé.')).toBeVisible();

  await page.goto('/dashboard/terms');
  await page.getByLabel('Rechercher un terme').fill(label);
  await row.getByRole('button', { name: 'Plus d’actions' }).click();
  await page.getByRole('menuitem', { name: 'Modifier' }).click();
  await page.waitForLoadState('networkidle');
  await page
    .getByLabel('Définition *')
    .fill('Couche de peinture épaisse qui garde la trace du pinceau.');
  await page.getByRole('button', { name: 'Modifier' }).click();
  await expect(page.getByText('Terme modifié')).toBeVisible();

  await page.getByLabel('Rechercher un terme').fill(label);
  await expect(row).toContainText('garde la trace du pinceau');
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
