import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

// A 3×2 PNG
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAMAAAACCAIAAAASFvFNAAAAEElEQVR4nGP4z8AAQQxwFgBB0gX7h/C5SAAAAABJRU5ErkJggg==',
  'base64',
);

async function chooseNoticeImage(
  page: Page,
  file: { name: string; mimeType: string; buffer: Buffer },
) {
  await page.goto('/dashboard/artworks/create');
  await page.waitForLoadState('networkidle');
  const fileChooser = page.waitForEvent('filechooser');
  await page.getByText('cliquez pour parcourir').click();
  await (await fileChooser).setFiles(file);
}

test('a file that is not an image is refused, whatever type the browser declares', async ({
  page,
  signIn,
}) => {
  await signIn('admin');
  await chooseNoticeImage(page, {
    name: 'page.png',
    mimeType: 'image/png',
    buffer: Buffer.from('<!doctype html><script>alert(1)</script>'),
  });
  await expect(page.getByText('Erreur lors du téléchargement de 1 image')).toBeVisible();
  await expect(page.getByRole('img', { name: 'Image' })).toHaveCount(0);
});

test('an image is stored in the format of its bytes, not the declared one', async ({
  page,
  signIn,
}) => {
  await signIn('admin');
  await chooseNoticeImage(page, { name: 'icare.jpg', mimeType: 'image/jpeg', buffer: PIXEL });
  await expect(page.getByText('1 image téléchargée')).toBeVisible();

  const src = await page.getByRole('img', { name: 'Image' }).getAttribute('src');
  expect(src).toMatch(/\/artworks\/[^/]+\.png$/);
  const stored = await page.request.get(src ?? '');
  expect(stored.headers()['content-type']).toBe('image/png');
});

test('a reader changes their avatar, and their previous avatar file is deleted', async ({
  page,
  signIn,
  newReader,
  db,
}) => {
  await signIn(newReader);
  await page.goto('/profile');
  await page.waitForLoadState('networkidle');
  const avatarUrl = async () =>
    (await db.user.findUniqueOrThrow({ where: { email: newReader.email } })).image ?? '';
  const changeAvatar = async () => {
    const before = await avatarUrl();
    const fileChooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Changer' }).click();
    await (await fileChooser).setFiles({ name: 'moi.png', mimeType: 'image/png', buffer: PIXEL });
    await expect.poll(avatarUrl).not.toBe(before);
    await expect(page.getByRole('button', { name: 'Changer' })).toBeEnabled();
    return avatarUrl();
  };

  const first = await changeAvatar();
  expect((await page.request.get(first)).ok()).toBe(true);
  const second = await changeAvatar();
  expect((await page.request.get(second)).ok()).toBe(true);
  expect((await page.request.get(first)).status()).toBe(404);
});
