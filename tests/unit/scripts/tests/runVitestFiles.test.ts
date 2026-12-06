/**
 * @fileoverview Tests for the vitest file runner.
 *
 * @module tests/unit/scripts/tests/runVitestFiles.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  groupByLength,
  listFailures,
  runVitest,
} from '../../../scripts/runVitestFiles';

let root: string;

/**
 * Installs a stand-in for vitest that writes a report and exits.
 *
 * @param {string} body - Statements run with `write(report)` in scope
 */
function fakeVitest(body: string): void {
  mkdirSync(join(root, 'node_modules/vitest'), { recursive: true });
  writeFileSync(
    join(root, 'node_modules/vitest/vitest.mjs'),
    `import fs from 'node:fs';
const out = process.argv.find((arg) => arg.startsWith('--outputFile.json=')).slice(18);
const write = (testResults) => fs.writeFileSync(out, JSON.stringify({ testResults }));
${body}`,
  );
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'ik-vitest-'));
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

describe('groupByLength', () => {
  it('starts a new group at the limit and keeps the order', () => {
    expect(groupByLength(['aa', 'bb', 'cc'], 6)).toEqual([['aa', 'bb'], ['cc']]);
    expect(groupByLength(['longer than the limit', 'b'], 6)).toEqual([
      ['longer than the limit'],
      ['b'],
    ]);
    expect(groupByLength([])).toEqual([]);
  });
});

describe('listFailures', () => {
  it('names failed tests, and files that did not load', () => {
    const report = {
      testResults: [
        {
          name: join(root, 'tests/a.test.ts'),
          status: 'failed',
          assertionResults: [
            { status: 'passed', fullName: 'works' },
            {
              status: 'failed',
              fullName: 'breaks',
              failureMessages: ['Error: no\n at x'],
            },
          ],
        },
        {
          name: join(root, 'tests/b.test.ts'),
          status: 'failed',
          message: 'Cannot find module',
          assertionResults: [],
        },
      ],
    };
    expect(listFailures(root, report)).toEqual([
      'tests/a.test.ts > breaks: Error: no',
      'tests/b.test.ts: Cannot find module',
    ]);
  });
});

describe('runVitest', () => {
  it('returns null when vitest is missing, broken or finds no file', () => {
    expect(runVitest(root, ['a'], true)).toBeNull();
    fakeVitest('process.exit(1);');
    expect(runVitest(root, ['a'], true)).toBeNull();
    fakeVitest('write([]); process.exit(1);');
    expect(runVitest(root, ['a'], true)).toBeNull();
  });

  it('returns no failures on a pass', () => {
    fakeVitest(
      "write([{ name: 'a', status: 'passed', assertionResults: [] }]);",
    );
    expect(runVitest(root, ['a'], true)).toEqual({ failures: [] });
  });

  it('reports an error outside the tests', () => {
    fakeVitest(
      "write([{ name: 'a', status: 'passed', assertionResults: [] }]); process.exit(1);",
    );
    expect(runVitest(root, ['a'], true)?.failures).toEqual([
      'vitest found an error outside the tests (exit 1)',
    ]);
  });
});
