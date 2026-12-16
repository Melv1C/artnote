import { expect, test } from './fixtures';

test('a reader on an iPhone reads how to install ArtNote, dismisses the strip and finds the card on the home page', async ({
  page,
}) => {
  await page.goto('/artworks');

  const strip = page.getByRole('button', { name: /Installez ArtNote/u });

  await strip.click();

  const sheet = page.getByRole('dialog', { name: 'Emportez ArtNote au musée' });

  await expect(sheet.getByText('Sur l’écran d’accueil')).toBeVisible();

  await sheet.getByRole('button', { name: 'Plus tard' }).click();

  await expect(sheet).toHaveCount(0);

  await page.getByRole('button', { name: 'Ne plus afficher' }).click();

  await expect(strip).toHaveCount(0);

  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'ArtNote, comme une application' })).toBeVisible();

  await expect(strip).toHaveCount(0);
});
