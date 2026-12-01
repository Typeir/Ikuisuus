/**
 * @fileoverview Tests for the 0-based ability score codemod.
 * @description Sheet props and listed prose sites drop by 10, and the carrying capacity page follows.
 *
 * @module tests/unit/scripts/content/codemod-v2-scores.test
 * @version 0.1.0
 * @author Typeir
 * @since 2026-12-01
 */

import { describe, expect, it } from 'vitest';
import {
  CARRY_FILE,
  CONTENT_GLOB,
  LEFT,
  SHIFT,
  SITES,
  minus,
  run,
  shiftCarry,
  shiftProp,
} from '../../../../scripts/content/codemod-v2-scores.mjs';

const SHEET = 'src/content/en/monsters/probe.sheet.mdx';

const CARRY = [
  '| Strength | Light Load |',
  '| -------- | ---------- |',
  '| 1        | 2          |',
  '| 10       | 20         |',
  '',
  'Creatures with Strength 1–20 use this table.',
].join('\n');

/**
 * Builds the in-memory corpus, with each site's `from` present `count` times.
 *
 * @returns {Map<string, string>} Text by path.
 */
function corpus(): Map<string, string> {
  const files = new Map<string, string>();
  for (const site of SITES) {
    const path = `src/content/en/${site.path}`;
    const lines = Array.from({ length: site.count }, () => `Needs ${site.from}here.`);
    files.set(path, `${files.get(path) ?? ''}${lines.join('\n')}\n`);
  }
  files.set(CARRY_FILE, CARRY);
  files.set(SHEET, '<Monster\n  str="36"\n  dex="6"\n  saves="STR +23"\n/>\n');
  return files;
}

/**
 * Builds a reader over a map of files.
 *
 * @param {Map<string, string>} files - Text by path.
 * @returns {(path: string) => string} Reader that throws on an unknown path.
 */
function reader(files: Map<string, string>): (path: string) => string {
  return (path) => {
    const text = files.get(path);
    if (text === undefined) {
      throw new Error(`unexpected read: ${path}`);
    }
    return text;
  };
}

describe('constants', () => {
  it('shifts by 10 over English content', () => {
    expect(SHIFT).toBe(10);
    expect(CONTENT_GLOB).toBe('src/content/en/**/*.mdx');
    expect(CARRY_FILE.startsWith('src/content/en/')).toBe(true);
  });

  it('gives every left-alone site a reason', () => {
    for (const item of LEFT) {
      expect(item.reason.length).toBeGreaterThan(0);
    }
  });
});

describe('minus', () => {
  it.each([
    [-4, '−4'],
    [0, '0'],
    [7, '7'],
  ])('writes %i as %s', (value, text) => {
    expect(minus(value)).toBe(text);
  });

  it('uses U+2212', () => {
    expect(minus(-1).codePointAt(0)).toBe(0x2212);
  });
});

describe('shiftProp', () => {
  it.each([
    ['  str="36"', '  str="26"'],
    ['  dex="6"', '  dex="-4"'],
    ['  con="10"', '  con="0"'],
    ['  wis="-2" />', '  wis="-12" />'],
    ['cha="20"', 'cha="10"'],
  ])('shifts %s', (line, expected) => {
    expect(shiftProp(line)).toBe(expected);
  });

  it.each([
    '  saves="STR +23"',
    '  name="str"',
    'Strength 15 is needed.',
    '  int="12"',
    '',
  ])('leaves %j', (line) => {
    expect(shiftProp(line)).toBe(line);
  });
});

describe('shiftCarry', () => {
  it('shifts the Strength column and keeps the other cells', () => {
    const lines = shiftCarry(CARRY).split('\n');
    expect(lines.slice(0, 2)).toEqual(['| Strength | Light Load |', '| -------- | ---------- |']);
    expect(lines[2]).toBe('| −9       | 2          |');
    expect(lines[3]).toBe('| 0        | 20         |');
  });

  it('rewrites band labels', () => {
    expect(shiftCarry(CARRY)).toContain('Creatures with Strength −9–10 use this table.');
  });

  it('keeps CRLF', () => {
    expect(shiftCarry('| 1        | 2 |\r\nStrength 21–30\r\n')).toBe('| −9       | 2 |\r\nStrength 11–20\r\n');
  });
});

describe('run', () => {
  it('shifts props, every site and the carry page', () => {
    const files = corpus();
    const result = run([SHEET], reader(files));
    const after = new Map(result.edits.map((edit) => [edit.path, edit.after]));
    expect(result.props).toBe(2);
    expect(result.sites).toBe(SITES.reduce((sum, site) => sum + site.count, 0));
    expect(after.get(SHEET)).toBe('<Monster\n  str="26"\n  dex="-4"\n  saves="STR +23"\n/>\n');
    expect(after.get(CARRY_FILE)).toContain('| −9       | 2          |');
    for (const site of SITES) {
      expect(after.get(`src/content/en/${site.path}`)).toContain(site.to);
    }
  });

  it('keeps the original text as `before`', () => {
    const files = corpus();
    const result = run([SHEET], reader(files));
    for (const edit of result.edits) {
      expect(edit.before).toBe(files.get(edit.path));
    }
  });

  it('shifts a sheet site on the shifted props', () => {
    const files = corpus();
    const site = SITES[0];
    const path = `src/content/en/${site.path}`;
    files.set(path, `  str="18"\n${files.get(path)}`);
    const result = run([path], reader(files));
    const edit = result.edits.find((item) => item.path === path);
    expect(edit?.after.startsWith('  str="8"\n')).toBe(true);
    expect(edit?.after).toContain(site.to);
  });

  it('skips paths without score props', () => {
    const files = corpus();
    files.set('src/content/en/plain.mdx', 'Prose only.\n');
    const result = run(['src/content/en/plain.mdx'], reader(files));
    expect(result.edits.map((edit) => edit.path)).not.toContain('src/content/en/plain.mdx');
    expect(result.props).toBe(0);
  });

  it('throws on a count mismatch', () => {
    const files = corpus();
    const site = SITES[0];
    const path = `src/content/en/${site.path}`;
    files.set(path, `${files.get(path)}${site.from}\n`);
    expect(() => run([], reader(files))).toThrow(/expected 1 .* found 2/);
  });

  it('throws when a site is missing', () => {
    const files = corpus();
    files.set(`src/content/en/${SITES[0].path}`, 'Nothing here.\n');
    expect(() => run([], reader(files))).toThrow(/found 0/);
  });
});
