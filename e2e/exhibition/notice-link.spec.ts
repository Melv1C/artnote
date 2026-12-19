import { expect, test, users } from '~/e2e/fixtures';

test('an item links to its notice while readers can open it, and the notice to its exhibitions', async ({
  page,
  browser,
  signIn,
  db,
}) => {
  const suffix = Date.now();
  const { admin, writer } = users;

  const notice = await db.artwork.create({
    data: {
      title: `Notice exposée ${suffix}`,
      status: 'PUBLISHED',
      publishedAt: new Date(),
      writerId: writer.id,
    },
  });

  const createExhibition = async (title: string, status: string, artworkId?: string) =>
    db.exhibition.create({
      data: {
        title: `${title} ${suffix}`,
        status,
        publishedAt: status === 'PUBLISHED' ? new Date() : null,
        writerId: admin.id,
        items: {
          create: {
            id: crypto.randomUUID(),
            sortOrder: 0,
            title: 'La toile exposée',
            text: '<p>Un texte propre.</p>',
            artworkId,
          },
        },
      },
    });

  const published = await createExhibition('Exposition visible', 'PUBLISHED');

  await createExhibition('Exposition en brouillon', 'DRAFT', notice.id);

  await signIn('admin');

  await page.goto(`/dashboard/expositions/${published.id}`);

  await page.getByRole('button', { name: 'La toile exposée', exact: true }).click();

  await page.getByRole('button', { name: 'Notice liée : Choisir une notice…' }).click();

  await page.getByPlaceholder('Rechercher une notice…').fill(notice.title);

  await page.getByRole('option', { name: notice.title }).click();

  const save = async () => {
    await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();

    await expect(page).toHaveURL(/\/dashboard\/expositions$/u);
  };

  await save();

  const reader = await browser.newPage();

  const item = reader.getByRole('region', { name: 'La toile exposée' });
  const link = item.getByRole('link', { name: 'Lire la notice' });

  const openExhibition = async () => {
    await reader.goto(`/expositions/${published.id}`);

    await expect(item.getByText('Un texte propre.')).toBeVisible();
  };

  await openExhibition();

  await link.click();

  await expect(reader.getByRole('heading', { level: 1, name: notice.title })).toBeVisible();

  const exhibitions = reader.getByRole('region', { name: 'Cette œuvre figure dans…' });

  await expect(exhibitions.getByRole('link')).toHaveText([published.title]);

  await exhibitions.getByRole('link').click();

  await expect(reader).toHaveURL(new RegExp(`/expositions/${published.id}$`, 'u'));

  await db.artwork.update({
    where: { id: notice.id },
    data: { status: 'DRAFT', publishedAt: null },
  });

  await openExhibition();

  await expect(link).toHaveCount(0);

  const html = await reader.request.get(`/expositions/${published.id}`);

  expect(await html.text()).not.toContain(notice.title);

  await page.goto(`/dashboard/expositions/${published.id}`);

  await page.getByLabel('Titre *', { exact: true }).fill(`${published.title} bis`);

  await save();

  await db.artwork.update({
    where: { id: notice.id },
    data: { status: 'PUBLISHED', publishedAt: new Date() },
  });

  await openExhibition();

  await expect(link).toBeVisible();

  await db.artwork.delete({ where: { id: notice.id } });

  await openExhibition();

  await expect(link).toHaveCount(0);

  await reader.close();

  await db.exhibition.deleteMany({ where: { title: { contains: String(suffix) } } });
});
