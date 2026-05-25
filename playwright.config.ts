import { defineConfig, devices } from '@playwright/test';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load environment-specific config. ENV=staging|prod|dev (default: staging)
const env = process.env.ENV || 'staging';
dotenv.config({ path: path.resolve(__dirname, `src/config/.env.${env}`) });
dotenv.config(); // fallback to .env

const isCI = !!process.env.CI;

/**
 * Playwright config.
 *
 * Design notes:
 * - One config drives UI, API, and integration suites via projects.
 * - Cross-browser runs are scoped with the @cross-browser tag to keep
 *   the default run fast. Full matrix kicks in via CI matrix sharding.
 * - Retries are CI-only by design: locally a flaky test should fail loudly
 *   so the author sees it. In CI we tolerate one retry to absorb infra noise,
 *   and we surface flakiness in the HTML report (status="flaky").
 * - Traces/screenshots/videos are captured on failure only. On retry too,
 *   so a flake produces an artifact we can actually debug.
 */
export default defineConfig({
  testDir: './src/tests',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  workers: isCI ? 4 : undefined,
  timeout: 60_000,
  expect: { timeout: 10_000 },

  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['json', { outputFile: 'test-results/results.json' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
  ],

  use: {
    baseURL: process.env.BASE_URL || 'https://ecommerce-playground.lambdatest.io',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    // Default to headless; override via --headed or PWDEBUG=1
  },

  projects: [
    // API suite: no browser context needed, faster
    {
      name: 'api',
      testDir: './src/tests/api',
      use: {
        baseURL: process.env.API_BASE_URL || 'https://jsonplaceholder.typicode.com',
      },
    },

    // UI projects — chromium is the default; firefox/webkit run via tag
    {
      name: 'chromium',
      testDir: './src/tests/ui',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      testDir: './src/tests/ui',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      testDir: './src/tests/ui',
      use: { ...devices['Desktop Safari'] },
    },

    // Integration suite — UI + API together, runs on chromium
    {
      name: 'integration',
      testDir: './src/tests/integration',
      use: { ...devices['Desktop Chrome'] },
    },

    // Mobile viewport smoke (one device is enough for a take-home)
    {
      name: 'mobile-chrome',
      testDir: './src/tests/ui',
      grep: /@mobile/,
      use: { ...devices['Pixel 7'] },
    },
  ],

  outputDir: 'test-results/',
});
