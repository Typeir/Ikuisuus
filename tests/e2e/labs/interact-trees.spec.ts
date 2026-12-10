/**
 * @fileoverview Proves each interactive control of the trees labs pages changes what it should.
 *
 * @module tests/e2e/labs/interact-trees.spec
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { Page } from '@playwright/test';
import { expect, test } from './support/fixtures';
import { ADMIN_STATE } from './support/labsEnv';

test.use({ storageState: ADMIN_STATE });

/**
 * Path of the vocation page under test.
 *
 * @type {string}
 */
const BARD = '/en/labs/trees/bard';

/**
 * Path of the spell-tier workbench.
 *
 * @type {string}
 */
const SPELLS = '/en/labs/trees/spells';

/**
 * Presses one button of a labelled toggle group.
 *
 * @param {Page} page - Page
 * @param {string} group - Accessible name of the toolbar
 * @param {string} choice - Button label
 * @returns {Promise<void>}
 */
async function press(page: Page, group: string, choice: string): Promise<void> {
  const button = page
    .getByRole('toolbar', { name: group })
    .getByRole('button', { name: choice, exact: true });
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
}

/**
 * Reads the number of the spell filter's "N shown" label.
 *
 * @param {Page} page - Page showing the spell workbench
 * @returns {Promise<number>} Rows shown
 */
async function spellsShown(page: Page): Promise<number> {
  const text = await page
    .getByText(/^\d+ shown/)
    .first()
    .innerText();
  return Number(text.split(' ')[0]);
}

test.describe('trees controls', () => {
  test('the frame rail navigates in the request locale and marks the current page', async ({
    page,
  }) => {
    await page.goto('/en/labs/trees');
    const rail = page.getByRole('navigation', { name: 'Vocations' });
    await expect(rail.getByRole('link', { name: /^Bard/ })).toHaveAttribute(
      'href',
      '/en/labs/trees/bard',
    );
    await rail.getByRole('link', { name: /^Bard/ }).click();
    await expect(page).toHaveURL(/\/en\/labs\/trees\/bard$/);
    await expect(
      page
        .getByRole('navigation', { name: 'Vocations' })
        .getByRole('link', { name: /^Bard/ }),
    ).toHaveAttribute('aria-current', 'page');
  });

  test('one-tree mode shows the specialisation picker', async ({ page }) => {
    await page.goto(BARD);
    await expect(page.getByText('[labs copy]')).toBeVisible();
    await press(page, 'Trees a talent may be taken from', '[labs copy]');
    await expect(
      page.getByRole('combobox', { name: 'Specialisation' }),
    ).toBeVisible();
    await expect(page.getByText('[labs copy]')).toHaveCount(0);
  });

  test('taking a talent fills a slot, and undo and reset empty it', async ({
    page,
  }) => {
    await page.goto(BARD);
    const open = page.locator('[data-id][class*="open"]').first();
    const name = await open.locator('[class*="nm"]').innerText();
    await open.click();
    const slots = page.getByTitle('[labs copy]');
    await expect(slots.filter({ hasText: name })).toHaveCount(1);
    await slots.filter({ hasText: name }).click();
    await expect(slots).toHaveCount(0);

    await page.locator('[data-id][class*="open"]').first().click();
    await expect(slots).toHaveCount(1);
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(slots).toHaveCount(0);
  });

  test('hovering a talent shows its tooltip', async ({ page }) => {
    await page.goto(BARD);
    const node = page.locator('[data-id]').first();
    const name = await node.locator('[class*="nm"]').innerText();
    await node.hover();
    await expect(
      page.getByRole('tooltip').filter({ hasText: name }),
    ).toBeVisible();
  });

  test('points pricing shows the budget and the price list, and a cost change is tracked', async ({
    page,
  }) => {
    await page.goto(BARD);
    await press(page, 'Pricing rule of talents', 'points');
    await expect(page.getByRole('toolbar', { name: 'Budget' })).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Price list' }),
    ).toBeVisible();
    const copyButton = page.getByRole('button', { name: '[labs copy]' });
    await expect(copyButton).toBeDisabled();

    const cost = page.getByRole('combobox', { name: /^Cost of / }).first();
    const before = await cost.innerText();
    await cost.click();
    await page
      .getByRole('option')
      .filter({ hasNotText: before })
      .first()
      .click();
    await expect(page.getByText('Yours').first()).toBeVisible();
    await expect(copyButton).toBeEnabled();
    expect(
      await page.evaluate(() => localStorage.getItem('trees-costs')),
    ).not.toBeNull();

    await copyButton.click();
    await expect(page.locator('textarea')).toBeVisible();
    await page.getByRole('button', { name: "[labs copy]" }).click();
    await expect(page.getByText('Yours')).toHaveCount(0);
  });

  test('the budget switch on Findings recomputes the points table', async ({
    page,
  }) => {
    await page.goto('/en/labs/trees/findings');
    const table = page
      .locator('main table')
      .filter({ hasText: '[labs copy]' });
    const median = await table.locator('tbody').innerText();
    await press(page, 'Budget', '[labs copy]');
    await expect(table.locator('tbody')).not.toHaveText(median);
  });

  test('the show filter and the search narrow the spell table', async ({
    page,
  }) => {
    await page.goto(SPELLS);
    const total = await spellsShown(page);
    await press(page, 'Show', 'moved');
    await expect.poll(() => spellsShown(page)).toBeLessThan(total);
    await press(page, 'Show', 'all');
    await expect.poll(() => spellsShown(page)).toBe(total);

    const first = (
      await page.locator('main table tbody tr td').first().innerText()
    ).split('\n')[0];
    await page.getByRole('searchbox', { name: '[labs copy]' }).fill(first);
    await expect.poll(() => spellsShown(page)).toBeLessThan(total);
    await expect(page.locator('main table tbody')).toContainText(first);
  });

  test('the sort select reorders the spell table', async ({ page }) => {
    await page.goto(SPELLS);
    const firstRow = async (): Promise<string> =>
      page.locator('main table tbody tr').first().innerText();
    const byLevel = await firstRow();
    await page.getByRole('combobox', { name: 'Sort' }).click();
    await page.getByRole('option', { name: '[labs copy]' }).click();
    await expect.poll(firstRow).not.toBe(byLevel);
  });

  test('placement, side effects and accuracy change the summary', async ({
    page,
  }) => {
    await page.goto(SPELLS);
    await expect(
      page.getByText('[labs copy]'),
    ).toBeVisible();
    await press(page, 'Placement', '[labs copy]');
    await expect(page.getByText('[labs copy]')).toHaveCount(
      0,
    );

    const summary = page.locator('dl').first();
    const withSide = await summary.innerText();
    await press(page, 'Side effects', 'damage only');
    await expect(summary).not.toHaveText(withSide);

    const fit = page
      .locator('dt', { hasText: 'Damage fit' })
      .locator('xpath=following-sibling::dd[1]');
    const fitBefore = await fit.innerText();
    await page.getByLabel('Accuracy').fill('95');
    await expect(fit).not.toHaveText(fitBefore);
  });

  test('a migration tag filters the table and clear removes it', async ({
    page,
  }) => {
    await page.goto(SPELLS);
    const total = await spellsShown(page);
    const tag = page
      .locator('button[aria-pressed]')
      .filter({ hasText: /\d+$/ })
      .first();
    await tag.click();
    await expect(tag).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => spellsShown(page)).toBeLessThan(total);
    await page.getByRole('button', { name: 'clear', exact: true }).click();
    await expect.poll(() => spellsShown(page)).toBe(total);
  });
});
