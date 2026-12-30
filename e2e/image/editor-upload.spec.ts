import type { Page } from '@playwright/test';

import { expect, PIXEL, startNotice, test } from '~/e2e/fixtures';

const png = (name: string) => ({ name, mimeType: 'image/png', buffer: PIXEL });

async function chooseFiles(page: Page, files: ReturnType<typeof png>[]) {
  const fileChooser = page.waitForEvent('filechooser');

  await page.getByText('cliquez pour parcourir').click();

  const chooser = await fileChooser;

  await chooser.setFiles(files);
}

async function holdUploads(page: Page) {
  const gate = Promise.withResolvers<undefined>();

  await page.route('**/_serverFn/**', async route => {
    const isUpload = route.request().headers()['content-type']?.startsWith('multipart/form-data');

    if (isUpload) {
      await gate.promise;
    }

    await route.continue();
  });

  return () => {
    gate.resolve(undefined);
  };
}

test('edits made while an image uploads are kept, and the new image comes last', async ({
  page,
  signIn,
}) => {
  await signIn('admin');

  await startNotice(page, 'Notice modifiée pendant un téléchargement');

  await chooseFiles(page, [png('a.png'), png('b.png'), png('c.png')]);

  await expect(page.getByText('3 images téléchargées')).toBeVisible();

  const thumbnails = page.getByRole('img', { name: 'Image', exact: true });

  const sources = async () =>
    thumbnails.evaluateAll(images => images.map(image => image.getAttribute('src')));

  const [, second, third] = await sources();

  const release = await holdUploads(page);

  await chooseFiles(page, [png('d.png')]);

  await page.getByRole('textbox', { name: 'Légende de l’image 3' }).fill('La chute d’Icare');

  await page.getByRole('button', { name: 'Définir comme principale' }).last().click();

  await page.getByRole('button', { name: 'Retirer l’image 1' }).click();

  await expect(thumbnails).toHaveCount(2);

  await page.getByRole('button', { name: 'Déplacer l’image 2' }).focus();

  await page.keyboard.press('Space');

  await page.keyboard.press('ArrowUp');

  await page.keyboard.press('Space');

  await expect.poll(sources).toStrictEqual([third, second]);

  await expect(page.getByRole('button', { name: 'Déplacer l’image 1' })).toBeFocused();

  release();

  await expect(page.getByText('1 image téléchargée')).toBeVisible();

  await expect(thumbnails).toHaveCount(3);

  const after = await sources();

  expect(after.slice(0, 2)).toStrictEqual([third, second]);

  await expect(page.getByRole('textbox', { name: 'Légende de l’image 1' })).toHaveText(
    'La chute d’Icare',
  );

  await expect(page.getByRole('button', { name: /principale/iu })).toHaveText([
    'Principale',
    'Définir comme principale',
    'Définir comme principale',
  ]);
});

test('refused files are named with the reason, and the valid ones of the same drop upload', async ({
  page,
  signIn,
}) => {
  await signIn('admin');

  await startNotice(page, 'Notice aux fichiers refusés');

  await chooseFiles(page, [
    png('icare.png'),
    { ...png('scan.png'), buffer: Buffer.alloc(10 * 1024 * 1024 + 1) },
    { name: 'notes.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') },
  ]);

  await expect(page.getByText('1 image téléchargée')).toBeVisible();

  await expect(page.getByRole('img', { name: 'Image', exact: true })).toHaveCount(1);

  const frontToast = page.locator('[data-sonner-toast][data-front="true"]');

  await expect(frontToast).toContainText('Fichier trop lourd (10 Mo maximum) : scan.png');

  await expect(frontToast).toContainText(
    'Format non accepté (JPEG, PNG, WebP, AVIF ou GIF uniquement) : notes.pdf',
  );
});
