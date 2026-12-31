import { request as httpRequest } from 'node:http';

import { E2E_SERVER_ENV } from '~/scripts/e2e-env';

import { expect, notices, PASSWORD, stubPushManager, test } from './fixtures';

const from = (address: string) => ({ [E2E_SERVER_ENV.CLIENT_IP_HEADER]: address });

test('an address above 100 requests in 10 seconds is refused, another one is served', async ({
  request,
}) => {
  const headers = from('203.0.113.100');

  for (let sent = 0; sent < 100; sent += 1) {
    const response = await request.get('/robots.txt', { headers });

    expect(response.status()).toBe(200);
  }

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

const BODY_LIMIT = 11 * 1024 * 1024;

for (const path of ['/about', '/_serverFn/any', '/api/auth/sign-in/email', '/stats/api/send']) {
  test(`a body over 11 MB is refused on ${path}`, async ({ baseURL }) => {
    const body = new Blob([new Uint8Array(BODY_LIMIT + 1)]);
    const url = new URL(path, baseURL);

    const declared = await fetch(url, { method: 'POST', body });

    expect(declared.status).toBe(413);

    const stream = { method: 'POST', body: body.stream(), duplex: 'half' };

    const streamed = await fetch(url, stream);

    expect(streamed.status).toBe(413);
  });
}

test('an address has at most 20 requests in progress, and a dropped one frees its place', async ({
  request,
  baseURL,
}) => {
  const headers = from('203.0.113.120');

  const unfinished = Array.from({ length: 20 }, () => {
    const sent = httpRequest(new URL('/api/auth/sign-in/email', baseURL), {
      method: 'POST',
      headers: { ...headers, 'content-type': 'application/json', 'content-length': 100 },
    });

    sent.on('error', () => {
      sent.destroy();
    });

    sent.flushHeaders();

    return sent;
  });

  const statusFrom = async (address: string) => {
    const response = await request.get('/about', { headers: from(address) });

    return response.status();
  };

  try {
    await expect.poll(async () => statusFrom('203.0.113.120')).toBe(429);

    expect(await statusFrom('203.0.113.121')).toBe(200);

    unfinished[0]?.destroy();

    await expect.poll(async () => statusFrom('203.0.113.120')).toBe(200);
  } finally {
    for (const sent of unfinished) {
      sent.destroy();
    }
  }
});

test('an address makes at most 100 calls to /stats in 10 seconds, counted apart from its pages', async ({
  request,
}) => {
  const headers = from('203.0.113.130');

  for (let sent = 0; sent < 100; sent += 1) {
    const response = await request.get('/stats/unknown', { headers });

    expect(response.status()).toBe(404);
  }

  const script = await request.get('/stats/script.js', { headers });

  expect(script.status()).toBe(429);

  const page = await request.get('/about', { headers });

  expect(page.status()).toBe(200);
});

test('an IPv6 network creates at most 10 accounts per hour', async ({
  request,
  baseURL,
  db,
}, testInfo) => {
  const prefix = `limit-${testInfo.testId}-${Date.now()}`;

  const signUp = async (account: number, address: string) =>
    request.post('/api/auth/sign-up/email', {
      data: { name: 'Lectrice', email: `${prefix}-${account}@example.com`, password: PASSWORD },
      headers: { origin: baseURL ?? '', ...from(address) },
    });

  for (let account = 1; account <= 10; account += 1) {
    const accepted = await signUp(account, `2001:db8:0:1::${account}`);

    expect(accepted.status()).toBe(200);
  }

  const refused = await signUp(11, '2001:db8:0:1::11');

  expect(refused.status()).toBe(429);

  const created = await db.user.findMany({ where: { email: { startsWith: prefix } } });

  expect(created).toHaveLength(10);

  const otherNetwork = await signUp(12, '2001:db8:0:2::1');

  expect(otherNetwork.status()).toBe(200);
});
