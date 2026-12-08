import { defineConfig, devices } from '@playwright/test';
import { e2eEnv } from './scripts/e2e-env';
import { loadEnvFiles } from './scripts/env-files';

loadEnvFiles();

// A database and port of its own, recreated on every run: tests may write freely
const env = e2eEnv(process.env);

export default defineConfig({
  testDir: 'e2e',
  // One worker: the tests share the seeded database
  workers: 1,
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
    { name: 'chromium', use: { ...devices['Desktop Chrome'] }, grepInvert: /iPhone/ },
    // Safari on an iPhone, for the tests whose title names it
    { name: 'iphone', use: { ...devices['iPhone 13'] }, grep: /iPhone/ },
  ],
  webServer: {
    // The built app, as readers get it: pages load and hydrate faster than on the dev server
    command: 'vpx scripts/e2e-database.ts && vp build && node .output/server/index.mjs',
    url: env.BASE_URL,
    // Views are counted only for requests carrying this header (reading.spec.ts sends it)
    env: { ...env, PORT: new URL(env.BASE_URL).port, CLIENT_IP_HEADER: 'x-real-ip' },
    // Never reuse a server: it would run on data this run did not seed
    reuseExistingServer: false,
    timeout: 180_000,
    stdout: 'ignore',
    stderr: 'pipe',
  },
});
