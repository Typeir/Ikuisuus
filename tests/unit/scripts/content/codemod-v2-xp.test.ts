/**
 * @fileoverview Tests for the XP tenth codemod.
 * @description Sheet props, the progression table and both app tables lose a zero and keep their layout.
 *
 * @module tests/unit/scripts/content/codemod-v2-xp.test
 * @version 0.1.0
 * @author Typeir
 * @since 2026-12-01
 */

import { describe, expect, it } from 'vitest';
import {
  DERIVE,
  PROGRESSION,
  THRESHOLDS,
  deriveText,
  progressionLine,
  run,
  sheetLine,
  tenth,
  thresholdsText,
} from '../../../../scripts/content/codemod-v2-xp.mjs';

const SHEET = 'src/content/en/monsters/probe.sheet.mdx';

const THRESHOLDS_SOURCE = [
  'const OTHER = [300, 900];',
  'export const XP_THRESHOLDS: number[] = [',
  '  0, 300, 900, 2700,',
  '  140000,',
  '];',
  'const LEVEL_CAP = 30;',
  '',
].join('\n');

describe('tenth', () => {
  it.each([
    ['5,900', '590'],
    ['140,000', '14,000'],
    ['10000', '1000'],
    ['10', '1'],
    ['0', '0'],
    ['25', '2.5'],
  ])('takes a tenth of %s', (text, expected) => {
    expect(tenth(text)).toBe(expected);
  });
});

describe('sheetLine', () => {
  it.each([
    ['  xp="5,900"', '  xp="590"'],
    ['  xp="450"', '  xp="45"'],
    ['<Monster name="Rat" xp="10" />', '<Monster name="Rat" xp="1" />'],
  ])('rewrites %s', (line, expected) => {
    expect(sheetLine(line)).toBe(expected);
  });

  it.each(['  maxXp="500"', '  hp="500"', 'Gain 500 xp.'])('leaves %s', (line) => {
    expect(sheetLine(line)).toBe(line);
  });
});

describe('progressionLine', () => {
  it.each([
    ['| 300       | 2     | +1         |', '| 30        | 2     | +1         |'],
    ['| 140,000   | 17    | +6         |', '| 14,000    | 17    | +6         |'],
    ['| 0         | 1     | +1         |', '| 0         | 1     | +1         |'],
  ])('rewrites %s', (line, expected) => {
    const next = progressionLine(line);
    expect(next).toBe(expected);
    expect(next).toHaveLength(line.length);
  });

  it.each([
    '| XP        | Level | Tier Bonus |',
    '| --------- | ----- | ---------- |',
    'Gain 300 XP to reach level 2.',
  ])('leaves %s', (line) => {
    expect(progressionLine(line)).toBe(line);
  });
});

describe('deriveText', () => {
  it('rewrites each lethality row', () => {
    const source = 'const XP = new Map([\n  [3, 700],\n  [0.125, 25],\n]);\n';
    expect(deriveText(source)).toBe('const XP = new Map([\n  [3, 70],\n  [0.125, 2.5],\n]);\n');
  });

  it('leaves lines outside the row shape', () => {
    const source = 'const pair = [3, 700];\n  [3, 700]\n';
    expect(deriveText(source)).toBe(source);
  });
});

describe('thresholdsText', () => {
  it('rewrites the XP_THRESHOLDS array only', () => {
    expect(thresholdsText(THRESHOLDS_SOURCE)).toBe(
      [
        'const OTHER = [300, 900];',
        'export const XP_THRESHOLDS: number[] = [',
        '  0, 30, 90, 270,',
        '  14000,',
        '];',
        'const LEVEL_CAP = 30;',
        '',
      ].join('\n'),
    );
  });

  it('leaves source without the array', () => {
    expect(thresholdsText('const A = [300];\n')).toBe('const A = [300];\n');
  });
});

describe('run', () => {
  const files: Record<string, string> = {
    [SHEET]: '<Monster\r\n  xp="1,800"\r\n/>\r\n',
    [PROGRESSION]: '| 300       | 2     | +1         |\n  xp="300"\n',
    [DERIVE]: '  [3, 700],\n  [0.125, 25],\n',
    [THRESHOLDS]: THRESHOLDS_SOURCE,
  };
  const result = run([SHEET, PROGRESSION], (path: string) => files[path]);
  const after = new Map(result.edits.map((edit) => [edit.path, edit.after]));

  it('edits the content paths and both app tables', () => {
    expect(result.edits.map((edit) => edit.path)).toEqual([SHEET, PROGRESSION, DERIVE, THRESHOLDS]);
  });

  it('rewrites sheets and keeps CRLF', () => {
    expect(after.get(SHEET)).toBe('<Monster\r\n  xp="180"\r\n/>\r\n');
  });

  it('rewrites only table rows on the progression page', () => {
    expect(after.get(PROGRESSION)).toBe('| 30        | 2     | +1         |\n  xp="300"\n');
  });

  it('rewrites both app tables', () => {
    expect(after.get(DERIVE)).toBe('  [3, 70],\n  [0.125, 2.5],\n');
    expect(after.get(THRESHOLDS)).toContain('  0, 30, 90, 270,');
  });

  it('lists the awards that left a fraction', () => {
    expect(result.fractional).toEqual([`${DERIVE}: 2.5`]);
  });
});
