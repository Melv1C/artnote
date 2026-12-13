import { test as base, expect, type APIResponse, type Page } from '@playwright/test';
import { SEED_PASSWORD, seedUsers } from '../prisma/seed-data';
import { createPrismaClient } from '../src/lib/prisma-client';

// The seed, in the run's own database. Every seed notice is written by admin; `empire` is a draft.
export {
  SEED_PASSWORD as PASSWORD,
  seedArtists as artists,
  seedNotices as notices,
  seedPlaces as places,
  seedImages as images,
} from '../prisma/seed-data';

export const accounts = {
  admin: seedUsers.admin.email,
  writer: seedUsers.writer.email,
  user: seedUsers.user.email,
  banned: seedUsers.banned.email,
};

type Account = keyof typeof accounts;

/** An account a test signed up itself, so it may change it freely. */
interface Credentials {
  email: string;
  password: string;
}

export const test = base.extend<
  {
    /** Post a sign-in to Better Auth and return its response; a success signs the page in. */
    attemptSignIn: (account: Account | Credentials) => Promise<APIResponse>;
    /** Sign in through Better Auth's endpoint; the session cookie lands in the page's context. */
    signIn: (account: Account | Credentials) => Promise<void>;
    /** A reader account signed up for this test alone, with the user role and a confirmed address. */
    newReader: Credentials;
  },
  { db: ReturnType<typeof createPrismaClient> }
>({
  // Every page load waits for React to hydrate the page: a click or a keystroke before it is lost
  context: async ({ context }, provide) => {
    context.on('page', page => {
      const goto = page.goto.bind(page);
      const reload = page.reload.bind(page);
      page.goto = async (...args) => {
        const response = await goto(...args);
        await waitForHydration(page);
        return response;
      };
      page.reload = async (...args) => {
        const response = await reload(...args);
        await waitForHydration(page);
        return response;
      };
    });
    await provide(context);
  },

  attemptSignIn: async ({ page, baseURL }, provide) => {
    await provide(account => {
      const { email, password } =
        typeof account === 'string'
          ? { email: accounts[account], password: SEED_PASSWORD }
          : account;
      return page.request.post('/api/auth/sign-in/email', {
        data: { email, password },
        // Better Auth rejects a cookie-setting request from any origin but BASE_URL
        headers: { origin: baseURL ?? '' },
      });
    });
  },

  signIn: async ({ attemptSignIn }, provide) => {
    await provide(async account => {
      const response = await attemptSignIn(account);
      const name = typeof account === 'string' ? account : account.email;
      expect(response.ok(), `sign-in as ${name}`).toBe(true);
    });
  },

  newReader: async ({ request, baseURL, db }, provide, testInfo) => {
    const reader = {
      email: `reader-${testInfo.testId}-${Date.now()}@example.com`,
      password: SEED_PASSWORD,
    };
    // Its own request context: signing up does not sign the page in
    const response = await request.post('/api/auth/sign-up/email', {
      data: { ...reader, name: 'Lecteur de test' },
      headers: { origin: baseURL ?? '' },
    });
    expect(response.ok(), `sign-up as ${reader.email}`).toBe(true);
    // As if the reader had opened the confirmation link, so the account can sign in
    await db.user.update({ where: { email: reader.email }, data: { emailVerified: true } });
    await provide(reader);
  },

  /** The run's database, the one the web server uses, to restore seed rows a test changed. */
  db: [
    // oxlint-disable-next-line no-empty-pattern -- Playwright reads a fixture's dependencies from it
    async ({}, provide, workerInfo) => {
      const url = workerInfo.config.webServer?.env?.PRISMA_DATABASE_URL;
      if (!url) throw new Error('playwright.config.ts gives the web server no PRISMA_DATABASE_URL');
      const prisma = createPrismaClient(url);
      await provide(prisma);
      await prisma.$disconnect();
    },
    { scope: 'worker' },
  ],
});

/** Wait until React has hydrated the page: a click or a keystroke before it is lost. */
export async function waitForHydration(page: Page) {
  await page.waitForLoadState('networkidle');
  await page.locator('html[data-hydrated]').waitFor({ state: 'attached' });
  // Content behind a <Suspense> hydrates after the shell: wait until React owns every component
  await page.waitForFunction(() =>
    [...document.querySelectorAll('[data-slot]')].every(element =>
      Object.keys(element).some(key => key.startsWith('__reactProps$')),
    ),
  );
}

/**
 * Open the new notice form and type its title, published or as the default draft. The notice is
 * not saved: the test goes on with the form, then clicks "Créer la notice".
 */
export async function startNotice(page: Page, title: string, { published = false } = {}) {
  await page.goto('/dashboard/artworks/create');
  await page.getByLabel('Titre *', { exact: true }).fill(title);
  if (published) {
    await page.getByRole('combobox', { name: 'Statut', exact: true }).click();
    await page.getByRole('option', { name: 'Publiée', exact: true }).click();
  }
}

export { expect };
