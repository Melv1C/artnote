import { createECDH, randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:net';

import type { Page } from '@playwright/test';

import { expect, startNotice, test } from './fixtures';

async function stubPushManager(page: Page, endpoint: string) {
  return page.addInitScript(stubEndpoint => {
    let current: PushSubscription | null = null;

    const subscription = {
      endpoint: stubEndpoint,
      toJSON: () => ({
        endpoint: stubEndpoint,
        expirationTime: null,
        keys: { p256dh: `B${'a'.repeat(86)}`, auth: 'b'.repeat(22) },
      }),
      // oxlint-disable-next-line typescript/require-await
      unsubscribe: async () => {
        current = null;

        return true;
      },
    } as unknown as PushSubscription;

    // oxlint-disable-next-line typescript/require-await
    PushManager.prototype.subscribe = async () => (current = subscription);
    // oxlint-disable-next-line typescript/require-await
    PushManager.prototype.getSubscription = async () => current;

    Object.defineProperty(Notification, 'permission', { get: () => 'default' });
  }, endpoint);
}

test('a reader subscribes this device to notifications, once, and unsubscribes it', async ({
  page,
  db,
}, testInfo) => {
  const endpoint = `https://e2e.notify.windows.com/w/?token=${testInfo.testId}`;

  await stubPushManager(page, endpoint);

  const rows = async () => db.pushSubscription.count({ where: { endpoint } });

  await page.goto('/artworks');

  await page.getByRole('button', { name: 'Me prévenir' }).click();

  await expect(page.getByText('Ne manquez aucune notice')).toHaveCount(0);

  await expect.poll(rows).toBe(1);

  await page.reload();

  await page.getByRole('button', { name: 'Me prévenir' }).click();

  await expect(page.getByText('Ne manquez aucune notice')).toHaveCount(0);

  expect(await rows()).toBe(1);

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

  const remaining = await db.pushSubscription.findFirst({ where: { endpoint } });

  expect(remaining).toBeNull();
});

test.describe('with a device whose push service does not answer', () => {
  let connections = 0;
  let endpoint = '';

  const stalled = createServer(() => {
    connections += 1;
  });

  test.beforeEach(async ({ db }) => {
    connections = 0;

    stalled.listen(0, '127.0.0.1');

    await once(stalled, 'listening');

    const { port } = stalled.address() as { port: number };

    endpoint = `https://127.0.0.1:${port}/e2e-${Date.now()}`;

    await db.pushSubscription.create({
      data: {
        endpoint,
        p256dh: createECDH('prime256v1').generateKeys('base64url'),
        auth: randomBytes(16).toString('base64url'),
      },
    });
  });

  test.afterEach(async ({ db }) => {
    await db.pushSubscription.deleteMany({ where: { endpoint } });

    stalled.close();
  });

  test('a writer publishes a notice without waiting for it', async ({ page, signIn }) => {
    await signIn('admin');

    await startNotice(page, `Notice sans attente ${Date.now()}`, { published: true });

    await page.getByRole('button', { name: 'Créer la notice' }).click();

    await expect(page.getByText('Notice créée avec succès !')).toBeVisible({ timeout: 5000 });

    await expect.poll(() => connections).toBe(1);
  });

  test('an exhibition sends one notification, at its first publication only', async ({
    page,
    signIn,
  }) => {
    const title = `Exposition annoncée ${Date.now()}`;

    const save = async (button: 'Créer' | 'Enregistrer', status: 'Brouillon' | 'Publiée') => {
      await page.getByRole('combobox', { name: 'Statut', exact: true }).click();

      await page.getByRole('option', { name: status, exact: true }).click();

      await page.getByRole('button', { name: button, exact: true }).click();

      await expect(page).toHaveURL(/\/dashboard\/expositions$/u);
    };

    const create = async (name: string, status: 'Brouillon' | 'Publiée') => {
      await page.goto('/dashboard/expositions/create');

      await page.getByLabel('Titre *', { exact: true }).fill(name);

      await save('Créer', status);
    };

    const update = async (status: 'Brouillon' | 'Publiée') => {
      await page.getByRole('link', { name: title }).click();

      await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible();

      await save('Enregistrer', status);
    };

    await signIn('admin');

    await create(title, 'Brouillon');

    expect(connections).toBe(0);

    await update('Publiée');

    await expect.poll(() => connections).toBe(1);

    await update('Brouillon');

    await update('Publiée');

    expect(connections).toBe(1);

    await create(`${title} (autre)`, 'Publiée');

    await expect.poll(() => connections).toBe(2);
  });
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
    Reflect.deleteProperty(globalThis, 'PushManager');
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

  await expect(page.getByText(/Vous avez bloqué les notifications d’ArtNote/u)).toBeVisible();

  await expect(page.getByText('Ne manquez aucune notice')).toHaveCount(0);

  await expect(page.getByRole('button', { name: 'Me prévenir' })).toHaveCount(0);
});

test.describe('on iOS', () => {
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
