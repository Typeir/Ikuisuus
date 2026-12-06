/**
 * @fileoverview Tests for the test file summary.
 *
 * @module tests/unit/scripts/content/testCases.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { describe, expect, it } from 'vitest';
import { summarizeTests } from '../../../../.github/scripts/testCases';

/**
 * Names the markers in a piece of code.
 *
 * @param {string} code - Test source
 * @returns {string[]} Marker names
 */
function markers(code: string): string[] {
  return summarizeTests(code).markers.map(({ name }) => name);
}

describe('cases', () => {
  it.each([
    ["it('a', () => {}); test('b', async () => {}, 1000);", 2],
    ["it('a', { timeout: 5 }, () => {}); it('b', body);", 2],
    ["it.each([1, 2, 3])('n %i', () => {});", 3],
    ["const ROWS = [1, 2] as const; it.each(ROWS)('n', () => {});", 2],
    ["it.each(load())('n', () => {});", 1],
    ["it.each`a | b\n${1} | ${2}\n${3} | ${4}`('n', () => {});", 2],
    ["describe.each([1, 2])('g', () => { it('a', () => {}); });", 2],
    ["it.todo('later'); it.skip('b', () => {});", 2],
    ["test.describe('g', () => { test('a', async () => {}); });", 1],
    ["test.skip(!SECRET, 'no secret'); test.beforeEach(() => {});", 0],
    ["// it('a', () => {});\nconst s = \"it('b', () => {})\";", 0],
    ['emit(1); regex.test(value, other); git.it(1, x);', 0],
  ])('counts %s', (code, cases) => {
    expect(summarizeTests(code).cases).toBe(cases);
  });
});

describe('markers', () => {
  it.each([
    ["it.skip('a', () => {})", 'it.skip'],
    ["describe.only('a', () => {})", 'describe.only'],
    ["test.todo('a')", 'test.todo'],
    ["it.skipIf(slow)('a', () => {})", 'it.skipIf'],
    ["it.runIf(fast)('a', () => {})", 'it.runIf'],
    ["it.fails('a', () => {})", 'it.fails'],
    ["it.concurrent.skip('a', () => {})", 'it.skip'],
    ['const run = slow ? it.skip : it;', 'it.skip'],
    ["xit('a', () => {})", 'xit'],
    ["fdescribe('a', () => {})", 'fdescribe'],
    ["it('a', { skip: true }, () => {})", 'it { skip }'],
    ["it('a', (ctx) => { ctx.skip(); })", 'ctx.skip'],
    ["it('a', ({ skip }) => { skip(); })", 'skip'],
  ])('finds one in %s', (code, name) => {
    expect(markers(code)).toEqual([name]);
  });

  it.each([
    "it('a', { skip: false }, () => {})",
    'list.only = 1; iterator.skip(2);',
    "it('does not .skip', () => {}); // it.only",
  ])('finds none in %s', (code) => expect(markers(code)).toEqual([]));

  it('reports the line', () => {
    expect(summarizeTests("\n\nit.skip('a', () => {})").markers[0].line).toBe(
      3,
    );
  });
});
