import { expect, test, users } from './fixtures';

test('a shared notice carries its title, description and image, without the default image size', async ({
  browser,
  db,
}) => {
  const admin = users.admin;

  const image = await db.image.create({
    data: { url: 'https://example.com/sans-taille.jpg', alt: 'Une image sans taille' },
  });

  const artwork = await db.artwork.create({
    data: {
      title: `Notice partagée ${Date.now()}`,
      status: 'PUBLISHED',
      publishedAt: new Date(),
      writerId: admin.id,
      images: {
        create: { imageId: image.id, isMain: true },
      },
    },
  });

  try {
    const context = await browser.newContext({ javaScriptEnabled: false });

    const page = await context.newPage();

    await page.goto(`/artworks/${artwork.id}`);

    const meta = (property: string) => page.locator(`meta[property="${property}"]`);

    await expect(meta('og:title')).toHaveAttribute('content', `ArtNote - ${artwork.title}`);

    await expect(meta('og:description')).toHaveAttribute(
      'content',
      `Découvrez la notice "${artwork.title}".`,
    );

    await expect(meta('og:image')).toHaveAttribute(
      'content',
      'https://example.com/sans-taille.jpg',
    );

    await expect(meta('og:image:width')).toHaveCount(0);

    await expect(meta('og:image:height')).toHaveCount(0);

    await context.close();
  } finally {
    await db.artwork.delete({ where: { id: artwork.id } });

    await db.image.delete({ where: { id: image.id } });
  }
});
