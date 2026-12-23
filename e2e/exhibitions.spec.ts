import type { Page } from '@playwright/test';

import { expect, test, waitForHydration } from './fixtures';

async function writeExhibition(page: Page, title: string, status: 'Brouillon' | 'Publiée') {
  await page.goto('/dashboard/expositions/create');

  await page.getByLabel('Titre *', { exact: true }).fill(title);

  await page
    .getByRole('textbox', { name: 'Texte d’introduction', exact: true })
    .fill('Une introduction à la série.');

  await page
    .getByRole('textbox', { name: 'Texte de conclusion', exact: true })
    .fill('Une conclusion à la série.');

  await page
    .getByRole('textbox', { name: 'Bibliographie générale', exact: true })
    .fill('Voir la bibliographie générale.');

  await page.getByRole('combobox', { name: 'Statut', exact: true }).click();

  await page.getByRole('option', { name: status, exact: true }).click();

  await page.getByRole('button', { name: 'Créer', exact: true }).click();

  await expect(page.getByRole('heading', { name: 'Expositions', exact: true })).toBeVisible();
}

test('a draft exhibition stays hidden from readers', async ({ page, browser, signIn }) => {
  const title = `Brouillon ${Date.now()}`;

  await signIn('admin');

  await writeExhibition(page, title, 'Brouillon');

  const link = page.getByRole('link', { name: title });

  await expect(link).toBeVisible();

  const reader = await browser.newPage();

  await reader.goto('/expositions');

  await expect(reader.getByRole('heading', { name: 'Expositions', level: 1 })).toBeVisible();

  await expect(reader.getByRole('link', { name: title })).toHaveCount(0);

  const exhibitionId = ((await link.getAttribute('href')) ?? '').split('/').pop();

  await reader.goto(`/expositions/${exhibitionId}`);

  await expect(reader.getByText('Page introuvable')).toBeVisible();

  await reader.close();
});

test('readers find a published exhibition in the navigation, newest first', async ({
  page,
  browser,
  signIn,
}) => {
  const older = `Première série ${Date.now()}`;
  const newer = `Seconde série ${Date.now()}`;

  await signIn('admin');

  await writeExhibition(page, older, 'Publiée');

  await writeExhibition(page, newer, 'Publiée');

  const reader = await browser.newPage({ reducedMotion: 'reduce' });

  await reader.goto('/');

  await waitForHydration(reader);

  await reader.getByRole('link', { name: 'Expositions', exact: true }).first().click();

  const list = reader.getByRole('list', { name: 'Expositions' });

  await expect(list.getByRole('link', { name: newer })).toBeVisible();

  const titles = await list.getByRole('link').allTextContents();

  expect(titles.findIndex(text => text.includes(newer))).toBeLessThan(
    titles.findIndex(text => text.includes(older)),
  );

  await list.getByRole('link', { name: newer }).click();

  await expect(reader.getByRole('heading', { level: 1, name: newer })).toBeVisible();

  await expect(reader.getByText('Une introduction à la série.')).toBeVisible();

  await expect(reader.getByText('Une conclusion à la série.')).toBeVisible();

  await expect(reader.getByText('Voir la bibliographie générale.')).toBeVisible();

  await reader.close();
});

test('another writer finds no such exhibition to edit', async ({ page, signIn }) => {
  const title = `Exposition privée ${Date.now()}`;

  await signIn('admin');

  await writeExhibition(page, title, 'Brouillon');

  const href = await page.getByRole('link', { name: title }).getAttribute('href');

  await signIn('writer');

  await page.goto(href ?? '/dashboard/expositions');

  await expect(page.getByText('Page introuvable')).toBeVisible();
});

test('a writer publishes a draft from its edit page', async ({ page, browser, signIn }) => {
  const title = `Brouillon à publier ${Date.now()}`;

  await signIn('admin');

  await writeExhibition(page, title, 'Brouillon');

  await page.getByRole('link', { name: title }).click();

  await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible();

  await page.getByRole('combobox', { name: 'Statut', exact: true }).click();

  await page.getByRole('option', { name: 'Publiée', exact: true }).click();

  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();

  await expect(page.getByText('Exposition modifiée')).toBeVisible();

  const reader = await browser.newPage();

  await reader.goto('/expositions');

  await expect(reader.getByRole('heading', { name: 'Expositions', level: 1 })).toBeVisible();

  await expect(reader.getByRole('link', { name: title })).toBeVisible();

  await reader.close();
});

test('republishing keeps an exhibition’s place in the list', async ({ page, browser, signIn }) => {
  const older = `Repub A ${Date.now()}`;
  const newer = `Repub B ${Date.now()}`;

  await signIn('admin');

  await writeExhibition(page, older, 'Publiée');

  await writeExhibition(page, newer, 'Publiée');

  await page.getByRole('link', { name: older }).click();

  await expect(page.getByRole('heading', { name: older, level: 1 })).toBeVisible();

  await page.getByRole('combobox', { name: 'Statut', exact: true }).click();

  await page.getByRole('option', { name: 'Brouillon', exact: true }).click();

  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();

  await expect(page.getByRole('heading', { name: 'Expositions', exact: true })).toBeVisible();

  await page.getByRole('link', { name: older }).click();

  await expect(page.getByRole('heading', { name: older, level: 1 })).toBeVisible();

  await page.getByRole('combobox', { name: 'Statut', exact: true }).click();

  await page.getByRole('option', { name: 'Publiée', exact: true }).click();

  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();

  await expect(page.getByRole('heading', { name: 'Expositions', exact: true })).toBeVisible();

  const reader = await browser.newPage();

  await reader.goto('/expositions');

  await waitForHydration(reader);

  const list = reader.getByRole('list', { name: 'Expositions' });

  await expect(list.getByRole('link', { name: newer })).toBeVisible();

  const titles = await list.getByRole('link').allTextContents();

  expect(titles.findIndex(text => text.includes(newer))).toBeLessThan(
    titles.findIndex(text => text.includes(older)),
  );

  await reader.close();
});
