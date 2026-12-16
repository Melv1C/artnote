import { expect, images, PIXEL, startNotice, test, users, waitForHydration } from '~/e2e/fixtures';

test('a writer sets an image legend in italics and links its source, and readers see both', async ({
  page,
  signIn,
  browser,
}) => {
  const title = `Notice illustrée ${Date.now()}`;

  await signIn('admin');

  await startNotice(page, title, { published: true });

  const fileChooser = page.waitForEvent('filechooser');

  await page.getByText('cliquez pour parcourir').click();

  const chooser = await fileChooser;

  await chooser.setFiles({ name: 'icare.png', mimeType: 'image/png', buffer: PIXEL });

  const bubble = (field: string) => page.getByRole('toolbar', { name: `Mise en forme : ${field}` });
  const legend = page.getByRole('textbox', { name: 'Légende de l’image 1' });

  await legend.click();

  await legend.pressSequentially('Paysage avec la chute d’Icare');

  await legend.press('Enter');

  await legend.pressSequentially(', vers 1560');

  for (const _ of ', vers 1560') {
    await legend.press('ArrowLeft');
  }

  for (const _ of 'Paysage avec la chute d’Icare') {
    await legend.press('Shift+ArrowLeft');
  }

  await bubble('Légende de l’image 1')
    .getByRole('button', { name: 'Italique', exact: true })
    .click();

  const source = page.getByRole('textbox', { name: 'Source de l’image 1' });

  await source.click();

  await source.pressSequentially('KIK-IRPA, Bruxelles');

  for (const _ of 'KIK-IRPA, Bruxelles') {
    await source.press('Shift+ArrowLeft');
  }

  await bubble('Source de l’image 1').getByRole('button', { name: 'Lien', exact: true }).click();

  const address = page.getByRole('textbox', { name: 'Adresse du lien' });

  await address.fill('kikirpa.be');

  await address.press('Enter');

  await expect(page).toHaveURL(/\/dashboard\/artworks\/create$/u);

  await page.getByRole('button', { name: 'Créer la notice' }).click();

  await expect(page.getByText('Notice créée avec succès !')).toBeVisible();

  const reader = await browser.newPage();

  await reader.goto('/artworks');

  await waitForHydration(reader);

  await reader.getByRole('heading', { name: title, exact: true }).click();

  await expect(reader.getByRole('heading', { level: 1, name: title })).toBeVisible();

  const caption = reader.getByText('Paysage avec la chute d’Icare, vers 1560');

  await expect(caption).toHaveCount(1);

  await expect(caption.getByRole('emphasis')).toHaveText('Paysage avec la chute d’Icare');

  await expect(reader.getByRole('link', { name: 'KIK-IRPA, Bruxelles' })).toHaveAttribute(
    'href',
    'https://kikirpa.be',
  );

  const painting = reader.getByRole('img', { name: title }).first();

  await expect(painting).toHaveAttribute('width', '3');

  await expect(painting).toHaveAttribute('height', '2');

  await expect(reader.locator('meta[property="og:image:width"]')).toHaveAttribute('content', '3');

  await expect(reader.locator('meta[property="og:image:height"]')).toHaveAttribute('content', '2');

  await reader.close();
});

test('after a reload, the gallery shows the legend of the image in view', async ({ page, db }) => {
  const { admin } = users;

  const second = await db.image.create({ data: { url: images.lamb.url, alt: 'Le retable fermé' } });

  const artwork = await db.artwork.create({
    data: {
      title: `Notice à deux images ${Date.now()}`,
      status: 'PUBLISHED',
      publishedAt: new Date(),
      writerId: admin.id,
      images: {
        create: [images.lamb.id, second.id].map((imageId, sortOrder) => ({
          imageId,
          sortOrder,
          isMain: sortOrder === 0,
          legend: `Légende ${sortOrder + 1}`,
        })),
      },
    },
  });

  try {
    await page.goto(`/artworks/${artwork.id}`);

    await page.getByRole('button', { name: 'Image suivante' }).click();

    await expect(page.getByText('Image 2 sur 2')).toBeVisible();

    await page.reload();

    await expect(page.getByText('Image 2 sur 2')).toBeVisible();

    await expect(page.getByText('Légende 2')).toBeVisible();
  } finally {
    await db.artwork.delete({ where: { id: artwork.id } });

    await db.image.delete({ where: { id: second.id } });
  }
});
