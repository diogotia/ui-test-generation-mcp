import { defineConfig, devices } from '@playwright/test';

/** Optional Playwright config for a sample project layout (`tests/sample/`). */
export default defineConfig({
  testDir: './tests/sample',
  fullyParallel: true,
  forbidOnly: false,
  retries: 1,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:3000/',
    trace: 'on-first-retry',
    headless: false,
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
