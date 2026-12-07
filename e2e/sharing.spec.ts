import { accounts, expect, test } from './fixtures';

// Messaging apps build a shared link's card from the Open Graph tags of the served HTML
test('a shared notice carries its title, description and image, without the default image size', async ({
  request,
  db,
}) => {
  const admin = await db.user.findUniqueOrThrow({ where: { email: accounts.admin } });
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
        create: { imageId: image.id, isMain: true, createdById: admin.id, updatedById: admin.id },
      },
    },
  });
  try {
    const html = await (await request.get(`/artworks/${artwork.id}`)).text();
    expect(html).toContain(`<meta property="og:title" content="ArtNote - ${artwork.title}"/>`);
    expect(html).toContain(
      `<meta property="og:description" content="Découvrez la notice &quot;${artwork.title}&quot;."/>`,
    );
    expect(html).toContain(
      '<meta property="og:image" content="https://example.com/sans-taille.jpg"/>',
    );
    expect(html).not.toContain('og:image:width');
    expect(html).not.toContain('og:image:height');
  } finally {
    await db.artwork.delete({ where: { id: artwork.id } });
    await db.image.delete({ where: { id: image.id } });
  }
});
