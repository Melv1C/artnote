import type { Locator, Page } from '@playwright/test';

import { expect, PIXEL, test, users } from '~/e2e/fixtures';

const itemImage = (position: number) => `https://example.com/cover-item-${position}.png`;

const itemImages = (...positions: number[]) => positions.map(position => itemImage(position));

async function chooseImage(page: Page, button: Locator) {
  const fileChooser = page.waitForEvent('filechooser');

  await button.click();

  const chooser = await fileChooser;

  await chooser.setFiles({ name: 'couverture.png', mimeType: 'image/png', buffer: PIXEL });
}

test('readers see a grid of the first item images, until the writer sets a cover', async ({
  page,
  browser,
  signIn,
  db,
}) => {
  const { admin } = users;
  const title = `Exposition à couverture ${Date.now()}`;

  const { id } = await db.exhibition.create({
    data: {
      title,
      status: 'PUBLISHED',
      publishedAt: new Date(),
      writerId: admin.id,
      items: {
        create: [1, 2, 3, 4, 5].map(position => ({
          id: crypto.randomUUID(),
          sortOrder: position,
          title: `Toile ${position}`,
          image: { create: { url: itemImage(position) } },
        })),
      },
    },
  });

  const reader = await browser.newPage();

  const card = reader.getByRole('listitem').filter({ hasText: title });

  const expectCover = async (urls: string[]) => {
    await reader.goto('/expositions');

    await expect(card.getByRole('link', { name: title })).toBeVisible();

    const images = card.getByRole('presentation');

    await expect(images).toHaveCount(urls.length);

    for (const [index, url] of urls.entries()) {
      await expect(images.nth(index)).toHaveAttribute('src', url);
    }
  };

  const save = async () => {
    await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();

    await expect(page).toHaveURL(/\/dashboard\/expositions$/u);
  };

  await expectCover(itemImages(1, 2, 3, 4));

  await signIn('admin');

  await page.goto(`/dashboard/expositions/${id}`);

  await page.getByRole('button', { name: 'Supprimer l’œuvre 1' }).click();

  await save();

  await expectCover(itemImages(2, 3, 4, 5));

  await page.goto(`/dashboard/expositions/${id}`);

  const field = page.getByRole('group', { name: 'Couverture' });

  await chooseImage(page, field.getByRole('button', { name: 'Choisir une image' }));

  await expect(field.getByRole('button', { name: 'Remplacer l’image' })).toBeVisible();

  await save();

  const { cover } = await db.exhibition.findUniqueOrThrow({
    where: { id },
    include: { cover: true },
  });

  await expectCover([cover?.url ?? '']);

  await reader.goto(`/expositions/${id}`);

  await expect(reader.getByRole('article').getByRole('presentation')).toHaveAttribute(
    'src',
    cover?.url ?? '',
  );

  await page.goto(`/dashboard/expositions/${id}`);

  await field.getByRole('button', { name: 'Retirer la couverture' }).click();

  await save();

  await expectCover(itemImages(2, 3, 4, 5));

  await reader.close();

  await db.exhibition.delete({ where: { id } });
});
