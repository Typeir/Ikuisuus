/**
 * @fileoverview Tests the resistance values codemod.
 * @description Checks the resistance curve and the three exact edits.
 * @module tests/unit/scripts/content/codemod-v2-resistance.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-02
 */

import { describe, expect, it } from 'vitest';
import { EDITS, resistanceAt } from '../../../../scripts/content/codemod-v2-resistance.mjs';
import { run } from '../../../../scripts/content/codemod-v2-rules.mjs';

describe('resistanceAt', () => {
  it.each([
    [1, 1],
    [9, 1],
    [10, 2],
    [19, 2],
    [20, 3],
    [28, 3],
    [30, 4],
  ])('level %i gives %i', (level, expected) => {
    expect(resistanceAt(level)).toBe(expected);
  });
});

describe('EDITS', () => {
  it('names a ruling and matches once each', () => {
    for (const edit of EDITS) {
      expect(edit.ruling.length).toBeGreaterThan(0);
      expect(edit.count).toBe(1);
    }
  });

  it('writes the three values', () => {
    const page = EDITS.map((edit) => edit.from).join('\n');
    const { edits } = run(EDITS, () => page);
    expect(edits).toHaveLength(1);
    expect(edits[0].after).toContain('damage reduction 1 against that type, plus 1 for every 10 levels');
    expect(edits[0].after).toContain('**Vulnerability** is damage reduction −3.');
    expect(edits[0].after).toContain('**Immunity** is damage reduction 6.');
  });

  it('throws on a page already rewritten', () => {
    const { edits } = run(EDITS, () => EDITS.map((edit) => edit.from).join('\n'));
    expect(() => run(EDITS, () => edits[0].after)).toThrow();
  });
});
