import type { Page } from '@playwright/test';
import { createECDH, randomBytes } from 'node:crypto';
import { createServer } from 'node:net';
import { expect, startNotice, test } from './fixtures';

// Headless Chromium cannot reach a push service (its registration fails with "permission
// denied") and reports the notification permission as denied, so the page's PushManager is
// stubbed with a fake subscription and the permission as not asked yet. The service worker,
// the server functions and the database are real.
function stubPushManager(page: Page, endpoint: string) {
  return page.addInitScript(endpoint => {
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
    Object.defineProperty(Notification, 'permission', { get: () => 'default' });
  }, endpoint);
}

test('a reader subscribes this device to notifications, once, and unsubscribes it', async ({
  page,
  db,
}, testInfo) => {
  // A Windows push service host that does not resolve: no notification leaves the test
  const endpoint = `https://e2e.notify.windows.com/w/?token=${testInfo.testId}`;
  await stubPushManager(page, endpoint);
  const rows = () => db.pushSubscription.count({ where: { endpoint } });

  await page.goto('/artworks');
  await page.getByRole('button', { name: 'Me prévenir' }).click();
  await expect(page.getByText('Ne manquez aucune notice')).toHaveCount(0);
  await expect.poll(rows).toBe(1);

  // The browser forgot its subscription (the stub's lives in the page): subscribing again
  // stores the same endpoint once
  await page.reload();
  await page.getByRole('button', { name: 'Me prévenir' }).click();
  await expect(page.getByText('Ne manquez aucune notice')).toHaveCount(0);
  expect(await rows()).toBe(1);

  // The bell in the header stops it, from any page (a link: a reload would drop the stub's subscription)
  await page
    .getByRole('navigation', { name: 'Navigation principale' })
    .getByRole('link', { name: 'Carte' })
    .click();
  await page.getByRole('button', { name: 'Notifications' }).click();
  await page.getByRole('button', { name: 'Ne plus me prévenir' }).click();
  await expect.poll(rows).toBe(0);
  await expect(page.getByRole('button', { name: 'Me prévenir' })).toBeVisible();
});

test('a device whose push service is unknown is not subscribed', async ({ page, db }, testInfo) => {
  const endpoint = `https://push.example.com/e2e-${testInfo.testId}`;
  await stubPushManager(page, endpoint);

  await page.goto('/artworks');
  await page.getByRole('button', { name: 'Me prévenir' }).click();
  await expect(page.getByText('Impossible d’activer les notifications')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Me prévenir' })).toBeVisible();
  expect(await db.pushSubscription.count({ where: { endpoint } })).toBe(0);
});

test('a writer publishes without waiting for a push service that does not answer', async ({
  page,
  signIn,
  db,
}) => {
  // A push service that accepts the connection and never answers: sending to it takes 10 s
  let connections = 0;
  const stalled = createServer(() => connections++);
  await new Promise<void>(resolve => stalled.listen(0, '127.0.0.1', resolve));
  const { port } = stalled.address() as { port: number };
  const endpoint = `https://127.0.0.1:${port}/e2e-${Date.now()}`;
  await db.pushSubscription.create({
    data: {
      endpoint,
      p256dh: createECDH('prime256v1').generateKeys('base64url'),
      auth: randomBytes(16).toString('base64url'),
    },
  });
  try {
    await signIn('admin');
    await startNotice(page, `Notice sans attente ${Date.now()}`, { published: true });
    await page.getByRole('button', { name: 'Créer la notice' }).click();
    await expect(page.getByText('Notice créée avec succès !')).toBeVisible({ timeout: 5_000 });
    // The notification still leaves, after the response
    await expect.poll(() => connections).toBe(1);
  } finally {
    await db.pushSubscription.deleteMany({ where: { endpoint } });
    stalled.close();
  }
});

test('a reader hides the invitation for good and keeps the bell', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Notification, 'permission', { get: () => 'default' });
  });
  await page.goto('/artworks');
  await page.getByRole('button', { name: 'Masquer' }).click();
  await expect(page.getByText('Ne manquez aucune notice')).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole('button', { name: 'Notifications' })).toBeVisible();
  await expect(page.getByText('Ne manquez aucune notice')).toHaveCount(0);
});

test('a browser without the Push API gets no invitation and no bell', async ({ page }) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, 'PushManager');
  });
  await page.goto('/artworks');
  await expect(page.getByRole('heading', { name: 'Notices' })).toBeVisible();
  await expect(page.getByText('Ne manquez aucune notice')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Notifications' })).toHaveCount(0);
});

test('a reader on an iPhone is asked to add ArtNote to the home screen before subscribing', async ({
  page,
}) => {
  await page.goto('/artworks');
  await page.getByRole('button', { name: 'Comment faire ?' }).click();
  const sheet = page.getByRole('dialog', { name: 'Emportez ArtNote au musée' });
  await expect(sheet.getByText('Sur l’écran d’accueil')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Me prévenir' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);

  // The bell leads to the same steps
  await page.getByRole('button', { name: 'Notifications' }).click();
  await page.getByRole('button', { name: 'Ajouter à l’écran d’accueil' }).click();
  await expect(sheet.getByText('Sur l’écran d’accueil')).toBeVisible();
});

test('a reader who blocked notifications reads why in the bell, not in the list', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(Notification, 'permission', { get: () => 'denied' });
  });
  await page.goto('/artworks');
  await page.getByRole('button', { name: 'Notifications' }).click();
  await expect(page.getByText(/Vous avez bloqué les notifications d’ArtNote/)).toBeVisible();
  await expect(page.getByText('Ne manquez aucune notice')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Me prévenir' })).toHaveCount(0);
});

test.describe('on iOS', () => {
  // Chromium with Safari's user agent: WebKit on Linux, which the iPhone tests use, has no Push API
  test.use({
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  });

  test('a reader who opened ArtNote from the home screen is invited to subscribe', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'standalone', { get: () => true });
      Object.defineProperty(Notification, 'permission', { get: () => 'default' });
    });
    await page.goto('/artworks');
    await expect(page.getByRole('button', { name: 'Me prévenir' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Comment faire ?' })).toHaveCount(0);
  });
});
