/**
 * @fileoverview Screenshot baselines of the login page and sample labs pages in the dark and light themes.
 *
 * @module tests/e2e/labs/visual.spec
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { BrowserContext, Page } from '@playwright/test';
import { expect, test } from './support/fixtures';
import { ADMIN_STATE, LABS_BASE_URL } from './support/labsEnv';

/**
 * Values of the `data-theme` attribute.
 *
 * @type {readonly string[]}
 */
const THEMES = ['dark', 'light'] as const;

/**
 * A page to capture.
 *
 * @interface Shot
 * @property {string} name - Baseline file stem
 * @property {string} url - Path with the locale
 * @property {boolean} fullPage - Capture the whole page, else the viewport
 */
interface Shot {
  name: string;
  url: string;
  fullPage: boolean;
}

/**
 * Labs pages captured as admin.
 *
 * @type {readonly Shot[]}
 */
const LAB_SHOTS: readonly Shot[] = [
  { name: 'labs-index', url: '/en/labs', fullPage: true },
  { name: 'economy-index', url: '/en/labs/economy', fullPage: true },
  { name: 'economy-items', url: '/en/labs/economy/items', fullPage: false },
  {
    name: 'trade-smithing',
    url: '/en/labs/economy/trades/smithing',
    fullPage: true,
  },
  { name: 'trees-index', url: '/en/labs/trees', fullPage: true },
  { name: 'vocation-bard', url: '/en/labs/trees/bard', fullPage: true },
  {
    name: 'spells-level-3',
    url: '/en/labs/trees/spells/level-3',
    fullPage: true,
  },
];

/**
 * Stores a theme in the UI-state cookie the boot script reads first.
 *
 * @param {BrowserContext} context - Browser context
 * @param {string} theme - `dark` or `light`
 * @returns {Promise<void>}
 */
async function useTheme(context: BrowserContext, theme: string): Promise<void> {
  await context.addCookies([
    {
      name: 'ikuisuus-ui-state',
      value: encodeURIComponent(JSON.stringify({ theme })),
      url: LABS_BASE_URL,
    },
  ]);
}

/**
 * Loads a page and waits until its theme, fonts and network are settled.
 *
 * @param {Page} page - Page
 * @param {string} url - Path to load
 * @param {string} theme - Expected `data-theme`
 * @returns {Promise<void>}
 */
async function settle(page: Page, url: string, theme: string): Promise<void> {
  await page.goto(url);
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await page.mouse.move(0, 0);
}

test.describe('labs visual baselines', () => {
  for (const theme of THEMES) {
    test(`login (${theme})`, async ({ page, context }) => {
      await useTheme(context, theme);
      await settle(page, '/en/login', theme);
      await expect(page).toHaveScreenshot(`login-${theme}.png`, {
        fullPage: true,
        animations: 'disabled',
      });
    });
  }

  test.describe('as admin', () => {
    test.use({ storageState: ADMIN_STATE });

    for (const theme of THEMES) {
      for (const shot of LAB_SHOTS) {
        test(`${shot.name} (${theme})`, async ({ page, context }) => {
          test.setTimeout(120_000);
          await useTheme(context, theme);
          await settle(page, shot.url, theme);
          await expect(page).toHaveScreenshot(`${shot.name}-${theme}.png`, {
            fullPage: shot.fullPage,
            animations: 'disabled',
            timeout: 30_000,
          });
        });
      }
    }
  });
});
