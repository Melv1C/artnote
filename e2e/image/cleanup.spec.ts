import { expect, PIXEL, test, users } from '~/e2e/fixtures';
import { E2E_SERVER_ENV } from '~/scripts/e2e-env';

const TWO_DAYS_AGO = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);

test('the nightly cron deletes an image nothing has used for a day, with its file', async ({
  page,
  signIn,
  db,
}) => {
  await signIn('admin');

  await page.goto('/dashboard/artworks/create');

  const fileChooser = page.waitForEvent('filechooser');

  await page.getByText('cliquez pour parcourir').click();

  const chooser = await fileChooser;

  await chooser.setFiles({ name: 'oubli.png', mimeType: 'image/png', buffer: PIXEL });

  await expect(page.getByText('1 image téléchargée')).toBeVisible();

  const url = (await page.getByRole('img', { name: 'Image' }).getAttribute('src')) ?? '';

  const unused = await db.image.findFirstOrThrow({ where: { url } });

  await db.image.update({ where: { id: unused.id }, data: { createdAt: TWO_DAYS_AGO } });

  const recent = await db.image.create({ data: { url: 'https://example.com/recent.png' } });

  const { admin } = users;

  const used = await db.image.create({
    data: { url: 'https://example.com/used.png', createdAt: TWO_DAYS_AGO },
  });

  const notice = await db.artwork.create({
    data: {
      title: 'Notice avec une image ancienne',
      status: 'DRAFT',
      writerId: admin.id,
      images: { create: { imageId: used.id } },
    },
  });

  const inExhibition = await db.image.create({
    data: { url: 'https://example.com/exhibition.png', createdAt: TWO_DAYS_AGO },
  });

  const cover = await db.image.create({
    data: { url: 'https://example.com/cover.png', createdAt: TWO_DAYS_AGO },
  });

  const exhibition = await db.exhibition.create({
    data: {
      title: 'Exposition avec une image ancienne',
      status: 'DRAFT',
      writerId: admin.id,
      coverId: cover.id,
      items: {
        create: { id: 'cleanup-item', sortOrder: 0, title: 'Œuvre', imageId: inExhibition.id },
      },
    },
  });

  const failing = await db.image.create({
    data: { url: url.replace(/[^/]+$/u, `${'a'.repeat(1100)}.png`), createdAt: TWO_DAYS_AGO },
  });

  const response = await page.request.get('/api/cron/prune-view-records', {
    headers: {
      authorization: `Bearer ${E2E_SERVER_ENV.CRON_SECRET}`,
    },
  });

  expect(response.ok()).toBe(true);

  expect(await response.json()).toMatchObject({ deletedImages: 1 });

  expect(await db.image.findUnique({ where: { id: unused.id } })).toBeNull();

  const deletedFile = await page.request.get(url);

  expect(deletedFile.status()).toBe(404);

  const keptIds = [recent.id, used.id, inExhibition.id, cover.id, failing.id];

  const kept = await db.image.findMany({ where: { id: { in: keptIds } } });

  expect(kept).toHaveLength(5);

  await db.artwork.delete({ where: { id: notice.id } });

  await db.exhibition.delete({ where: { id: exhibition.id } });

  await db.image.deleteMany({ where: { id: { in: keptIds } } });
});
