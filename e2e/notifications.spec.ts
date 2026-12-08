import { expect, test } from './fixtures';

// Headless Chromium cannot reach a push service (its registration fails with "permission
// denied"), so the page's PushManager is stubbed with a fake subscription. The service worker,
// the server functions and the database are real.
test('a reader subscribes this device to notifications, once, and unsubscribes it', async ({
  page,
  db,
}, testInfo) => {
  const endpoint = `https://push.example.com/e2e-${testInfo.testId}`;
  await page.addInitScript(endpoint => {
    let current: PushSubscription | null = null;
    const subscription = {
      endpoint,
      toJSON: () => ({
        endpoint,
        expirationTime: null,
        keys: { p256dh: `B${'a'.repeat(86)}`, auth: 'b'.repeat(22) },
      }),
      unsubscribe: async () => {
        current = null;
        return true;
      },
    } as unknown as PushSubscription;
    PushManager.prototype.subscribe = async () => (current = subscription);
    PushManager.prototype.getSubscription = async () => current;
  }, endpoint);
  const rows = () => db.pushSubscription.count({ where: { endpoint } });

  await page.goto('/artworks');
  await page.getByRole('button', { name: 'Recevoir les nouvelles notices' }).click();
  const stop = page.getByRole('button', { name: 'Ne plus recevoir les nouvelles notices' });
  await expect(stop).toBeVisible();
  await expect.poll(rows).toBe(1);

  // The browser forgot its subscription (the stub's lives in the page): subscribing again
  // stores the same endpoint once
  await page.reload();
  await page.getByRole('button', { name: 'Recevoir les nouvelles notices' }).click();
  await expect(stop).toBeVisible();
  expect(await rows()).toBe(1);

  await stop.click();
  await expect(page.getByRole('button', { name: 'Recevoir les nouvelles notices' })).toBeVisible();
  await expect.poll(rows).toBe(0);
});

test('a browser without the Push API gets no notifications button', async ({ page }) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, 'PushManager');
  });
  await page.goto('/artworks');
  await expect(page.getByRole('heading', { name: 'Notices' })).toBeVisible();
  await page.waitForLoadState('networkidle');
  await expect(page.getByRole('button', { name: /nouvelles notices/ })).toHaveCount(0);
});
