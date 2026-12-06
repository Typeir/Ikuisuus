/**
 * @fileoverview Tests for the source-to-test mapping.
 *
 * @module tests/unit/scripts/tests/testMirror.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { describe, expect, it } from 'vitest';
import {
  isTestFile,
  mirrorCandidates,
  mirroredSources,
  needsMirror,
} from '../../../scripts/testMirror';

describe('needsMirror', () => {
  it.each(['src/lib/a.ts', 'src/app/[locale]/page.tsx'])(
    'is true for %s',
    (file) => expect(needsMirror(file)).toBe(true),
  );

  it.each([
    'src/lib/index.ts',
    'src/lib/types.ts',
    'src/lib/a.d.ts',
    'src/lib/a.module.scss',
    'scripts/a.ts',
    'README.md',
  ])('is false for %s', (file) => expect(needsMirror(file)).toBe(false));
});

describe('mapping', () => {
  it('lists unit before integration', () => {
    expect(mirrorCandidates('src/lib/a.tsx')).toEqual([
      'tests/unit/src/lib/a.test.ts',
      'tests/unit/src/lib/a.test.tsx',
      'tests/integration/src/lib/a.test.ts',
      'tests/integration/src/lib/a.test.tsx',
    ]);
  });

  it('leads back to the source', () => {
    for (const test of mirrorCandidates('src/lib/a.tsx')) {
      expect(mirroredSources(test)).toContain('src/lib/a.tsx');
      expect(isTestFile(test)).toBe(true);
    }
  });

  it('knows which files are tests', () => {
    expect(isTestFile('tests/e2e/a.test.ts')).toBe(false);
    expect(isTestFile('tests/setup/a.ts')).toBe(false);
    expect(mirroredSources('src/lib/a.ts')).toEqual([]);
  });
});
