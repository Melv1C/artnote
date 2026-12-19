import { expect, test, users } from './fixtures';

const item = (title: string, sortOrder: number, artworkId?: string) => ({
  id: crypto.randomUUID(),
  sortOrder,
  title,
  text: '<p>Un paragraphe.</p>'.repeat(40),
  artworkId,
});

test('from an exhibition, a notice leads back to its item, and to the next notices of the exhibition', async ({
  page,
  db,
}) => {
  const suffix = Date.now();
  const writerId = users.admin.id;

  const createNotice = async (title: string, isPublished = true) =>
    db.artwork.create({
      data: {
        title: `${title} ${suffix}`,
        status: isPublished ? 'PUBLISHED' : 'DRAFT',
        publishedAt: isPublished ? new Date() : null,
        writerId,
      },
    });

  const last = await createNotice('Notice en fin de parcours');

  const draft = await createNotice('Notice en brouillon', false);

  const first = await createNotice('Notice en début de parcours');

  const items = [
    item('Toile du début', 0, first.id),
    item('Toile sans notice', 1),
    item('Toile au brouillon', 2, draft.id),
    item('Toile de la fin', 3, last.id),
  ];

  const exhibition = await db.exhibition.create({
    data: {
      title: `Parcours ${suffix}`,
      status: 'PUBLISHED',
      publishedAt: new Date(),
      writerId,
      items: { create: items },
    },
  });

  try {
    await page.goto(`/expositions/${exhibition.id}`);

    await page
      .getByRole('region', { name: 'Toile du début' })
      .getByRole('link', { name: 'Lire la notice' })
      .click();

    await expect(page.getByRole('heading', { level: 1, name: first.title })).toBeVisible();

    const neighbours = page.getByRole('navigation', { name: 'Autres notices' });

    await expect(neighbours.getByRole('link')).toHaveText([`Notice suivante${last.title}`]);

    await neighbours.getByRole('link', { name: last.title }).click();

    await expect(page.getByRole('heading', { level: 1, name: last.title })).toBeVisible();

    await page.reload();

    await expect(neighbours.getByRole('link')).toHaveText([`Notice précédente${first.title}`]);

    await page.getByRole('link', { name: 'Retour à l’exposition' }).click();

    await expect(page).toHaveURL(new RegExp(`/expositions/${exhibition.id}#${items[3]?.id}$`, 'u'));

    await expect(page.getByRole('heading', { name: 'Toile de la fin' })).toBeInViewport();
  } finally {
    await db.exhibition.delete({ where: { id: exhibition.id } });

    await db.artwork.deleteMany({ where: { title: { endsWith: ` ${suffix}` } } });
  }
});

test('previous and next follow the list the reader came from, or the publication date', async ({
  page,
  db,
}) => {
  const suffix = Date.now();
  const writerId = users.admin.id;

  const title = (letter: string) => `${letter} voisine ${suffix}`;

  const publishedOn = { A: '2099-01-02', B: '2099-01-03', C: '2099-01-01' };

  await db.artwork.createMany({
    data: Object.entries(publishedOn).map(([letter, date]) => ({
      title: title(letter),
      status: 'PUBLISHED',
      publishedAt: new Date(date),
      writerId,
    })),
  });

  const neighbours = page.getByRole('navigation', { name: 'Autres notices' });

  const openFromList = async (query: string) => {
    await page.goto(`/artworks?search=${suffix}${query}`);

    await page.getByRole('link', { name: title('B') }).click();

    await expect(page.getByRole('heading', { level: 1, name: title('B') })).toBeVisible();
  };

  try {
    await openFromList('');

    await expect(neighbours.getByRole('link')).toHaveText([
      `Notice précédente${title('A')}`,
      `Notice suivante${title('C')}`,
    ]);

    await neighbours.getByRole('link', { name: title('C') }).click();

    await expect(page.getByRole('heading', { level: 1, name: title('C') })).toBeVisible();

    await expect(neighbours.getByRole('link')).toHaveText([`Notice précédente${title('B')}`]);

    await openFromList('&sort=title&order=desc');

    await expect(neighbours.getByRole('link')).toHaveText([
      `Notice précédente${title('C')}`,
      `Notice suivante${title('A')}`,
    ]);

    const { id } = await db.artwork.findFirstOrThrow({ where: { title: title('A') } });

    await page.goto(`/artworks/${id}`);

    await expect(neighbours.getByRole('link')).toHaveText([
      `Notice précédente${title('B')}`,
      `Notice suivante${title('C')}`,
    ]);
  } finally {
    await db.artwork.deleteMany({ where: { title: { endsWith: ` ${suffix}` } } });
  }
});
