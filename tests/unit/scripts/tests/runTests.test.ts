/**
 * @fileoverview Tests for the test runner's argument handling.
 *
 * @module tests/unit/scripts/tests/runTests.test
 */
import { describe, expect, it } from 'vitest';

import { PROJECTS, quoteArg, splitArgs } from '../../../scripts/runTests';

const nothingExists = (): boolean => false;

describe('splitArgs', () => {
  it('forwards vitest flags and their values untouched', () => {
    expect(
      splitArgs(['-t', 'renders the sheet', '--sequence.shuffle'], nothingExists),
    ).toEqual({
      paths: [],
      forwarded: ['-t', 'renders the sheet', '--sequence.shuffle'],
    });
  });

  it('treats a test file name as a path even when it is not on disk', () => {
    expect(
      splitArgs(['tests/unit/src/lib/seo/og/ogPath.test.ts'], nothingExists),
    ).toEqual({
      paths: ['tests/unit/src/lib/seo/og/ogPath.test.ts'],
      forwarded: [],
    });
  });

  it('treats an existing folder as a path', () => {
    const exists = (candidate: string): boolean =>
      candidate === 'tests/unit/src/lib/cache';

    expect(splitArgs(['tests/unit/src/lib/cache', 'bane'], exists)).toEqual({
      paths: ['tests/unit/src/lib/cache'],
      forwarded: ['bane'],
    });
  });

  it('drops the flags the runner consumes itself', () => {
    expect(
      splitArgs(
        ['--sequential', '--concurrency', '4', '--concurrency=2', '--retry=1'],
        nothingExists,
      ),
    ).toEqual({ paths: [], forwarded: ['--retry=1'] });
  });

  it('keeps paths and forwarded arguments in their own order', () => {
    expect(
      splitArgs(['a.test.ts', '--bail=1', 'b.test.tsx', '-t', 'x'], nothingExists),
    ).toEqual({
      paths: ['a.test.ts', 'b.test.tsx'],
      forwarded: ['--bail=1', '-t', 'x'],
    });
  });
});

describe('quoteArg', () => {
  it('leaves a plain argument alone', () => {
    expect(quoteArg('--sequence.shuffle')).toBe('--sequence.shuffle');
  });

  it('quotes an argument that holds a space', () => {
    expect(quoteArg('renders the sheet')).toBe('"renders the sheet"');
  });

  it('escapes a double quote', () => {
    expect(quoteArg('says "hi"')).toBe('"says \\"hi\\""');
  });
});

describe('PROJECTS', () => {
  it('lists each project once', () => {
    expect(new Set(PROJECTS).size).toBe(PROJECTS.length);
  });
});
