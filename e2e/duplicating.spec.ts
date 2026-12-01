import { accounts, expect, notices, test } from './fixtures';

test('a writer duplicates a published notice as a draft of their own', async ({
  page,
  signIn,
  db,
}) => {
  const original = notices.icarus;
  const admin = await db.user.findUniqueOrThrow({ where: { email: accounts.admin } });
  // The seed has no images: attach one to the original for this test
  const image = await db.image.create({ data: { url: 'https://example.com/icare.png' } });
  const attachment = await db.artworkImage.create({
    data: {
      artworkId: original.id,
      imageId: image.id,
      isMain: true,
      legend: 'Légende',
      createdById: admin.id,
      updatedById: admin.id,
    },
  });

  try {
    await signIn('admin');
    await page.goto('/dashboard/artworks');
    // A click before React hydrates the page opens no menu
    await page.waitForLoadState('networkidle');
    await page
      .getByRole('row')
      .filter({ hasText: original.title })
      .getByRole('button', { name: 'Plus d’actions' })
      .click();
    await page.getByRole('menuitem', { name: 'Dupliquer' }).click();

    // The copy opens in the editor
    await expect(page).toHaveURL(/\/dashboard\/artworks\/(?!seed-artwork-icarus)[^/]+\/edit$/);
    const copyTitle = `${original.title} (copie)`;
    await expect(page.getByLabel('Titre *', { exact: true })).toHaveValue(copyTitle);

    const copy = await db.artwork.findFirstOrThrow({
      where: { title: copyTitle },
      include: { artists: true, images: true },
    });
    expect(copy).toMatchObject({
      status: 'DRAFT',
      publishedAt: null,
      viewCount: 0,
      writerId: admin.id,
      creationYear: original.creationYear,
      medium: original.medium,
      dimensions: original.dimensions,
      notice: original.notice,
      placeId: original.placeId,
    });
    expect(copy.artists).toMatchObject([{ artistId: original.artistId, role: 'peintre' }]);
    expect(copy.images).toMatchObject([{ imageId: image.id, isMain: true, legend: 'Légende' }]);

    // The original is unchanged
    await expect(
      db.artwork.findUniqueOrThrow({ where: { id: original.id } }),
    ).resolves.toMatchObject({ title: original.title, status: 'PUBLISHED' });

    await db.artwork.delete({ where: { id: copy.id } });
  } finally {
    await db.artworkImage.delete({ where: { id: attachment.id } });
    await db.image.delete({ where: { id: image.id } });
  }
});
