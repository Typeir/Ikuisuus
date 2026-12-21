/**
 * @fileoverview Tests that the sidebar expansion state is stored and survives a page reload.
 *
 * @module tests/e2e/specs/sidebar-persistent-state.spec
 * @version 2.0.0
 * @author Typeir
 * @since 2026-01-17
 */

import { expect, test, type Page } from '@playwright/test';
import {
  COLD_ROUTE_MS,
  folderLabel,
  isFolderOpen,
  setFolderOpen,
} from './support/sidebar';

/**
 * Key of the stored interface state.
 *
 * @type {string}
 */
const STORAGE_KEY = 'ikuisuus-ui-state';

/**
 * Reads the stored expanded paths from the cookie, then session storage, then local storage.
 *
 * @param {Page} page - Page.
 * @returns {Promise<string[]>} Expanded paths; empty when none is stored.
 */
async function expandedPaths(page: Page): Promise<string[]> {
  return page.evaluate((key) => {
    const cookie = document.cookie
      .split('; ')
      .find((entry) => entry.startsWith(`${encodeURIComponent(key)}=`));
    const raw = cookie
      ? decodeURIComponent(cookie.slice(cookie.indexOf('=') + 1))
      : (sessionStorage.getItem(key) ?? localStorage.getItem(key));
    const paths = raw ? JSON.parse(raw)?.sidebarMenu?.expandedPaths : null;
    return Array.isArray(paths) ? paths.map(String) : [];
  }, STORAGE_KEY);
}

test.describe('Sidebar Persistent State', () => {
  test.setTimeout(COLD_ROUTE_MS);

  test.beforeEach(async ({ page, context }) => {
    await context.clearCookies();
    await page.goto('/en');
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
    await expect(folderLabel(page, 'Character Creation')).toBeVisible();
  });

  test('should persist sidebar expansion state across page reload', async ({
    page,
  }) => {
    await setFolderOpen(page, 'Character Creation', true);
    await setFolderOpen(page, 'Vocations', true);

    await expect
      .poll(async () =>
        (await expandedPaths(page)).some((path) => path.includes('vocations')),
      )
      .toBe(true);
    expect(
      (await expandedPaths(page)).some((path) =>
        path.includes('character-creation'),
      ),
    ).toBe(true);

    await page.reload();

    await expect
      .poll(() => isFolderOpen(page, 'Character Creation'))
      .toBe(true);
    await expect.poll(() => isFolderOpen(page, 'Vocations')).toBe(true);
    expect(
      (await expandedPaths(page)).some((path) => path.includes('vocations')),
    ).toBe(true);
  });

  test('should restore an expanded folder after a reload', async ({ page }) => {
    await setFolderOpen(page, 'Items', true);

    await page.reload();

    await expect.poll(() => isFolderOpen(page, 'Items')).toBe(true);
  });

  test('should handle collapse and persist collapsed state', async ({
    page,
  }) => {
    await setFolderOpen(page, 'Character Creation', true);
    await setFolderOpen(page, 'Character Creation', false);

    await page.reload();

    await expect(folderLabel(page, 'Character Creation')).toBeVisible();
    expect(await isFolderOpen(page, 'Character Creation')).toBe(false);
  });
});
