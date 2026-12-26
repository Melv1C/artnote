import type { Page } from '@playwright/test';

import { expect, PIXEL, startNotice, test, users } from '~/e2e/fixtures';
import { E2E_SERVER_ENV } from '~/scripts/e2e-env';

const TWO_DAYS_AGO = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);

const NO_SIZE = { width: null, height: null };

async function uploadImage(page: Page) {
  await startNotice(page, 'Notice jamais enregistrée');

  const fileChooser = page.waitForEvent('filechooser');

  await page.getByText('cliquez pour parcourir').click();

  const chooser = await fileChooser;

  await chooser.setFiles({ name: 'tableau.png', mimeType: 'image/png', buffer: PIXEL });

  await expect(page.getByText('1 image téléchargée')).toBeVisible();

  return (await page.getByRole('img', { name: 'Image' }).getAttribute('src')) ?? '';
}

async function runNightlyCron(page: Page) {
  const response = await page.request.get('/api/cron/prune-view-records', {
    headers: { authorization: `Bearer ${E2E_SERVER_ENV.CRON_SECRET}` },
  });

  expect(response.ok()).toBe(true);

  return (await response.json()) as unknown;
}

test('the nightly cron measures the stored images whose size is missing', async ({
  page,
  signIn,
  db,
}) => {
  await signIn('admin');

  const url = await uploadImage(page);

  const writerId = users.admin.id;

  const published = await db.image.create({ data: { url } });

  const draft = await db.image.create({ data: { url } });

  const exhibited = await db.image.create({ data: { url } });

  const measured = await db.image.create({ data: { url, width: 30, height: 20 } });

  const external = await db.image.create({ data: { url: 'https://example.com/ailleurs.png' } });

  const unreadable = await db.image.create({
    data: { url: url.replace(/[^/]+$/u, 'fichier-disparu.png') },
  });

  const unused = await db.image.create({
    data: { url: url.replace(/[^/]+$/u, 'inutile.png'), createdAt: TWO_DAYS_AGO },
  });

  const attached = [draft, measured, external, unreadable];

  const notices = await db.artwork.createManyAndReturn({
    data: [
      { title: 'Notice publiée sans taille', status: 'PUBLISHED', writerId },
      { title: 'Brouillon sans taille', status: 'DRAFT', writerId },
    ],
  });

  await db.artworkImage.createMany({
    data: [
      { artworkId: notices[0].id, imageId: published.id },
      ...attached.map(image => ({ artworkId: notices[1].id, imageId: image.id })),
    ],
  });

  const exhibition = await db.exhibition.create({
    data: {
      title: 'Exposition sans taille',
      status: 'DRAFT',
      writerId,
      items: {
        create: { id: 'sizes-item', sortOrder: 0, title: 'Œuvre', imageId: exhibited.id },
      },
    },
  });

  const sizeOf = async ({ id }: { id: string }) =>
    db.image.findUniqueOrThrow({ where: { id }, select: { width: true, height: true } });

  expect(await runNightlyCron(page)).toMatchObject({ measuredImages: 3, deletedImages: 1 });

  expect(await sizeOf(published)).toStrictEqual({ width: 3, height: 2 });

  expect(await sizeOf(draft)).toStrictEqual({ width: 3, height: 2 });

  expect(await sizeOf(exhibited)).toStrictEqual({ width: 3, height: 2 });

  expect(await sizeOf(measured)).toStrictEqual({ width: 30, height: 20 });

  expect(await sizeOf(external)).toStrictEqual(NO_SIZE);

  expect(await sizeOf(unreadable)).toStrictEqual(NO_SIZE);

  expect(await db.image.findUnique({ where: { id: unused.id } })).toBeNull();

  expect(await runNightlyCron(page)).toMatchObject({ measuredImages: 0, deletedImages: 0 });

  await db.artwork.deleteMany({ where: { id: { in: notices.map(notice => notice.id) } } });

  await db.exhibition.delete({ where: { id: exhibition.id } });

  await db.image.deleteMany({
    where: { id: { in: [published, exhibited, ...attached].map(image => image.id) } },
  });

  await db.image.deleteMany({ where: { url } });
});
