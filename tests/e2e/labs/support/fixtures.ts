/**
 * @fileoverview Playwright test object of the labs suite, with a fresh client address per test.
 *
 * @module tests/e2e/labs/support/fixtures
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { test as base } from '@playwright/test';
import { ADDRESS_HEADER, randomAddress } from './labsEnv';

/**
 * Fixtures the labs suite adds.
 *
 * @interface LabsFixtures
 * @property {string} address - Client address every request of the test claims
 */
export interface LabsFixtures {
  address: string;
}

/**
 * Test object whose browser context sends its own client address, so the per-address throttle never spans tests.
 *
 * @constant test
 * @type {typeof base}
 */
export const test = base.extend<LabsFixtures>({
  address: async ({}, use) => {
    await use(randomAddress());
  },
  extraHTTPHeaders: async ({ address }, use) => {
    await use({ [ADDRESS_HEADER]: address });
  },
});

export { expect } from '@playwright/test';
