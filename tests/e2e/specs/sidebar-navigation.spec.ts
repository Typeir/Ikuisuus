/**
 * @fileoverview E2E tests for sidebar layout and locale switching.
 *
 * @module tests/e2e/specs/sidebar-navigation.spec
 * @version 2.0.0
 * @author Typeir
 * @since 2026-01-17
 */

import { expect, test } from '@playwright/test';
import { COLD_ROUTE_MS } from './support/sidebar';

test.describe('Sidebar Navigation', () => {
  test.setTimeout(COLD_ROUTE_MS);

  test.beforeEach(async ({ page }) => {
    await page.goto('/en');
  });

  test('should display 3-region layout with pinned header and footer', async ({
    page,
  }) => {
    await expect(page.locator('.sidebar-header')).toBeVisible();
    await expect(page.locator('.sidebar-body').first()).toBeVisible();
    await expect(page.locator('.sidebar-footer')).toBeVisible();
  });

  test('should toggle theme when theme button is clicked', async ({ page }) => {
    const themeButton = page.locator(
      'button[aria-label="Toggle theme"]:visible',
    );
    await expect(themeButton).toHaveCount(1);

    const html = page.locator('html');
    const initialTheme = await html.getAttribute('data-theme');

    await themeButton.click();

    await expect(html).not.toHaveAttribute('data-theme', initialTheme ?? '');
  });

  test('should open tools menu and navigate to encounter planner', async ({
    page,
  }) => {
    await page.locator('.sidebar-footer button').click();

    const encounterLink = page.locator('text=Encounter Creator').first();
    await expect(encounterLink).toBeVisible();
    await encounterLink.click();

    await expect(page).toHaveURL(/\/utils\/encounter-planner/, {
      timeout: COLD_ROUTE_MS / 2,
    });
  });
});

test.describe('Sidebar Locale Switching', () => {
  test.setTimeout(COLD_ROUTE_MS);

  test('should show the sidebar regions in another locale', async ({
    page,
  }) => {
    await page.goto('/es');

    await expect(page.locator('.sidebar-header')).toBeVisible();
    await expect(page.locator('.sidebar-footer')).toBeVisible();
  });
});
