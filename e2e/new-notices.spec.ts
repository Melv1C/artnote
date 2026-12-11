import type { Page } from '@playwright/test';
import { accounts, expect, test, waitForHydration } from './fixtures';

const noticesLink = (page: Page, isNew: boolean) =>
  page
    .getByRole('navigation', { name: 'Navigation principale' })
    .getByRole(
      'link',
      isNew ? { name: 'Notices (nouvelles notices)' } : { name: 'Notices', exact: true },
    );

/** A notice's card or featured link, found by its title. */
const noticeLink = (page: Page, title: string) =>
  page.getByRole('link', { name: new RegExp(title) }).first();

test('a reader sees the notices published since their last visit, until they open them or the list', async ({
  page,
  db,
}) => {
  await page.goto('/');
  await waitForHydration(page);
  // The first visit marks nothing as new
  await expect(noticesLink(page, false)).toBeVisible();

  const admin = await db.user.findUniqueOrThrow({ where: { email: accounts.admin } });
  const stamp = Date.now();
  const titles = [`Notice nouvelle A ${stamp}`, `Notice nouvelle B ${stamp}`];
  const created = [];
  for (const title of titles) {
    created.push(
      await db.artwork.create({
        data: { title, status: 'PUBLISHED', publishedAt: new Date(), writerId: admin.id },
      }),
    );
  }
  const [first, second] = titles;

  try {
    await page.reload();
    await expect(noticesLink(page, true)).toBeVisible();
    await expect(noticeLink(page, first).getByText('Nouveau')).toBeVisible();
    await expect(noticeLink(page, second).getByText('Nouveau')).toBeVisible();

    // Opening one notice clears its tag only
    await noticeLink(page, first).click();
    await expect(page.getByRole('heading', { level: 1, name: first })).toBeVisible();
    await page.goto('/');
    await expect(noticeLink(page, second).getByText('Nouveau')).toBeVisible();
    await expect(noticeLink(page, first)).toBeVisible();
    await expect(noticeLink(page, first).getByText('Nouveau')).toHaveCount(0);
    await expect(noticesLink(page, true)).toBeVisible();

    // The list still tags what was new when it opened, then nothing is new any more
    await noticesLink(page, true).click();
    await expect(noticeLink(page, second).getByText('Nouveau')).toBeVisible();
    await expect(noticesLink(page, false)).toBeVisible();
    await page.goto('/');
    await waitForHydration(page);
    await expect(noticeLink(page, second)).toBeVisible();
    await expect(noticeLink(page, second).getByText('Nouveau')).toHaveCount(0);
    await expect(noticesLink(page, false)).toBeVisible();
  } finally {
    await db.artwork.deleteMany({ where: { id: { in: created.map(({ id }) => id) } } });
  }
});

test('a signed-in reader who opened the list on one device sees nothing new on another', async ({
  page,
  browser,
  baseURL,
  signIn,
  newReader,
  db,
}) => {
  // The other device first visits while signed out
  const other = await (await browser.newContext()).newPage();
  await other.goto('/');
  await waitForHydration(other);
  await expect(noticesLink(other, false)).toBeVisible();

  await signIn(newReader);
  await page.goto('/');
  await waitForHydration(page);

  const admin = await db.user.findUniqueOrThrow({ where: { email: accounts.admin } });
  const notice = await db.artwork.create({
    data: {
      title: `Notice nouvelle C ${Date.now()}`,
      status: 'PUBLISHED',
      publishedAt: new Date(),
      writerId: admin.id,
    },
  });

  try {
    await other.reload();
    await expect(noticesLink(other, true)).toBeVisible();

    await page.goto('/artworks');
    await expect(noticeLink(page, notice.title).getByText('Nouveau')).toBeVisible();
    await waitForHydration(page);

    // Signing in on the other device brings what the account has seen
    const response = await other.request.post('/api/auth/sign-in/email', {
      data: newReader,
      headers: { origin: baseURL ?? '' },
    });
    expect(response.ok()).toBe(true);
    await other.reload();
    await waitForHydration(other);
    await expect(noticesLink(other, false)).toBeVisible();
  } finally {
    await db.artwork.delete({ where: { id: notice.id } });
    await other.context().close();
  }
});

// Here because it publishes more notices than a page holds: they would push other tests' notices
// off the list's first page
test('a reader moves to the second page of the list, where new notices are still tagged', async ({
  page,
  db,
}) => {
  await page.goto('/');
  await waitForHydration(page);

  const admin = await db.user.findUniqueOrThrow({ where: { email: accounts.admin } });
  const stamp = Date.now();
  const title = (n: number) => `Notice paginée ${stamp} ${String(n).padStart(2, '0')}`;
  await db.artwork.createMany({
    data: Array.from({ length: 25 }, (_, i) => ({
      title: title(i + 1),
      status: 'PUBLISHED',
      publishedAt: new Date(),
      writerId: admin.id,
    })),
  });

  try {
    await page.goto(`/artworks?search=${stamp}`);
    await expect(page.getByRole('status').getByText('25 notices')).toBeAttached();
    await expect(noticeLink(page, title(24))).toBeVisible();
    await expect(noticeLink(page, title(25))).toHaveCount(0);

    await waitForHydration(page);
    await page.getByRole('link', { name: 'Suivant' }).click();
    await expect(page).toHaveURL(/[?&]page=2/);
    await expect(noticeLink(page, title(25)).getByText('Nouveau')).toBeVisible();
    await expect(noticeLink(page, title(24))).toHaveCount(0);
    await expect(page.getByText('Page 2 sur 2')).toBeVisible();
  } finally {
    await db.artwork.deleteMany({ where: { title: { startsWith: `Notice paginée ${stamp}` } } });
  }
});
