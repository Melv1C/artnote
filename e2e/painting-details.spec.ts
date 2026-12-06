import { accounts, expect, notices, test } from './fixtures';

test('a reader opens the seeded detail and the viewer zooms on it', async ({ page }) => {
  await page.goto(`/artworks/${notices.lamb.id}`);
  const detail = page.getByRole('button', { name: 'l’Agneau sur un autel' });
  // A click before React hydrates the page opens nothing
  await page.waitForLoadState('networkidle');
  await detail.click();

  const viewer = page.getByRole('dialog');
  const caption = viewer.getByText('Détail : l’Agneau sur un autel');
  await expect(caption).toBeVisible();
  // Zoomed on the rectangle: the image is far wider than the screen
  const image = viewer.getByRole('img', { name: 'Le retable de Gand ouvert' });
  await expect
    .poll(async () => (await image.boundingBox())?.width ?? 0)
    .toBeGreaterThan(page.viewportSize()!.width * 2);

  await viewer.getByRole('button', { name: 'Voir l’œuvre entière' }).click();
  await expect(caption).toHaveCount(0);
  await expect
    .poll(async () => (await image.boundingBox())?.width ?? Infinity)
    .toBeLessThanOrEqual(page.viewportSize()!.width);

  // From the keyboard; zooming out removes the caption
  await page.keyboard.press('Escape');
  await detail.focus();
  await page.keyboard.press('Enter');
  await expect(caption).toBeVisible();
  await viewer.getByRole('button', { name: 'Dézoomer' }).click();
  await expect(caption).toHaveCount(0);
});

test('a detail survives a save, and one whose image left the notice reads as plain text', async ({
  page,
  signIn,
  db,
}) => {
  const title = `Notice aux détails ${Date.now()}`;
  const admin = await db.user.findUniqueOrThrow({ where: { email: accounts.admin } });
  const image = await db.image.create({ data: { url: 'https://example.com/retable.png' } });
  const kept = `<span data-detail-image="${image.id}" data-detail-region="0.1,0.2,0.3,0.4">le manteau</span>`;
  const artwork = await db.artwork.create({
    data: {
      title,
      status: 'PUBLISHED',
      publishedAt: new Date(),
      writerId: admin.id,
      notice: `<p>Voyez ${kept} et <span data-detail-image="missing-image" data-detail-region="0,0,1,1">la main</span>.</p>`,
      images: {
        create: { imageId: image.id, isMain: true, createdById: admin.id, updatedById: admin.id },
      },
    },
  });
  try {
    await page.goto(`/artworks/${artwork.id}`);
    await expect(page.getByRole('button', { name: 'le manteau' })).toBeVisible();
    await expect(page.getByText('Voyez le manteau et la main.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'la main' })).toHaveCount(0);

    await signIn('admin');
    await page.goto(`/dashboard/artworks/${artwork.id}/edit`);
    await page.waitForLoadState('networkidle');
    await page.getByLabel('Titre *', { exact: true }).fill(`${title} révisée`);
    // An edit makes the editor write the notice HTML again
    await page.getByRole('textbox', { name: 'Notice' }).click();
    await page.keyboard.press('ControlOrMeta+End');
    await page.keyboard.type(' Fin.');
    await page.getByRole('button', { name: 'Mettre à jour' }).click();
    await expect(page).toHaveURL(/\/dashboard\/artworks$/);

    const saved = await db.artwork.findUniqueOrThrow({ where: { id: artwork.id } });
    expect(saved.notice).toContain('Fin.');
    expect(saved.notice).toContain('data-detail-region="0.1,0.2,0.3,0.4"');
    expect(saved.notice).toContain(`data-detail-image="${image.id}"`);
    expect(saved.notice).toContain('data-detail-image="missing-image"');
  } finally {
    await db.artwork.delete({ where: { id: artwork.id } });
    await db.image.delete({ where: { id: image.id } });
  }
});
