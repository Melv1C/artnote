import { expect, images, PIXEL, test, users } from '~/e2e/fixtures';

test('a writer marks words of an item as a detail of its own image, and a reader opens it', async ({
  page,
  browser,
  signIn,
  db,
}) => {
  const { admin } = users;

  const other = await db.image.create({
    data: { url: images.lamb.url, alt: 'L’image de l’autre œuvre' },
  });

  const exhibition = await db.exhibition.create({
    data: {
      title: `Exposition au détail ${Date.now()}`,
      status: 'PUBLISHED',
      publishedAt: new Date(),
      writerId: admin.id,
      items: {
        create: [
          {
            id: crypto.randomUUID(),
            sortOrder: 0,
            title: 'L’autre œuvre',
            imageId: other.id,
          },
          {
            id: crypto.randomUUID(),
            sortOrder: 1,
            title: 'L’œuvre au détail',
            text: '<p>Voyez la main de la Vierge.</p>',
            imageId: images.lamb.id,
          },
        ],
      },
    },
  });

  await signIn('admin');

  await page.goto(`/dashboard/expositions/${exhibition.id}`);

  await page.getByRole('button', { name: 'L’œuvre au détail', exact: true }).click();

  const text = page.getByRole('textbox', { name: 'Texte de l’œuvre 2' });

  await text.click();

  await page.keyboard.press('ControlOrMeta+End');

  await page.keyboard.press('ArrowLeft');

  for (const _ of 'la main de la Vierge') {
    await page.keyboard.press('Shift+ArrowLeft');
  }

  await page.getByRole('button', { name: 'Détail', exact: true }).click();

  const dialog = page.getByRole('dialog');

  await expect(dialog.getByRole('button', { name: /^Image \d+$/u })).toHaveCount(1);

  const drawing = dialog.getByRole('img', { name: images.lamb.alt });

  await expect
    .poll(async () => drawing.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);

  const box = (await drawing.boundingBox())!;

  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.3);

  await page.mouse.down();

  await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.6, { steps: 5 });

  await page.mouse.up();

  await dialog.getByRole('button', { name: 'Enregistrer le détail' }).click();

  await expect(dialog).toBeHidden();

  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();

  await expect(page).toHaveURL(/\/dashboard\/expositions$/u);

  const reader = await browser.newPage({ reducedMotion: 'reduce' });

  await reader.goto(`/expositions/${exhibition.id}`);

  const passage = reader.getByRole('button', { name: 'la main de la Vierge' });

  await passage.click();

  const viewer = reader.getByRole('dialog', { name: 'L’œuvre au détail' });
  const painting = viewer.getByRole('img', { name: images.lamb.alt });

  await expect(viewer.getByText('Détail : la main de la Vierge')).toBeVisible();

  await expect
    .poll(async () => {
      const zoomed = await painting.boundingBox();

      return zoomed?.width ?? 0;
    })
    .toBeGreaterThan(reader.viewportSize()!.width);

  await reader.keyboard.press('Escape');

  await expect(passage).toBeFocused();

  await reader.close();

  await page.goto(`/dashboard/expositions/${exhibition.id}`);

  await page.getByRole('button', { name: 'L’œuvre au détail', exact: true }).click();

  const fileChooser = page.waitForEvent('filechooser');

  await page.getByRole('button', { name: 'Remplacer l’image' }).click();

  const chooser = await fileChooser;

  await chooser.setFiles({ name: 'toile.png', mimeType: 'image/png', buffer: PIXEL });

  await expect(text.getByTitle('Image retirée : modifiez ou retirez ce détail')).toHaveText(
    'la main de la Vierge',
  );

  await db.exhibition.delete({ where: { id: exhibition.id } });

  await db.image.delete({ where: { id: other.id } });
});
