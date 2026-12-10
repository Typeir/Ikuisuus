/**
 * @fileoverview Runs axe on the login page and on every labs page as admin, with no rule disabled.
 *
 * @module tests/e2e/labs/a11y.spec
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from './support/fixtures';
import { ADMIN_STATE } from './support/labsEnv';
import { labRoutes } from './support/labsRoutes';

/**
 * Site sidebar search, left out because its shortcut hint is site chrome with a known contrast failure.
 *
 * @constant SITE_SEARCH
 * @type {string}
 */
const SITE_SEARCH = '.sidebar-search';

/**
 * Axe rules a page is known to fail, each open in the port report until the owner rules.
 *
 * @constant KNOWN
 * @type {Record<string, string[]>}
 */
const KNOWN: Record<string, string[]> = {
  'labs/economy/campaign': ['heading-order'],
  'labs/economy/guide': ['empty-table-header'],
  'labs/economy/items': ['color-contrast'],
  'labs/economy/standard': ['color-contrast'],
  'labs/economy/quality': ['color-contrast', 'scrollable-region-focusable'],
};

/**
 * One axe violation, cut to what a reader needs to find it.
 *
 * @interface ViolationSummary
 * @property {string} id - Axe rule id
 * @property {string} impact - Axe impact level
 * @property {string[]} targets - CSS selectors of the failing nodes, at most five
 */
interface ViolationSummary {
  id: string;
  impact: string;
  targets: string[];
}

/**
 * Runs axe on the current page.
 *
 * @param {Page} page - Loaded page
 * @returns {Promise<ViolationSummary[]>} Every violation
 */
async function violations(page: Page): Promise<ViolationSummary[]> {
  const result = await new AxeBuilder({ page }).exclude(SITE_SEARCH).analyze();
  return result.violations.map((v) => ({
    id: v.id,
    impact: v.impact ?? 'unknown',
    targets: v.nodes.slice(0, 5).map((n) => n.target.join(' ')),
  }));
}

test.describe('labs accessibility', () => {
  test('the login page has no axe violations', async ({ page }) => {
    await page.goto('/en/login');
    await expect(page.getByRole('button', { name: 'Log in' })).toBeVisible();
    expect(await violations(page)).toEqual([]);
  });

  test.describe('as admin', () => {
    test.use({ storageState: ADMIN_STATE });

    for (const path of ['labs', ...labRoutes().map((r) => r.path)]) {
      test(`/en/${path} has no axe violations`, async ({ page }) => {
        test.setTimeout(120_000);
        await page.goto(`/en/${path}`);
        await expect(
          page.getByRole('button', { name: 'Log out' }),
        ).toBeVisible();
        await page.waitForLoadState('networkidle');
        const known = KNOWN[path] ?? [];
        const found = await violations(page);
        expect(found.filter((v) => !known.includes(v.id))).toEqual([]);
        expect(known.filter((id) => !found.some((v) => v.id === id))).toEqual(
          [],
        );
      });
    }
  });
});
