import { expect, notices, test, users } from './fixtures';

test.describe('outside production, search engines', () => {
  test('are told not to index a page', async ({ page }) => {
    const response = await page.goto('/');

    expect(response?.headers()['x-robots-tag']).toBe('noindex, nofollow');
  });

  test('are disallowed everything by robots.txt', async ({ request }) => {
    const response = await request.get('/robots.txt');

    expect(response.ok()).toBe(true);

    expect(await response.text()).toBe('User-agent: *\nDisallow: /\n');
  });
});

test('the sitemap lists published notices and not drafts', async ({ request }) => {
  const response = await request.get('/sitemap.xml');

  expect(response.ok()).toBe(true);

  const xml = await response.text();

  expect(xml).toContain(`/artworks/${notices.icarus.id}/paysage-avec-la-chute-d-icare</loc>`);
  expect(xml).not.toContain(notices.empire.id);
});

test('the sitemap lists published exhibitions and not drafts', async ({ request, db }) => {
  const writerId = users.admin.id;

  const published = await db.exhibition.create({
    data: { title: 'Publiée', status: 'PUBLISHED', publishedAt: new Date(), writerId },
  });

  const draft = await db.exhibition.create({
    data: { title: 'Dépubliée', status: 'DRAFT', publishedAt: new Date(), writerId },
  });

  const response = await request.get('/sitemap.xml');

  const xml = await response.text();

  expect(xml).toContain(`/expositions/${published.id}</loc>`);
  expect(xml).not.toContain(draft.id);

  await db.exhibition.deleteMany({ where: { id: { in: [published.id, draft.id] } } });
});

test('a notice page describes itself with its own text', async ({ page }) => {
  await page.goto(`/artworks/${notices.icarus.id}/paysage-avec-la-chute-d-icare`);

  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    'Au premier plan, un laboureur poursuit son travail. Icare, lui, disparaît presque dans un coin de la mer.',
  );
});

test('the feed lists published notices and not drafts', async ({ request }) => {
  const response = await request.get('/feed.xml');

  expect(response.ok()).toBe(true);
  expect(response.headers()['content-type']).toBe('application/rss+xml');

  const xml = await response.text();

  expect(xml).toContain(
    `/artworks/${notices.icarus.id}/paysage-avec-la-chute-d-icare?utm_source=rss</link>`,
  );

  expect(xml).not.toContain(notices.empire.id);
});

test('pages point readers and feed apps to the feed', async ({ page }) => {
  await page.goto('/');

  await expect(page.locator('link[rel="alternate"][type="application/rss+xml"]')).toHaveAttribute(
    'href',
    '/feed.xml',
  );

  await expect(
    page.getByRole('navigation', { name: 'Pied de page' }).getByRole('link', { name: 'Flux RSS' }),
  ).toHaveAttribute('href', '/feed.xml');
});
