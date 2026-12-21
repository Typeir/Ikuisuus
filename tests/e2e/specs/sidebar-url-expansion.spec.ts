/**
 * @fileoverview Tests sidebar expansion driven by the URL pathname.
 *
 * @module tests/e2e/specs/sidebar-url-expansion.spec
 * @version 2.0.0
 * @author Typeir
 * @since 2026-01-17
 */

import { expect, test } from '@playwright/test';
import {
  COLD_ROUTE_MS,
  folderLabel,
  isFolderOpen,
  leafLink,
} from './support/sidebar';

test.describe('Sidebar URL-Based Expansion', () => {
  test.setTimeout(COLD_ROUTE_MS);

  test('expands every ancestor folder of a bloodline page', async ({
    page,
  }) => {
    await page.goto('/en/library/character-creation/bloodlines/bilupine');

    await expect(folderLabel(page, 'Character Creation')).toBeVisible();
    await expect(folderLabel(page, 'Bloodlines')).toBeVisible();
    await expect(leafLink(page, 'Bilupine')).toBeVisible();
    await expect
      .poll(() => isFolderOpen(page, 'Character Creation'))
      .toBe(true);
    await expect.poll(() => isFolderOpen(page, 'Bloodlines')).toBe(true);
  });

  test('expands a folder that has no index page', async ({ page }) => {
    await page.goto('/en/library/items/trinkets/bolas');

    await expect.poll(() => isFolderOpen(page, 'Items')).toBe(true);
    await expect.poll(() => isFolderOpen(page, 'Trinkets')).toBe(true);
    await expect(leafLink(page, 'Bolas')).toBeVisible();
  });

  test('expands the folder whose index page is open', async ({ page }) => {
    await page.goto('/en/library/items/trinkets');

    await expect.poll(() => isFolderOpen(page, 'Items')).toBe(true);
    await expect.poll(() => isFolderOpen(page, 'Trinkets')).toBe(true);
    expect(await isFolderOpen(page, 'Character Creation')).toBe(false);
  });

  test('keeps the folders expanded between sibling pages', async ({ page }) => {
    await page.goto('/en/library/character-creation/bloodlines/bilupine');
    await expect.poll(() => isFolderOpen(page, 'Bloodlines')).toBe(true);

    await page.goto('/en/library/character-creation/bloodlines/empyrean');

    await expect
      .poll(() => isFolderOpen(page, 'Character Creation'))
      .toBe(true);
    await expect.poll(() => isFolderOpen(page, 'Bloodlines')).toBe(true);
    await expect(leafLink(page, 'Empyrean')).toBeVisible();
  });

  test('expands from the URL with no stored state', async ({
    page,
    context,
  }) => {
    await context.clearCookies();

    await page.goto('/en/library/character-creation/bloodlines/bilupine');

    await expect.poll(() => isFolderOpen(page, 'Bloodlines')).toBe(true);
    await expect(leafLink(page, 'Bilupine')).toBeVisible();
  });
});
