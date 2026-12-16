import { expect, images, terms, test, users } from '~/e2e/fixtures';

test('a writer edits and removes a detail, and details and terms never overlap', async ({
  page,
  signIn,
  db,
}) => {
  const { admin } = users;

  const second = await db.image.create({ data: { url: images.lamb.url } });

  const artwork = await db.artwork.create({
    data: {
      title: `Notice aux détails à revoir ${Date.now()}`,
      status: 'DRAFT',
      writerId: admin.id,
      notice:
        `<p>Voyez <span data-detail-image="${second.id}" data-detail-region="0.1,0.2,0.3,0.4">la main</span>, ` +
        '<span data-detail-image="missing-image" data-detail-region="0,0,1,1">le manteau</span> ' +
        `et le <span data-term-id="${terms.polyptyque.id}">polyptyque</span>.</p>`,
      images: {
        create: [images.lamb.id, second.id].map((imageId, sortOrder) => ({
          imageId,
          sortOrder,
          isMain: sortOrder === 0,
        })),
      },
    },
  });

  try {
    await signIn('admin');

    await page.goto(`/dashboard/artworks/${artwork.id}/edit`);

    const notice = page.getByRole('textbox', { name: 'Notice' });
    const detailButton = page.getByRole('button', { name: 'Détail' });
    const termButton = page.getByRole('button', { name: 'Terme' });

    await expect(
      notice.getByTitle('Image retirée de la notice : modifiez ou retirez ce détail'),
    ).toHaveText('le manteau');

    await notice.getByText('polyptyque').click();

    await expect(termButton).toBeEnabled();

    await expect(detailButton).toBeDisabled();

    await page.keyboard.press('End');

    await page.keyboard.press('ArrowLeft');

    for (const _ of 'le polyptyque') {
      await page.keyboard.press('Shift+ArrowLeft');
    }

    await expect(detailButton).toBeDisabled();

    await notice.getByText('la main').click();

    await page.keyboard.press('Shift+End');

    await expect(termButton).toBeDisabled();

    await page.keyboard.press('Home');

    for (const _ of 'Voyez la') {
      await page.keyboard.press('Shift+ArrowRight');
    }

    await expect(detailButton).toBeDisabled();

    await notice.getByText('la main').click();

    await expect(termButton).toBeDisabled();

    await expect(detailButton).toBeEnabled();

    await detailButton.click();

    await page.getByRole('menuitem', { name: 'Modifier le détail' }).click();

    const dialog = page.getByRole('dialog');

    await expect(dialog.getByRole('button', { name: 'Image 2' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    const save = dialog.getByRole('button', { name: 'Enregistrer le détail' });

    await expect(save).toBeEnabled();

    const image = dialog.getByRole('img', { name: 'Image 2 sur 2' });

    await expect
      .poll(async () => {
        const box = await image.boundingBox();

        return box?.width ?? 0;
      })
      .toBeGreaterThan(0);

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

    await notice.getByText('le manteau').click();

    await detailButton.click();

    await page.getByRole('menuitem', { name: 'Modifier le détail' }).click();

    await expect(
      dialog.getByText('L’image de ce détail a été retirée de la notice.'),
    ).toBeVisible();

    await dialog.getByRole('button', { name: 'Annuler' }).click();

    await expect(dialog).toBeHidden();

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
