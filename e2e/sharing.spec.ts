import { expect, test, users } from './fixtures';

test('a shared notice carries its title, description and image, without the default image size', async ({
  browser,
  db,
}) => {
  const { admin } = users;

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

test('a shared exhibition carries its title, its introduction and its cover, else its first image, else the site’s', async ({
  browser,
  db,
}) => {
  const exhibition = await db.exhibition.create({
    data: {
      title: `Exposition partagée ${Date.now()}`,
      startText: '<h2>Prologue</h2><p>Une introduction à partager.</p>',
      status: 'PUBLISHED',
      publishedAt: new Date(),
      writer: { connect: { id: users.admin.id } },
      cover: { create: { url: 'https://example.com/couverture.jpg' } },
      items: {
        create: {
          id: crypto.randomUUID(),
          sortOrder: 0,
          title: 'Une toile',
          image: { create: { url: 'https://example.com/toile.jpg' } },
        },
      },
    },
  });

  const context = await browser.newContext({ javaScriptEnabled: false });

  const page = await context.newPage();

  const meta = (property: string) => page.locator(`meta[property="${property}"]`).last();

  const path = `/expositions/${exhibition.id}`;

  await page.goto(path);

  await expect(meta('og:title')).toHaveAttribute('content', `ArtNote - ${exhibition.title}`);

  await expect(meta('og:description')).toHaveAttribute('content', 'Une introduction à partager.');

  await expect(meta('og:image')).toHaveAttribute('content', 'https://example.com/couverture.jpg');

  await db.exhibition.update({ where: { id: exhibition.id }, data: { coverId: null } });

  await page.goto(path);

  await expect(meta('og:image')).toHaveAttribute('content', 'https://example.com/toile.jpg');

  await db.exhibitionItem.deleteMany({ where: { exhibitionId: exhibition.id } });

  await page.goto(path);

  await expect(meta('og:image')).toHaveAttribute('content', /\/og-image\.png$/u);

  await context.close();

  await db.exhibition.delete({ where: { id: exhibition.id } });

  await db.image.deleteMany({
    where: { url: { in: ['https://example.com/couverture.jpg', 'https://example.com/toile.jpg'] } },
  });
});
