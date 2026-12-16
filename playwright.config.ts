import { defineConfig, devices } from '@playwright/test';

import { E2E_SERVER_ENV, E2E_WORKERS, type E2eEnv, e2eEnv } from './scripts/e2e-env';
import { loadEnvFiles } from './scripts/env-files';

loadEnvFiles();

const workers = Array.from({ length: E2E_WORKERS }, (_, worker) => e2eEnv(process.env, worker));

export default defineConfig<object, { e2eWorkers: E2eEnv[] }>({
  testDir: 'e2e',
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
      grepInvert: /iPhone/u,
      dependencies: ['new-notices'],
    },
    {
      name: 'iphone',
      use: { ...devices['iPhone 13'] },
      testIgnore: 'new-notices.spec.ts',
      grep: /iPhone/u,
      dependencies: ['new-notices'],
    },
  ],
  webServer: workers.map((env, worker) => ({
    command:
      worker === 0
        ? 'vpx scripts/e2e-database.ts && vp build && node .output/server/index.mjs'
        : 'node .output/server/index.mjs',
    url: env.BASE_URL,
    env: { ...E2E_SERVER_ENV, ...env, PORT: new URL(env.BASE_URL).port },
    // WARNING: a reused server runs on data this run did not seed
    reuseExistingServer: false,
    timeout: 180_000,
    stdout: 'ignore' as const,
    stderr: 'pipe' as const,
  })),
});
