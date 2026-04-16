import { defineConfig, devices } from '@playwright/test';

const runtimeBaseUrl = process.env.BASE_URL || 'http://localhost:3000';
const htmlReportDir = process.env.PLAYWRIGHT_HTML_REPORT || 'artifacts/playwright-report';
const jsonReportFile = process.env.PLAYWRIGHT_JSON_REPORT || 'artifacts/test-results/results.json';
const junitReportFile = process.env.PLAYWRIGHT_JUNIT_REPORT || 'artifacts/test-results/junit.xml';
const configuredWorkers = Number(process.env.PLAYWRIGHT_WORKERS || '');
const effectiveWorkers = Number.isFinite(configuredWorkers) && configuredWorkers > 0
  ? configuredWorkers
  : (process.env.CI ? 1 : 4);

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './tests',
  metadata: {
    runtimeBaseUrl,
    executedAt: new Date().toISOString(),
  },
  /* Run tests in files in parallel */
  fullyParallel: false,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Allow Jenkins to override worker count explicitly. */
  workers: effectiveWorkers,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: [
    ['html', { outputFolder: htmlReportDir, title: `Playwright Report | BASE_URL=${runtimeBaseUrl}` }],
    ['json', { outputFile: jsonReportFile }],
    ['junit', { outputFile: junitReportFile }],
    ['list']
  ],
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('/')`. */
    baseURL: runtimeBaseUrl,
    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure'
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] }
    },

    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] }
    },

    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] }
    },

    /* Test against mobile viewports. */
    {
      name: 'Mobile Chrome',
      use: { ...devices['Pixel 5'] }
    },
    {
      name: 'Mobile Safari',
      use: { ...devices['iPhone 12'] }
    }
  ],

  /* Run your local dev server before starting the tests */
  webServer: process.env.PW_SKIP_WEB_SERVER
    ? undefined
    : {
        command: 'npm run dev',
        url: 'http://localhost:3000',
        reuseExistingServer: !process.env.CI,
        timeout: 120 * 1000
      },

  globalTimeout: 30 * 60 * 1000
});
