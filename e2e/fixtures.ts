import { test as base, expect, type APIResponse, type Page } from '@playwright/test';
import { SEED_PASSWORD, seedUsers } from '../prisma/seed-data/users';
import type { E2eEnv } from '../scripts/e2e-env';
import { createPrismaClient } from '../src/lib/db/client';

// The seed, in the run's own database. Every seed notice is written by admin; `empire` is a draft.
export { seedArtists as artists } from '../prisma/seed-data/artists';
export {
  seedNotices as notices,
  seedImages as images,
  seedLambDetail as lambDetail,
} from '../prisma/seed-data/notices';
export { seedPlaces as places } from '../prisma/seed-data/places';
export { seedTerms as terms } from '../prisma/seed-data/terms';
export { SEED_PASSWORD as PASSWORD, seedUsers as users } from '../prisma/seed-data/users';

/** A 3×2 PNG to upload. */
export const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAMAAAACCAIAAAASFvFNAAAAEElEQVR4nGP4z8AAQQxwFgBB0gX7h/C5SAAAAABJRU5ErkJggg==',
  'base64',
);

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
  {
    /** Every worker's server and database, from playwright.config.ts. */
    e2eWorkers: E2eEnv[];
    /** This worker's server and database. */
    server: E2eEnv;
    db: ReturnType<typeof createPrismaClient>;
  }
>({
  e2eWorkers: [[], { option: true, scope: 'worker' }],
  // Each worker has its own server and database: no test sees another worker's writes
  server: [
    async ({ e2eWorkers }, provide, workerInfo) => {
      await provide(e2eWorkers[workerInfo.parallelIndex]);
    },
    { scope: 'worker' },
  ],
  baseURL: async ({ server }, provide) => {
    await provide(server.BASE_URL);
  },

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

  /** The worker's database, the one its web server uses, to restore seed rows a test changed. */
  db: [
    async ({ server }, provide) => {
      const prisma = createPrismaClient(server.PRISMA_DATABASE_URL);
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
