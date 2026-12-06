/**
 * @fileoverview Tests for the orphaned-links check against the quarantine mirror.
 * @description A link to a page held in quarantine resolves like a link to the
 * live page.
 * @remarks A quarantined page's own links resolve in its locale.
 *
 * @module tests/unit/scripts/content/checkOrphanedMdxLinks.test
 * @version 0.1.0
 * @author Typeir
 * @since 2026-12-02
 */

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCheck } from '../../../../.github/scripts/checkOrphanedMdxLinks';

const roots: string[] = [];

/**
 * Writes a content tree into a fresh temporary project root.
 *
 * @param {Record<string, string>} files - Paths from `src/content` to file text
 * @returns {string} Project root
 */
function project(files: Record<string, string>): string {
  const root = mkdtempSync(path.join(tmpdir(), 'orphaned-links-'));
  roots.push(root);
  for (const [rel, text] of Object.entries(files)) {
    const full = path.join(root, 'src', 'content', rel);
    mkdirSync(path.dirname(full), { recursive: true });
    writeFileSync(full, text);
  }
  return root;
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('runCheck with a quarantine mirror', () => {
  it('resolves a link to a page held in quarantine', async () => {
    const rootDir = project({
      'en/rules/main.mdx': '# Rules\n\nSee [Albedo](/monsters/albedo).\n',
      'quarantine/en/monsters/albedo.sheet.mdx': '# Albedo\n',
    });

    const result = await runCheck({ rootDir });

    expect(result.failures).toEqual([]);
  });

  it('resolves links written inside a quarantined page', async () => {
    const rootDir = project({
      'en/rules/main.mdx': '# Rules\n',
      'quarantine/en/monsters/albedo.sheet.mdx': '# Albedo\n\nSee [Rules](/rules).\n',
    });

    const result = await runCheck({ rootDir });

    expect(result.failures).toEqual([]);
  });

  it('still reports a link that reaches neither tree', async () => {
    const rootDir = project({
      'en/rules/main.mdx': '# Rules\n\nSee [Nobody](/monsters/nobody).\n',
      'quarantine/en/monsters/albedo.sheet.mdx': '# Albedo\n',
    });

    const result = await runCheck({ rootDir });

    expect(result.failures.map((failure) => failure.rule)).toEqual(['missing-library-link-target']);
  });
});
