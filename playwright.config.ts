import { defineConfig, devices } from '@playwright/test';
import { e2eEnv } from './scripts/e2e-env';
import { loadEnvFiles } from './scripts/env-files';

loadEnvFiles();

// A database and port of its own, recreated on every run: tests may write freely
const env = e2eEnv(process.env);

export default defineConfig({
  testDir: 'e2e',
  // Tests run side by side on the one seeded database: each changes only rows it created, or rows
  // no other test reads
  fullyParallel: true,
  workers: 4,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  timeout: 60_000,
  use: {
    baseURL: env.BASE_URL,
    locale: 'fr-BE',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    // New notices depend on every notice published while they run: they run first, one by one,
    // before any other test starts. Each CI shard runs them again.
    {
      name: 'new-notices',
      use: { ...devices['Desktop Chrome'] },
      testMatch: 'new-notices.spec.ts',
      fullyParallel: false,
    },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      testIgnore: 'new-notices.spec.ts',
      grepInvert: /iPhone/,
      dependencies: ['new-notices'],
    },
    // Safari on an iPhone, for the tests whose title names it
    {
      name: 'iphone',
      use: { ...devices['iPhone 13'] },
      testIgnore: 'new-notices.spec.ts',
      grep: /iPhone/,
      dependencies: ['new-notices'],
    },
  ],
  webServer: {
    // The built app, as readers get it: pages load and hydrate faster than on the dev server
    command: 'vpx scripts/e2e-database.ts && vp build && node .output/server/index.mjs',
    url: env.BASE_URL,
    // Views are counted only for requests carrying this header (reading.spec.ts sends it)
    // A key pair for these tests only, so push is on (notifications.spec.ts)
    env: {
      ...env,
      PORT: new URL(env.BASE_URL).port,
      CLIENT_IP_HEADER: 'x-real-ip',
      VAPID_PUBLIC_KEY:
        'BB5-7HYkxWipN8f9y3xk3WoqBFT_AbkW8FBs6JBe9Pk8wu1gTiFUuYY350rRVKDn7L1yU0NMUb5jJMtwvYV84zY',
      VAPID_PRIVATE_KEY: 'JNm04kt_vfco-BRm3FqHizepncutgvuVbWemfz1QSas',
      VAPID_SUBJECT: 'mailto:e2e@example.com',
      // Signs Better Auth's tokens: email-confirmation.spec.ts builds confirmation links with it
      BETTER_AUTH_SECRET: 'e2e-better-auth-secret-0123456789',
      // The nightly cron's secret, for image-cleanup.spec.ts
      CRON_SECRET: 'e2e-cron-secret-0123456789',
    },
    // Never reuse a server: it would run on data this run did not seed
    reuseExistingServer: false,
    timeout: 180_000,
    stdout: 'ignore',
    stderr: 'pipe',
  },
});
