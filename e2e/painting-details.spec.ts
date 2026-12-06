import { accounts, expect, notices, images, startNotice, test } from './fixtures';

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

test('a writer marks words as a detail, and a reader opens it', async ({ page, signIn, db }) => {
  const title = `Notice au détail ${Date.now()}`;
  const admin = await db.user.findUniqueOrThrow({ where: { email: accounts.admin } });
  const artwork = await db.artwork.create({
    data: {
      title,
      status: 'DRAFT',
      writerId: admin.id,
      notice: '<p>Voyez la main de la Vierge.</p>',
      images: {
        create: {
          imageId: images.lamb.id,
          isMain: true,
          createdById: admin.id,
          updatedById: admin.id,
        },
      },
    },
  });
  try {
    await signIn('admin');
    await page.goto(`/dashboard/artworks/${artwork.id}/edit`);
    await page.waitForLoadState('networkidle');
    const notice = page.getByRole('textbox', { name: 'Notice' });
    const detailButton = page.getByRole('button', { name: 'Détail' });

    // Only the notice field has it, not the bibliography or the image legends
    await expect(detailButton).toHaveCount(1);
    await notice.click();
    await page.keyboard.press('ControlOrMeta+End');
    await expect(detailButton).toBeDisabled();
    await page.keyboard.press('ArrowLeft');
    for (const _ of 'la main de la Vierge') await page.keyboard.press('Shift+ArrowLeft');
    await detailButton.click();

    // The dialog lists the notice's images; the writer draws a rectangle on the chosen one
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('button', { name: 'Image 1' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    const save = dialog.getByRole('button', { name: 'Enregistrer le détail' });
    await expect(save).toBeDisabled();
    const image = dialog.getByRole('img', { name: images.lamb.alt });
    await expect.poll(async () => (await image.boundingBox())?.width ?? 0).toBeGreaterThan(0);
    const box = (await image.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.3);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.6, { steps: 5 });
    await page.mouse.up();
    await save.click();
    await expect(dialog).toBeHidden();

    const mark = notice.locator(`span[data-detail-image="${images.lamb.id}"]`);
    await expect(mark).toHaveText('la main de la Vierge');
    const [x, y, w, h] = (await mark.getAttribute('data-detail-region'))!.split(',').map(Number);
    expect(x).toBeCloseTo(0.2, 1);
    expect(y).toBeCloseTo(0.3, 1);
    expect(w).toBeCloseTo(0.2, 1);
    expect(h).toBeCloseTo(0.3, 1);

    await page.getByRole('combobox', { name: 'Statut', exact: true }).click();
    await page.getByRole('option', { name: 'Publiée', exact: true }).click();
    await page.getByRole('button', { name: 'Mettre à jour' }).click();
    await expect(page).toHaveURL(/\/dashboard\/artworks$/);

    // A reader, signed out, opens the detail
    await page.context().clearCookies();
    await page.goto(`/artworks/${artwork.id}`);
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: 'la main de la Vierge' }).click();
    await expect(page.getByRole('dialog').getByText('Détail : la main de la Vierge')).toBeVisible();
  } finally {
    await db.artwork.delete({ where: { id: artwork.id } });
  }
});

test('the detail button stays disabled while the notice has no image', async ({ page, signIn }) => {
  await signIn('admin');
  await startNotice(page, `Notice sans image ${Date.now()}`);
  await page.getByRole('textbox', { name: 'Notice' }).click();
  await page.keyboard.type('la main');
  await page.keyboard.press('Shift+Home');
  await expect(page.getByRole('button', { name: 'Détail' })).toBeDisabled();
});

test('a writer edits and removes a detail, and details and terms never overlap', async ({
  page,
  signIn,
  db,
}) => {
  const admin = await db.user.findUniqueOrThrow({ where: { email: accounts.admin } });
  const second = await db.image.create({ data: { url: images.lamb.url, alt: 'Le retable fermé' } });
  const artwork = await db.artwork.create({
    data: {
      title: `Notice aux détails à revoir ${Date.now()}`,
      status: 'DRAFT',
      writerId: admin.id,
      notice:
        `<p>Voyez <span data-detail-image="${second.id}" data-detail-region="0.1,0.2,0.3,0.4">la main</span>, ` +
        '<span data-detail-image="missing-image" data-detail-region="0,0,1,1">le manteau</span> ' +
        'et le <span data-term-id="seed-term-polyptyque">polyptyque</span>.</p>',
      images: {
        create: [images.lamb.id, second.id].map((imageId, sortOrder) => ({
          imageId,
          sortOrder,
          isMain: sortOrder === 0,
          createdById: admin.id,
          updatedById: admin.id,
        })),
      },
    },
  });
  try {
    await signIn('admin');
    await page.goto(`/dashboard/artworks/${artwork.id}/edit`);
    await page.waitForLoadState('networkidle');
    const notice = page.getByRole('textbox', { name: 'Notice' });
    const detailButton = page.getByRole('button', { name: 'Détail' });
    const termButton = page.getByRole('button', { name: 'Terme' });

    // A detail whose image left the notice shows as broken
    await expect(
      notice.getByTitle('Image retirée de la notice : modifiez ou retirez ce détail'),
    ).toHaveText('le manteau');

    // On a term, no detail; on a detail, no term
    await notice.getByText('polyptyque').click();
    await expect(termButton).toBeEnabled();
    await expect(detailButton).toBeDisabled();
    // A selection that only partly covers a term or a detail counts too
    await page.keyboard.press('End');
    await page.keyboard.press('ArrowLeft');
    for (const _ of 'le polyptyque') await page.keyboard.press('Shift+ArrowLeft');
    await expect(detailButton).toBeDisabled();
    await notice.getByText('la main').click();
    await page.keyboard.press('Shift+End');
    await expect(termButton).toBeDisabled();
    await notice.getByText('la main').click();

    await expect(termButton).toBeDisabled();
    await expect(detailButton).toBeEnabled();

    // Editing opens the dialog on the detail's image and rectangle
    await detailButton.click();
    await page.getByRole('menuitem', { name: 'Modifier le détail' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('button', { name: 'Image 2' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    const save = dialog.getByRole('button', { name: 'Enregistrer le détail' });
    await expect(save).toBeEnabled();
    const image = dialog.getByRole('img', { name: 'Le retable fermé' });
    await expect.poll(async () => (await image.boundingBox())?.width ?? 0).toBeGreaterThan(0);
    const box = (await image.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.9, { steps: 5 });
    await page.mouse.up();
    await save.click();
    await expect(dialog).toBeHidden();
    const mark = notice.locator(`span[data-detail-image="${second.id}"]`);
    await expect(mark).toHaveText('la main');
    const [x, y, w, h] = (await mark.getAttribute('data-detail-region'))!.split(',').map(Number);
    expect(x).toBeCloseTo(0.5, 1);
    expect(y).toBeCloseTo(0.5, 1);
    expect(w).toBeCloseTo(0.2, 1);
    expect(h).toBeCloseTo(0.4, 1);

    // Removing keeps the words as plain text
    await notice.getByText('le manteau').click();
    await detailButton.click();
    await page.getByRole('menuitem', { name: 'Retirer le détail' }).click();
    await expect(notice).toContainText('Voyez la main, le manteau et le polyptyque.');
    await expect(notice.locator('span[data-detail-image="missing-image"]')).toHaveCount(0);
    await expect(mark).toHaveCount(1);
  } finally {
    await db.artwork.delete({ where: { id: artwork.id } });
    await db.image.delete({ where: { id: second.id } });
  }
});
