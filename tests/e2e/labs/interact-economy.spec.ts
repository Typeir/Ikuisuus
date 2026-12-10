/**
 * @fileoverview Proves each interactive control of the economy labs pages changes what it should.
 *
 * @module tests/e2e/labs/interact-economy.spec
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { Page } from '@playwright/test';
import { expect, test } from './support/fixtures';
import { ADMIN_STATE } from './support/labsEnv';

test.use({ storageState: ADMIN_STATE });

/**
 * Path of the item table page.
 *
 * @type {string}
 */
const ITEMS = '/en/labs/economy/items';

/**
 * Rows of the item table that the filters leave visible.
 *
 * @param {Page} page - Page showing the item table
 * @returns {ReturnType<Page['locator']>} Visible body rows
 */
function visibleRows(page: Page): ReturnType<Page['locator']> {
  return page.locator('#items tbody tr:not([hidden])');
}

/**
 * Reads the row count the filter bar shows.
 *
 * @param {Page} page - Page showing the item table
 * @returns {Promise<number>} The number in the count label
 */
async function shownCount(page: Page): Promise<number> {
  const text = await page
    .getByRole('search')
    .locator('span')
    .last()
    .innerText();
  return Number(text.replace(/[^0-9]/g, ''));
}

test.describe('economy controls', () => {
  test('the unit switch re-renders prices, persists and carries to other pages', async ({
    page,
  }) => {
    await page.goto(ITEMS);
    const units = page.getByRole('toolbar', { name: 'Measure prices in' });
    const coins = units.getByRole('button', { name: 'Coins' });
    const days = units.getByRole('button', { name: "Labourer's days" });
    await expect(coins).toHaveAttribute('aria-pressed', 'true');
    const price = page
      .locator('#items tbody tr')
      .first()
      .locator('[data-gp]')
      .last();
    const inCoins = await price.innerText();

    await days.click();
    await expect(days).toHaveAttribute('aria-pressed', 'true');
    await expect(price).not.toHaveText(inCoins);
    const inDays = await price.innerText();
    expect(await page.evaluate(() => localStorage.getItem('atlas-unit'))).toBe(
      'days',
    );

    await page.reload();
    await expect(
      page
        .getByRole('toolbar', { name: 'Measure prices in' })
        .getByRole('button', { name: "Labourer's days" }),
    ).toHaveAttribute('aria-pressed', 'true');
    await expect(price).toHaveText(inDays);

    await page.goto('/en/labs/economy/standard');
    await expect(
      page
        .getByRole('toolbar', { name: 'Measure prices in' })
        .getByRole('button', { name: "Labourer's days" }),
    ).toHaveAttribute('aria-pressed', 'true');
  });

  test('the item search hides rows that do not match and the count follows', async ({
    page,
  }) => {
    await page.goto(ITEMS);
    const total = await shownCount(page);
    expect(total).toBeGreaterThan(100);

    await page.getByRole('searchbox', { name: 'Search items' }).fill('cheese');
    await expect(page.locator('#cheese-hunk-1-4-burden')).toBeVisible();
    await expect(page.locator('#ale-mug-1-2-volume')).toBeHidden();
    const filtered = await visibleRows(page).count();
    expect(filtered).toBeLessThan(total);
    expect(await shownCount(page)).toBe(filtered);

    await page.getByRole('searchbox', { name: 'Search items' }).fill('');
    await expect.poll(() => shownCount(page)).toBe(total);
  });

  test('the kind filter keeps only rows of that kind', async ({ page }) => {
    await page.goto(ITEMS);
    await page.getByRole('combobox', { name: 'Kind of good' }).click();
    await page.getByRole('option', { name: 'Weapons', exact: true }).click();
    const rows = visibleRows(page);
    await expect.poll(() => rows.count()).toBeGreaterThan(0);
    const kinds = await rows.evaluateAll((trs) =>
      trs.map((tr) => tr.getAttribute('data-row')),
    );
    expect(new Set(kinds)).toEqual(new Set(['Weapons']));
    expect(await shownCount(page)).toBe(kinds.length);
  });

  test('a row named in the hash is marked as the target', async ({ page }) => {
    await page.goto(`${ITEMS}#bread-loaf-1-4-burden`);
    await expect(page.locator('#bread-loaf-1-4-burden')).toHaveClass(
      /\btarget\b/,
    );
    await expect(page.locator('#bread-loaf-1-4-burden')).toBeInViewport();
  });

  test('colour-by switches the counter charts and their legend', async ({
    page,
  }) => {
    await page.goto('/en/labs/economy');
    const colour = page.getByRole('toolbar', {
      name: 'Colour the counters by',
    });
    await colour.getByRole('button', { name: 'sector' }).click();
    const modes = await page
      .locator('svg[data-colour]')
      .evaluateAll((svgs) => svgs.map((s) => s.getAttribute('data-colour')));
    expect(modes.length).toBeGreaterThan(0);
    expect(new Set(modes)).toEqual(new Set(['sector']));
    await expect(page.locator('[data-for="sector"]').first()).toBeVisible();
    await expect(page.locator('[data-for="status"]').first()).toBeHidden();
  });

  test('hovering a chart mark shows its tooltip text', async ({ page }) => {
    await page.goto('/en/labs/economy');
    const mark = page.locator('main [data-arkhe-tip]').first();
    const head = ((await mark.getAttribute('aria-description')) ?? '').split(
      '\n',
    )[0];
    expect(head).not.toBe('');
    await mark.hover();
    const tip = page.locator('[role="tooltip"]').filter({ hasText: head });
    await expect(tip).toBeVisible();
  });

  test('labs links carry the request locale', async ({ page }) => {
    await page.goto('/fi/labs/economy/items');
    await expect(page).toHaveURL(/\/en\/labs\/economy\/items$/);
    const trade = page
      .locator('#items tbody a[href*="/labs/economy/trades/"]')
      .first();
    await expect(trade).toHaveAttribute(
      'href',
      /^\/en\/labs\/economy\/trades\//,
    );
    await trade.click();
    await expect(page).toHaveURL(/\/en\/labs\/economy\/trades\/[a-z-]+$/);

    await page.goto('/en/labs/economy');
    const hrefs = await page
      .locator('main article a[href*="/labs"]')
      .evaluateAll((as) => as.map((a) => a.getAttribute('href') ?? ''));
    expect(hrefs.length).toBeGreaterThan(0);
    expect(hrefs.filter((h) => !/^\/en\/labs(\/|$|#)/.test(h))).toEqual([]);
    await page.locator('main article a[href*="/labs/"]').first().click();
    await expect(page).toHaveURL(/\/en\/labs\//);
  });
});
