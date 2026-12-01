/**
 * @fileoverview Tests for the awakening tier and heirloom rarity codemod.
 * @description Every edit carries a ruling and matches once, and the pages end on the ruled names and levels.
 *
 * @module tests/unit/scripts/content/codemod-v2-terms.test
 * @version 0.1.0
 * @author Typeir
 * @since 2026-12-01
 */

import { describe, expect, it } from 'vitest';
import { run } from '../../../../scripts/content/codemod-v2-rules.mjs';
import { EDITS } from '../../../../scripts/content/codemod-v2-terms.mjs';

/** Minimal pages holding every `from` once, keyed by path. */
const PAGES: Record<string, string> = {};
for (const edit of EDITS) {
  PAGES[edit.path] = `${PAGES[edit.path] ?? ''}${edit.from}\n\n`;
}

describe('EDITS', () => {
  it('gives every edit a ruling and a count of 1', () => {
    for (const edit of EDITS) {
      expect(edit.ruling.trim().length).toBeGreaterThan(0);
      expect(edit.count).toBe(1);
    }
  });

  it('touches the awakening page and the heirloom index only', () => {
    expect(Object.keys(PAGES)).toHaveLength(2);
  });
});

describe('run', () => {
  const result = run(EDITS, (path: string) => PAGES[path]);
  const text = result.edits.map((edit) => edit.after).join('\n');

  it('applies every ruling', () => {
    expect(result.applied).toHaveLength(EDITS.length);
  });

  it('renames the awakening tiers', () => {
    expect(text).toContain('is **Twice Awakened**. A Twice Awakened creature');
    expect(text).toContain('becomes **Thrice Awakened**. A Thrice Awakened creature');
    expect(text).toContain('no further increases are made beyond Thrice Awakened.');
    expect(text).not.toMatch(/Legendary creature|Mythic creature|beyond Mythic/);
  });

  it.each([
    ['Rare', 7],
    ['Very Rare', 13],
    ['Legendary', 19],
    ['Mythic Artifact', 25],
  ])('recommends %s from level %i', (rarity, level) => {
    expect(text).toContain(`- **${rarity}** _(recommended for adventurers of level ${level} or above)_`);
  });

  it('leaves no old level behind', () => {
    expect(text).not.toMatch(/level (3|15|20) or above/);
  });
});
