import { defineConfig, devices } from '@playwright/test';
import { E2E_SERVER_ENV, E2E_WORKERS, type E2eEnv, e2eEnv } from './scripts/e2e-env';
import { loadEnvFiles } from './scripts/env-files';

loadEnvFiles();

// Each worker has a database and a port of its own, recreated on every run: tests may write freely
const workers = Array.from({ length: E2E_WORKERS }, (_, worker) => e2eEnv(process.env, worker));

export default defineConfig<object, { e2eWorkers: E2eEnv[] }>({
  testDir: 'e2e',
  // Tests run side by side, each worker on its own copy of the seeded database (baseURL in
  // e2e/fixtures.ts). The tests of one worker share its copy: each changes only rows it created, or
  // rows no other test reads
  fullyParallel: true,
  workers: E2E_WORKERS,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  timeout: 60_000,
  use: {
    e2eWorkers: workers,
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
  // One server per worker, started in order: the first recreates the databases and builds the app
  webServer: workers.map((env, worker) => ({
    // The built app, as readers get it: pages load and hydrate faster than on the dev server
    command:
      worker === 0
        ? 'vpx scripts/e2e-database.ts && vp build && node .output/server/index.mjs'
        : 'node .output/server/index.mjs',
    url: env.BASE_URL,
    env: { ...E2E_SERVER_ENV, ...env, PORT: new URL(env.BASE_URL).port },
    // Never reuse a server: it would run on data this run did not seed
    reuseExistingServer: false,
    timeout: 180_000,
    stdout: 'ignore' as const,
    stderr: 'pipe' as const,
  })),
});
