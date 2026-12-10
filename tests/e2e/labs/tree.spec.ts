/**
 * @fileoverview Proves the labs sidebar lists both labs, opens the folders of the current page and navigates.
 *
 * @module tests/e2e/labs/tree.spec
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-10
 */

import { expect, test } from './support/fixtures';
import { ADMIN_STATE } from './support/labsEnv';

test.use({ storageState: ADMIN_STATE });

test.describe('labs sidebar tree', () => {
  test('lists both labs and links into the labs section', async ({ page }) => {
    await page.goto('/en/labs');
    const tree = page.getByRole('complementary', { name: 'Labs' });

    await expect(tree.locator('p', { hasText: /^Economy$/ })).toBeVisible();
    await expect(tree.locator('p', { hasText: /^Trees$/ })).toBeVisible();
    await expect(tree.locator('a[href="/en/labs/economy"]')).toHaveCount(1);
    await expect(tree.locator('a[href*="/library/"]')).toHaveCount(0);
  });

  test('opens the folders of the current page and navigates from a leaf', async ({
    page,
  }) => {
    await page.goto('/en/labs/economy/trades/smithing');
    const tree = page.getByRole('complementary', { name: 'Labs' });

    const smithing = tree.locator('a[href="/en/labs/economy/trades/smithing"]');
    await expect(smithing).toBeVisible();

    await tree.locator('a[href="/en/labs/economy/trades/alchemy"]').click();

    await expect(page).toHaveURL(/\/en\/labs\/economy\/trades\/alchemy$/);
    await expect(
      tree.locator('a[href="/en/labs/economy/trades/alchemy"]'),
    ).toBeVisible();
  });

  test('lists no spell level route', async ({ page }) => {
    await page.goto('/en/labs/trees/spells');
    const tree = page.getByRole('complementary', { name: 'Labs' });

    await expect(tree.locator('a[href="/en/labs/trees/spells"]')).toBeVisible();
    await expect(tree.locator('a[href*="level-"]')).toHaveCount(0);
    const response = await page.goto('/en/labs/trees/spells/level-3');
    expect(response?.status()).toBe(404);
  });
});
