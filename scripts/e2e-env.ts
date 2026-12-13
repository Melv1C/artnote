import { assertLocalDatabase } from './assert-local-db';
import { DEFAULT_BASE_URL, portOf } from '../src/lib/base-url';
import { databaseName, e2eDatabaseName, withDatabase } from './worktree-env';

const E2E_PORT_OFFSET = 1000;

/** What every end-to-end server gets beside its own database and port (playwright.config.ts). */
export const E2E_SERVER_ENV = {
  // Views are counted only for requests carrying this header (reading.spec.ts sends it)
  CLIENT_IP_HEADER: 'x-real-ip',
  // A key pair for these tests only, so push is on (notifications.spec.ts)
  VAPID_PUBLIC_KEY:
    'BB5-7HYkxWipN8f9y3xk3WoqBFT_AbkW8FBs6JBe9Pk8wu1gTiFUuYY350rRVKDn7L1yU0NMUb5jJMtwvYV84zY',
  VAPID_PRIVATE_KEY: 'JNm04kt_vfco-BRm3FqHizepncutgvuVbWemfz1QSas',
  VAPID_SUBJECT: 'mailto:e2e@example.com',
  // Signs Better Auth's tokens: email-confirmation.spec.ts builds confirmation links with it
  BETTER_AUTH_SECRET: 'e2e-better-auth-secret-0123456789',
  // The nightly cron's secret, for image-cleanup.spec.ts
  CRON_SECRET: 'e2e-cron-secret-0123456789',
};

/** Playwright's workers. Each one has a server and a database of its own. */
export const E2E_WORKERS = 4;

/**
 * Where one worker of the end-to-end run serves the app and keeps its data: a database of its own
 * beside this worktree's (recreated on every run), and the dev port plus 1000 for each worker
 * (4000 for worker 0, 5000 for worker 1…), so workers never see each other's data or the
 * worktree's, and never collide with its dev server.
 */
export function e2eEnv(env: { BASE_URL?: string; PRISMA_DATABASE_URL?: string }, worker = 0) {
  const url = assertLocalDatabase(env.PRISMA_DATABASE_URL);
  const base = new URL(env.BASE_URL ?? DEFAULT_BASE_URL);
  base.port = String(portOf(base.href) + E2E_PORT_OFFSET * (worker + 1));

  return {
    BASE_URL: base.origin,
    PRISMA_DATABASE_URL: withDatabase(url, e2eDatabaseName(databaseName(url), worker)),
  };
}

export type E2eEnv = ReturnType<typeof e2eEnv>;
