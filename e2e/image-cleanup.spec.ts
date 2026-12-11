import { accounts, expect, test, waitForHydration } from './fixtures';

// A 3×2 PNG
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAMAAAACCAIAAAASFvFNAAAAEElEQVR4nGP4z8AAQQxwFgBB0gX7h/C5SAAAAABJRU5ErkJggg==',
  'base64',
);

const TWO_DAYS_AGO = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);

test('the nightly cron deletes an image no notice has used for a day, with its file', async ({
  page,
  signIn,
  db,
}) => {
  // An upload left in an editor that was never saved, two days ago
  await signIn('admin');
  await page.goto('/dashboard/artworks/create');
  await waitForHydration(page);
  const fileChooser = page.waitForEvent('filechooser');
  await page.getByText('cliquez pour parcourir').click();
  await (await fileChooser).setFiles({ name: 'oubli.png', mimeType: 'image/png', buffer: PIXEL });
  await expect(page.getByText('1 image téléchargée')).toBeVisible();
  const url = (await page.getByRole('img', { name: 'Image' }).getAttribute('src')) ?? '';
  const unused = await db.image.findFirstOrThrow({ where: { url } });
  await db.image.update({ where: { id: unused.id }, data: { createdAt: TWO_DAYS_AGO } });

  // An unused upload within the grace period
  const recent = await db.image.create({ data: { url: 'https://example.com/recent.png' } });
  // An old image a notice uses
  const admin = await db.user.findUniqueOrThrow({ where: { email: accounts.admin } });
  const used = await db.image.create({
    data: { url: 'https://example.com/used.png', createdAt: TWO_DAYS_AGO },
  });
  const notice = await db.artwork.create({
    data: {
      title: 'Notice avec une image ancienne',
      status: 'DRAFT',
      writerId: admin.id,
      images: { create: { imageId: used.id, createdById: admin.id, updatedById: admin.id } },
    },
  });
  // An old unused image whose file fails to delete: the storage refuses a key over 1024 bytes
  const failing = await db.image.create({
    data: { url: url.replace(/[^/]+$/, `${'a'.repeat(1100)}.png`), createdAt: TWO_DAYS_AGO },
  });

  const response = await page.request.get('/api/cron/prune-view-records', {
    headers: {
      authorization: `Bearer ${test.info().config.webServer?.env?.CRON_SECRET}`,
    },
  });
  expect(response.ok()).toBe(true);
  expect(await response.json()).toMatchObject({ deletedImages: 1 });

  expect(await db.image.findUnique({ where: { id: unused.id } })).toBeNull();
  expect((await page.request.get(url)).status()).toBe(404);
  const kept = await db.image.findMany({ where: { id: { in: [recent.id, used.id, failing.id] } } });
  expect(kept).toHaveLength(3);

  await db.artwork.delete({ where: { id: notice.id } });
  await db.image.deleteMany({ where: { id: { in: [recent.id, used.id, failing.id] } } });
});
