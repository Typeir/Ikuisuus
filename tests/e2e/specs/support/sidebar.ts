/**
 * @fileoverview Locators and state readers for the navigation sidebar, shared by the sidebar specs.
 *
 * @module tests/e2e/specs/support/sidebar
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-10
 */

import { expect, type Locator, type Page } from '@playwright/test';

/**
 * Time a cold dev-server route may take to compile, in milliseconds.
 *
 * @type {number}
 */
export const COLD_ROUTE_MS = 90_000;

/**
 * Escapes a label for use in a regular expression.
 *
 * @param {string} label - Folder or page name.
 * @returns {string} Escaped label.
 */
function escaped(label: string): string {
  return label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Finds the label of a sidebar folder by its exact name.
 *
 * @param {Page} page - Page.
 * @param {string} label - Folder name.
 * @returns {Locator} Paragraph that holds the name.
 */
export function folderLabel(page: Page, label: string): Locator {
  return page
    .locator('.sidebar-body p', { hasText: new RegExp(`^${escaped(label)}$`) })
    .first();
}

/**
 * Finds the list item of a sidebar folder.
 *
 * @param {Page} page - Page.
 * @param {string} label - Folder name.
 * @returns {Locator} Accordion list item.
 */
export function folderItem(page: Page, label: string): Locator {
  return folderLabel(page, label).locator('xpath=ancestor::li[1]');
}

/**
 * Finds the sidebar link of a page by its exact name.
 *
 * @param {Page} page - Page.
 * @param {string} label - Page name.
 * @returns {Locator} Link.
 */
export function leafLink(page: Page, label: string): Locator {
  return page.locator('.sidebar-body li > a', {
    hasText: new RegExp(`^${escaped(label)}$`),
  });
}

/**
 * Tells whether a sidebar folder is expanded, from the `open` class of its list item.
 *
 * @param {Page} page - Page.
 * @param {string} label - Folder name.
 * @returns {Promise<boolean>} True when expanded.
 */
export async function isFolderOpen(
  page: Page,
  label: string,
): Promise<boolean> {
  const classes = (await folderItem(page, label).getAttribute('class')) ?? '';
  return classes
    .split(/\s+/)
    .some((name) => name === 'open' || name.endsWith('__open'));
}

/**
 * Clicks the arrow of a sidebar folder and waits for the given state.
 *
 * @param {Page} page - Page.
 * @param {string} label - Folder name.
 * @param {boolean} open - State to reach.
 * @returns {Promise<void>} Resolves once the folder is in that state.
 */
export async function setFolderOpen(
  page: Page,
  label: string,
  open: boolean,
): Promise<void> {
  await expect(folderLabel(page, label)).toBeVisible();
  await folderItem(page, label).locator('[class*="arrow"]').first().click();
  await expect.poll(() => isFolderOpen(page, label)).toBe(open);
}
