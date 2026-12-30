import { E2E_SERVER_ENV } from '~/scripts/e2e-env';

import { expect, notices, stubPushManager, test } from './fixtures';

const from = (address: string) => ({ [E2E_SERVER_ENV.CLIENT_IP_HEADER]: address });

test('an address above 100 requests in 10 seconds is refused, another one is served', async ({
  request,
}) => {
  const headers = from('203.0.113.100');

  const responses = await Promise.all(
    Array.from({ length: 100 }, async () => request.get('/robots.txt', { headers })),
  );

  expect(responses.every(response => response.ok())).toBe(true);

  const page = await request.get('/about', { headers });

  expect(page.status()).toBe(429);

  expect(await page.text()).toContain('Trop de requêtes');

  const serverFunction = await request.post('/_serverFn/any', { headers });

  expect(serverFunction.status()).toBe(429);

  const staticFile = await request.get('/sw.js', { headers });

  expect(staticFile.status()).toBe(200);

  const otherAddress = await request.get('/about', { headers: from('203.0.113.101') });

  expect(otherAddress.status()).toBe(200);
});

test('an address subscribes at most 10 devices per hour', async ({
  page,
  request,
  db,
}, testInfo) => {
  const endpoint = `https://e2e.notify.windows.com/w/?token=${testInfo.testId}`;
  const where = { endpoint: { startsWith: endpoint } };

  await stubPushManager(page, `${endpoint}-0`);

  await page.goto('/artworks');

  const subscribing = page.waitForRequest(sent => sent.postData()?.includes(endpoint) ?? false);

  await page.getByRole('button', { name: 'Me prévenir' }).click();

  const sent = await subscribing;

  const subscribe = async (device: number, address: string) =>
    request.post(sent.url(), {
      headers: { ...(await sent.allHeaders()), ...from(address) },
      data: sent.postData()?.replace(`${endpoint}-0`, `${endpoint}-${device}`),
    });

  try {
    for (let device = 1; device <= 10; device += 1) {
      const accepted = await subscribe(device, '203.0.113.110');

      expect(accepted.status()).toBe(200);
    }

    const refused = await subscribe(11, '203.0.113.110');

    expect(refused.status()).toBe(429);

    expect(await refused.text()).toContain('Trop de requêtes');

    const refusedRow = await db.pushSubscription.findFirst({
      where: { endpoint: `${endpoint}-11` },
    });

    expect(refusedRow).toBeNull();

    const otherAddress = await subscribe(12, '203.0.113.111');

    expect(otherAddress.status()).toBe(200);
  } finally {
    await db.pushSubscription.deleteMany({ where });
  }
});

test('an admin browses the notices and the dashboard without reaching the limit', async ({
  page,
  signIn,
}) => {
  const refused: string[] = [];

  page.on('response', response => {
    if (response.status() === 429) {
      refused.push(response.url());
    }
  });

  await page.setExtraHTTPHeaders(from('203.0.113.102'));

  await signIn('admin');

  await page.goto('/artworks');

  for (const { title } of [notices.lamb, notices.icarus]) {
    const preload = page.waitForResponse(/\/_serverFn\//u);

    await page.getByRole('link', { name: title }).first().hover();

    await preload;
  }

  await page.goto('/dashboard');

  await page.goto('/dashboard/artworks');

  await expect(page.getByRole('link', { name: notices.lamb.title }).first()).toBeVisible();

  expect(refused).toStrictEqual([]);
});
