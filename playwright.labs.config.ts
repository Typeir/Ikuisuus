/**
 * @fileoverview Playwright configuration of the labs suite, run against the production server.
 *
 * @module playwright.labs.config
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { defineConfig, devices } from '@playwright/test';
import { LABS_BASE_URL, LABS_PORT } from './tests/e2e/labs/support/labsEnv';

/** Runs the labs specs in headless Chromium against `next start`. */
export default defineConfig({
  testDir: './tests/e2e/labs',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  workers: 4,
  timeout: 60_000,
  expect: { timeout: 10_000, toHaveScreenshot: { maxDiffPixelRatio: 0.01 } },
  reporter: [['list']],
  outputDir: './test-results/labs',
  snapshotPathTemplate: './src/labs/.fixtures/screenshots/{arg}{ext}',
  globalSetup: './tests/e2e/labs/support/globalSetup.ts',
  globalTeardown: './tests/e2e/labs/support/globalTeardown.ts',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: LABS_BASE_URL,
    headless: true,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'labs-chromium', testIgnore: '**/bench.spec.ts' },
    {
      name: 'labs-bench',
      testMatch: '**/bench.spec.ts',
      dependencies: ['labs-chromium'],
    },
  ],
  webServer: {
    command: `npx next start -p ${LABS_PORT}`,
    url: `${LABS_BASE_URL}/en/login`,
    reuseExistingServer: false,
    timeout: 180_000,
    stdout: 'ignore',
    stderr: 'pipe',
    env: { METADATA_BACKEND: 'fs' },
  },
});
