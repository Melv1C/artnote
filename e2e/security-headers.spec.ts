import { expect, notices, test, waitForHydration } from './fixtures';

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
  await page.addInitScript(() =>
    document.addEventListener('securitypolicyviolation', event =>
      // @ts-expect-error exposed above
      window.reportViolation(`${event.violatedDirective} ${event.blockedURI}`),
    ),
  );
  // The map's style comes from OpenFreeMap; a blank one keeps the test off the network
  await page.route('https://tiles.openfreemap.org/**', route =>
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
  await waitForHydration(page);

  // Tests running alongside publish notices with fake images from example.com, which the policy
  // rightly blocks
  expect(
    violations.filter(violation => !violation.startsWith('img-src https://example.com/')),
  ).toEqual([]);
});
