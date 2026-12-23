import { expect, notices, test } from './fixtures';

test('every response carries the security headers', async ({ page, request }) => {
  for (const response of [await page.goto('/'), await request.get('/robots.txt')]) {
    expect(response?.headers()).toMatchObject({
      'strict-transport-security': 'max-age=31536000',
      'x-content-type-options': 'nosniff',
      'x-frame-options': 'DENY',
      'referrer-policy': 'strict-origin-when-cross-origin',
    });
  }
});

test('pages break no rule of the Content-Security-Policy', async ({ page, signIn }) => {
  const violations: string[] = [];

  await page.exposeFunction('reportViolation', (violation: string) => violations.push(violation));

  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', event => {
      // @ts-expect-error exposed above
      globalThis.reportViolation(`${event.violatedDirective} ${event.blockedURI}`);
    });
  });

  await page.route('https://tiles.openfreemap.org/**', async route =>
    route.fulfill({ json: { version: 8, sources: {}, layers: [] } }),
  );

  const response = await page.goto(`/artworks/${notices.lamb.id}`);

  expect(response?.headers()['content-security-policy-report-only']).toContain("'nonce-");

  await expect(page.getByRole('heading', { name: notices.lamb.title })).toBeVisible();

  await expect(page.getByRole('img', { name: 'Le retable de Gand ouvert' })).toBeVisible();

  await page.goto('/carte');

  await expect(page.getByRole('button', { name: 'Dézoomer' })).toBeVisible();

  await page.goto('/artworks');

  await page.getByRole('button', { name: 'Se connecter' }).click();

  await expect(page.getByLabel('Mot de passe')).toBeVisible();

  await signIn('admin');

  await page.goto('/dashboard/artworks/create');

  await expect(page.getByLabel('Titre *', { exact: true })).toBeVisible();

  expect(
    violations.filter(violation => !violation.startsWith('img-src https://example.com/')),
  ).toEqual([]);
});

test('server functions refuse calls from another site', async ({ page }) => {
  const calls = page.waitForRequest(
    request => request.url().includes('/_serverFn/') && request.method() === 'POST',
  );

  await page.goto(`/artworks/${notices.lamb.id}`);

  const call = await calls;

  const statusFrom = async (origin: Record<string, string>) => {
    const { 'content-type': contentType, 'x-tsr-serverfn': marker } = call.headers();

    const response = await page.request.post(call.url(), {
      headers: { 'content-type': contentType, 'x-tsr-serverfn': marker, ...origin },
      data: call.postData() ?? '',
    });

    return response.status();
  };

  expect(await statusFrom({ 'sec-fetch-site': 'same-origin' })).toBe(200);

  expect(await statusFrom({ 'sec-fetch-site': 'cross-site' })).toBe(403);

  expect(await statusFrom({ 'sec-fetch-site': 'same-site' })).toBe(403);

  expect(await statusFrom({ origin: 'https://example.com' })).toBe(403);
});
