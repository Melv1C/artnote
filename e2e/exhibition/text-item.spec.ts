import { expect, test, users } from '~/e2e/fixtures';

const IMAGE = 'https://example.com/apres-le-texte.png';

test('a writer puts a text between two paintings, and readers read it there', async ({
  page,
  browser,
  signIn,
  db,
}) => {
  const { id } = await db.exhibition.create({
    data: {
      title: `Exposition avec un texte ${Date.now()}`,
      status: 'PUBLISHED',
      publishedAt: new Date(),
      writerId: users.admin.id,
      items: {
        create: [
          { id: crypto.randomUUID(), sortOrder: 0, title: 'Avant' },
          {
            id: crypto.randomUUID(),
            sortOrder: 1,
            title: 'Après',
            image: { create: { url: IMAGE } },
          },
        ],
      },
    },
  });

  const save = page.getByRole('button', { name: 'Enregistrer', exact: true });

  await signIn('admin');

  await page.goto(`/dashboard/expositions/${id}`);

  await page.getByRole('button', { name: 'Ajouter un texte' }).click();

  const added = page.getByRole('group', { name: 'Texte 3', exact: true });

  await expect(added.getByRole('textbox')).toHaveCount(1);

  await save.click();

  await expect(added.getByText('Le texte est requis')).toBeInViewport();

  await added.getByRole('textbox', { name: 'Texte 3' }).fill('Une transition vers Anvers.');

  await page.getByRole('button', { name: 'Déplacer le texte 3' }).focus();

  await page.keyboard.press('Space');

  await page.keyboard.press('ArrowUp');

  await page.keyboard.press('Space');

  const moved = page.getByRole('group', { name: 'Texte 2', exact: true });

  await expect(moved.getByRole('textbox')).toHaveText('Une transition vers Anvers.');

  await save.click();

  await expect(page.getByText('Exposition modifiée')).toBeVisible();

  await page.goto(`/dashboard/expositions/${id}`);

  await expect(moved.getByRole('button', { expanded: false })).toHaveText(
    'Texte : Une transition vers Anvers.',
  );

  const reader = await browser.newPage();

  await reader.goto(`/expositions/${id}`);

  await expect(
    reader.getByRole('heading', { level: 2 }).or(reader.getByText('Une transition vers Anvers.')),
  ).toHaveText(['Avant', 'Une transition vers Anvers.', 'Après']);

  await expect(reader.locator('meta[property="og:image"]')).toHaveAttribute('content', IMAGE);

  await reader.close();

  await db.exhibition.delete({ where: { id } });

  await db.image.deleteMany({ where: { url: IMAGE } });
});
