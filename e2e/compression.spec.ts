import { expect, test } from './fixtures';

test('the browser downloads the scripts and styles compressed', async ({ page, request }) => {
  await page.goto('/');

  const files = await page
    .locator('link[rel="stylesheet"], link[rel="modulepreload"]')
    .evaluateAll(links => links.map(link => link.getAttribute('href') ?? ''));

  const styles = files.find(file => file.endsWith('.css'));
  const script = files.find(file => file.endsWith('.js'));

  for (const file of [styles, script]) {
    for (const encoding of ['br', 'gzip']) {
      const response = await request.get(file ?? '', { headers: { 'accept-encoding': encoding } });

      expect(response.headers()).toMatchObject({
        'content-encoding': encoding,
        vary: 'Accept-Encoding',
      });
    }
  }
});
