import { expect, test } from './fixtures';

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
