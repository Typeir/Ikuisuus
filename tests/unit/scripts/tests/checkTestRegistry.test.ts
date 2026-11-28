/**
 * @fileoverview Tests for the comparison behind the test registry check.
 *
 * @module tests/unit/scripts/tests/checkTestRegistry.test
 */
import path from 'path';
import { describe, expect, it } from 'vitest';

import { compareRegistry } from '../../../scripts/checkTestRegistry';

const abs = (file: string): string => path.resolve(process.cwd(), file);
const listed = (file: string, projectName: string) => ({
  file: abs(file),
  projectName,
});

describe('compareRegistry', () => {
  it('reports nothing when every file is in one project the runner runs', () => {
    expect(
      compareRegistry(
        ['tests/unit/a.test.ts', 'tests/unit/b.test.tsx'],
        [listed('tests/unit/a.test.ts', 'one'), listed('tests/unit/b.test.tsx', 'two')],
        ['one', 'two'],
      ),
    ).toEqual({ orphans: [], duplicates: [], unrunProjects: [], emptyProjects: [] });
  });

  it('reports a file on disk that no project lists', () => {
    const report = compareRegistry(
      ['tests/unit/a.test.ts', 'tests/unit/lost.test.ts'],
      [listed('tests/unit/a.test.ts', 'one')],
      ['one'],
    );

    expect(report.orphans).toEqual(['tests/unit/lost.test.ts']);
  });

  it('reports a file that two projects list', () => {
    const report = compareRegistry(
      ['tests/unit/a.test.ts'],
      [listed('tests/unit/a.test.ts', 'one'), listed('tests/unit/a.test.ts', 'two')],
      ['one', 'two'],
    );

    expect(report.duplicates).toEqual(['tests/unit/a.test.ts (one, two)']);
  });

  it('reports a project with files that the runner does not run', () => {
    const report = compareRegistry(
      ['tests/unit/a.test.ts'],
      [listed('tests/unit/a.test.ts', 'unit:debug')],
      ['one'],
    );

    expect(report.unrunProjects).toEqual(['unit:debug']);
    expect(report.emptyProjects).toEqual(['one']);
  });

  it('matches vitest paths written with backslashes', () => {
    const report = compareRegistry(
      ['tests/unit/a.test.ts'],
      [{ file: abs('tests/unit/a.test.ts').replace(/\//g, '\\'), projectName: 'one' }],
      ['one'],
    );

    expect(report.orphans).toEqual([]);
  });
});
