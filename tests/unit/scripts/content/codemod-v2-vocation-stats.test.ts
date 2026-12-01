/**
 * @fileoverview Tests the vocation stat proficiency codemod.
 * @description Checks the picks, the prop rewrite and the rule line.
 * @module tests/unit/scripts/content/codemod-v2-vocation-stats.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-01
 */

import { describe, expect, it } from 'vitest';
import {
  ABILITIES,
  ANCHOR,
  PICKS,
  RULE,
  rewriteSaves,
  run,
  vocationPath,
} from '../../../../scripts/content/codemod-v2-vocation-stats.mjs';

const STATS = ['Strength', 'Dexterity', 'Constitution', 'Wisdom', 'Charisma'];

describe('PICKS', () => {
  it('gives sixteen vocations three distinct abilities each', () => {
    expect(Object.keys(PICKS)).toHaveLength(16);
    for (const picks of Object.values(PICKS)) {
      expect(new Set(picks).size).toBe(3);
      expect(picks.every((pick) => STATS.includes(pick))).toBe(true);
    }
  });

  it('keeps Constitution to a minority of vocations', () => {
    const withCon = Object.values(PICKS).filter((picks) => picks.includes('Constitution'));
    expect(withCon.length).toBeLessThan(8);
  });
});

describe('rewriteSaves', () => {
  it('lists the three abilities', () => {
    const page = '<Vocation\n  saves="Strength and Constitution"\n  skills="x">';
    expect(rewriteSaves(page, ['Strength', 'Dexterity', 'Wisdom'])).toBe(
      '<Vocation\n  saves="Strength, Dexterity and Wisdom"\n  skills="x">',
    );
  });

  it('keeps a bold wrapper', () => {
    const page = '  saves="**Constitution, Wisdom**"';
    expect(rewriteSaves(page, ['Wisdom', 'Charisma', 'Dexterity'])).toBe('  saves="**Wisdom, Charisma and Dexterity**"');
  });

  it('throws without a saves prop', () => {
    expect(() => rewriteSaves('<Vocation>', ['Strength', 'Dexterity', 'Wisdom'])).toThrow('no saves prop');
  });
});

describe('run', () => {
  const read = (path: string): string => (path === ABILITIES ? `intro\n${ANCHOR}tail\n` : '  saves="Old and Older"\n');

  it('rewrites every vocation and adds the rule once', () => {
    const { edits } = run(read);
    expect(edits).toHaveLength(17);
    expect(edits.find((edit) => edit.path === vocationPath('bard'))?.after).toBe('  saves="Charisma, Dexterity and Wisdom"\n');
    expect(edits.at(-1)?.after).toBe(`intro\n${ANCHOR}${RULE}tail\n`);
  });

  it('throws when the rule is already there', () => {
    expect(() => run((path) => (path === ABILITIES ? `${ANCHOR}${RULE}` : '  saves="A and B"\n'))).toThrow('anchor missing');
  });
});
