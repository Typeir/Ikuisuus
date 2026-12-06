/**
 * Weakened Tests Check
 *
 * @fileoverview Compares the staged test files with HEAD and flags deleted tests, fewer cases and new skip markers.
 *
 * @module .github/scripts/check-weakened-tests
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-06
 */

import { posix } from 'node:path';
import { mirrorCandidates, mirroredSources } from '../../tests/scripts/testMirror';
import type { CheckFailure, CheckResult } from './health-check-types';
import { summarizeTests, type TestFileSummary } from './testCases';

/**
 * Runs a git command line without the leading `git` and returns its output; throws when git fails.
 */
type Git = (command: string) => string;

/**
 * One staged change.
 *
 * @interface StagedChange
 * @property {string} status - First letter of git's status
 * @property {string} from - Path at HEAD
 * @property {string} to - Path in the index, equal to `from` unless renamed
 */
interface StagedChange {
  status: string;
  from: string;
  to: string;
}

/** File name shape of a test, end-to-end specs included. */
const TEST_FILE = /\.(?:test|spec)\.[cm]?[jt]sx?$/;

/** Import aliases of the repository and the folders they stand for. */
const ALIASES: Readonly<Record<string, string>> = {
  '@/': 'src/',
  '@lib/': 'src/lib/',
  '@scripts/': 'scripts/',
};

/** Endings tried for an import without one. */
const ENDINGS = ['', '.ts', '.tsx', '.mjs', '.js', '/index.ts', '/index.tsx'];

/** What every finding asks for. */
const SUGGESTION =
  'Put the test back. If it is obsolete, David decides; do not work around this gate';

/** Summary of a file that does not exist. */
const EMPTY: TestFileSummary = { cases: 0, markers: [] };

/**
 * Reads the staged changes.
 *
 * @param {Git} git - Git runner
 * @returns {StagedChange[]} Changes, with renames detected
 */
function readChanges(git: Git): StagedChange[] {
  const fields = git('diff --cached --name-status -M -z HEAD').split('\0');
  const changes: StagedChange[] = [];
  for (let i = 0; i + 1 < fields.length; ) {
    const status = fields[i][0];
    const isPair = status === 'R' || status === 'C';
    const from = fields[i + 1];
    changes.push({ status, from, to: isPair ? fields[i + 2] : from });
    i += isPair ? 3 : 2;
  }
  return changes;
}

/**
 * Finds the repository files a test imports, tests and their helpers left out.
 *
 * @param {string} test - Path of the test
 * @param {string} content - Its content
 * @returns {string[][]} For each import, the paths it may stand for
 */
function importedPaths(test: string, content: string): string[][] {
  return [...content.matchAll(/(?:from|import\()\s*['"]([^'"]+)['"]/g)]
    .map(([, name]) => {
      const alias = Object.keys(ALIASES).find((key) => name.startsWith(key));
      if (alias) return ALIASES[alias] + name.slice(alias.length);
      return name.startsWith('.')
        ? posix.join(posix.dirname(test), name)
        : null;
    })
    .filter((base) => base !== null)
    .filter((base) => !/^tests\//.test(base))
    .map((base) => ENDINGS.map((ending) => base + ending));
}

/**
 * Compares two versions of a test file.
 *
 * @param {string} file - Path to report
 * @param {TestFileSummary} before - Version at HEAD
 * @param {TestFileSummary} after - Staged version
 * @returns {CheckFailure[]} Findings
 */
export function compareTests(
  file: string,
  before: TestFileSummary,
  after: TestFileSummary,
): CheckFailure[] {
  const failures: CheckFailure[] = [];
  if (after.cases < before.cases) {
    failures.push({
      file,
      rule: 'fewer-test-cases',
      message: `${after.cases} test cases, ${before.cases} at HEAD`,
      suggestion: SUGGESTION,
      severity: 'critical',
    });
  }
  const known = before.markers.map(({ name }) => name);
  for (const { line, name } of after.markers) {
    const index = known.indexOf(name);
    if (index !== -1) {
      known.splice(index, 1);
      continue;
    }
    failures.push({
      file,
      line,
      rule: 'new-test-marker',
      message: `New marker: ${name}`,
      suggestion: SUGGESTION,
      severity: 'critical',
    });
  }
  return failures;
}

/**
 * Execute the weakened-tests check on the index.
 *
 * @param {{ git: Git }} options - Git runner bound to the repository root
 * @returns {Promise<CheckResult>} Check result with any violations
 */
export async function runCheck({ git }: { git: Git }): Promise<CheckResult> {
  const changes = readChanges(git);
  const gone = new Set(
    changes.filter(({ status }) => /[DR]/.test(status)).map(({ from }) => from),
  );
  const added = new Set(
    changes.filter(({ status }) => /[AC]/.test(status)).map(({ to }) => to),
  );
  const head = (file: string): string => git(`show "HEAD:${file}"`);
  const staged = (file: string): string => git(`show ":${file}"`);
  const isStaged = (file: string): boolean =>
    git(`--literal-pathspecs ls-files --cached -- "${file}"`) === file;
  const replaced = new Set<string>();

  const checkDeleted = (test: string): CheckFailure[] => {
    const content = head(test);
    const before = summarizeTests(content);
    const sources = mirroredSources(test).filter(
      (file) => gone.has(file) || isStaged(file),
    );
    const replacement = sources
      .flatMap(mirrorCandidates)
      .find((file) => added.has(file));
    if (replacement) {
      replaced.add(replacement);
      return compareTests(
        replacement,
        before,
        summarizeTests(staged(replacement)),
      );
    }
    const groups =
      sources.length > 0 ? [sources] : importedPaths(test, content);
    const sourceIsGone = groups.some((files) =>
      files.some((file) => gone.has(file)),
    );
    const left = groups.flat().find(isStaged);
    if (sourceIsGone || !left) return [];
    return [
      {
        file: test,
        rule: 'deleted-test',
        message: `Test deleted while ${left} stays`,
        suggestion: SUGGESTION,
        severity: 'critical',
      },
    ];
  };

  const tests = changes.filter(({ from, to }) =>
    [from, to].some((file) => TEST_FILE.test(file)),
  );
  const failures: CheckFailure[] = [];
  for (const { status, from, to } of tests) {
    if (TEST_FILE.test(from) && (status === 'D' || !TEST_FILE.test(to))) {
      failures.push(...checkDeleted(from));
    }
  }
  for (const { status, from, to } of tests) {
    if (status === 'D' || !TEST_FILE.test(to) || replaced.has(to)) continue;
    const before =
      added.has(to) || !TEST_FILE.test(from)
        ? EMPTY
        : summarizeTests(head(from));
    failures.push(...compareTests(to, before, summarizeTests(staged(to))));
  }

  return {
    check: 'weakened-tests',
    severity: failures.length > 0 ? 'critical' : 'info',
    passed: failures.length === 0,
    failures,
    stats: {
      total_files_checked: tests.length,
      violations_found: failures.length,
    },
  };
}
