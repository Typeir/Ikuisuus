/**
 * @fileoverview Tests for the weakened tests gate, on commits staged in a scratch repository.
 *
 * @module tests/unit/scripts/paw/weakenedTestsGate.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { execFileSync, execSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { gate } from '../../../../.paw/gates/weakenedTests.gate';

/**
 * Time limit for tests that start other processes, which are slow on a busy machine.
 */
const PROCESS_TIMEOUT_MS = 30_000;

vi.setConfig({
  testTimeout: PROCESS_TIMEOUT_MS,
  hookTimeout: PROCESS_TIMEOUT_MS,
});

const SOURCE = 'src/app/[locale]/a.ts';
const TEST = 'tests/unit/src/app/[locale]/a.test.ts';
const TOOL_TEST = 'tests/unit/tools/b.test.ts';
const CASES =
  "it('one', () => {});\nit('two', () => {});\nit.skip('old', () => {});\n";

let root: string;

/**
 * Writes a file into the scratch repository.
 *
 * @param {string} file - Repository-relative path.
 * @param {string} text - File content.
 */
function put(file: string, text: string): void {
  mkdirSync(dirname(join(root, file)), { recursive: true });
  writeFileSync(join(root, file), text);
}

/**
 * Moves a file of the scratch repository.
 *
 * @param {string} from - Old path.
 * @param {string} to - New path.
 */
function move(from: string, to: string): void {
  mkdirSync(dirname(join(root, to)), { recursive: true });
  renameSync(join(root, from), join(root, to));
}

/**
 * Deletes files of the scratch repository.
 *
 * @param {string[]} files - Repository-relative paths.
 */
function remove(...files: string[]): void {
  files.forEach((file) => rmSync(join(root, file)));
}

/**
 * Stages everything and runs the gate.
 *
 * @returns {Promise<string[]>} Findings as `rule file`.
 */
async function staged(): Promise<string[]> {
  execFileSync('git', ['add', '-A'], { cwd: root, stdio: 'ignore' });
  const result = await gate.check({
    rootDir: root,
    mode: 'changed-only',
    changedFiles: null,
    staged: true,
    targetFiles: async () => [],
    readFile: async () => '',
    git: (command) =>
      execSync(`git ${command}`, {
        cwd: root,
        encoding: 'utf8',
        stdio: 'pipe',
      }).trim(),
  });
  expect(result.passed).toBe(result.findings.length === 0);
  return result.findings.map(({ rule, file }) => `${rule} ${file}`);
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'ik-weak-'));
  put(SOURCE, 'export const a = 1;\n');
  put(TEST, `import { a } from '@/app/[locale]/a';\n${CASES}`);
  put('tools/b.mjs', 'export const b = 1;\n');
  put(TOOL_TEST, `import { b } from '../../../tools/b.mjs';\n${CASES}`);
  execFileSync('git', ['init', '-q'], { cwd: root });
  execFileSync('git', ['add', '-A'], { cwd: root, stdio: 'ignore' });
  execFileSync(
    'git',
    ['-c', 'user.name=x', '-c', 'user.email=x@x', 'commit', '-qm', 'x'],
    { cwd: root },
  );
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

describe('weakened tests gate', () => {
  it('reports nothing outside a commit', async () => {
    const result = await gate.check({
      rootDir: root,
      mode: 'changed-only',
      changedFiles: null,
      staged: false,
      targetFiles: async () => [],
      readFile: async () => '',
      git: () => {
        throw new Error('git must not run');
      },
    });
    expect(result.passed).toBe(true);
  });

  it('flags a deleted test whose source stays', async () => {
    remove(TEST, TOOL_TEST);
    expect(await staged()).toEqual([
      `deleted-test ${TEST}`,
      `deleted-test ${TOOL_TEST}`,
    ]);
  });

  it('allows a test deleted with its source', async () => {
    remove(SOURCE, TEST, 'tools/b.mjs', TOOL_TEST);
    expect(await staged()).toEqual([]);
  });

  it('flags fewer cases and new markers', async () => {
    put(TEST, "it('one', () => {});\nit.only('old', () => {});\n");
    expect(await staged()).toEqual([
      `fewer-test-cases ${TEST}`,
      `new-test-marker ${TEST}`,
    ]);
  });

  it('flags a second marker of a kind that was there', async () => {
    put(TEST, `${CASES}it.skip('more', () => {});\n`);
    expect(await staged()).toEqual([`new-test-marker ${TEST}`]);
  });

  it('allows markers that were there, and more cases', async () => {
    put(TEST, `${CASES}it('three', () => {});\n`);
    expect(await staged()).toEqual([]);
  });

  it('flags a marker in a new file, and allows a new file without one', async () => {
    put('tests/unit/src/c.test.ts', "it('a', () => {});\n");
    put('tests/e2e/d.spec.ts', "test.only('a', () => {});\n");
    expect(await staged()).toEqual(['new-test-marker tests/e2e/d.spec.ts']);
  });

  it('allows a moved test, and compares it with its old version', async () => {
    const moved = 'tests/unit/src/moved.test.ts';
    move(TEST, moved);
    expect(await staged()).toEqual([]);
    put(
      moved,
      "import { a } from '@/app/[locale]/a';\nit('one', () => {});\nit.skip('old', () => {});\n",
    );
    expect(await staged()).toEqual([`fewer-test-cases ${moved}`]);
  });

  it('compares a rewritten replacement with the test it replaces', async () => {
    const rewritten = 'tests/integration/src/app/[locale]/a.test.tsx';
    remove(TEST);
    put(
      rewritten,
      "describe('all new', () => {\n  test('something else entirely', async () => {\n    await render();\n  });\n});\n",
    );
    expect(await staged()).toEqual([`fewer-test-cases ${rewritten}`]);
  });

  it('flags a test renamed to something vitest does not run', async () => {
    move(TEST, 'tests/unit/src/app/[locale]/a.old.ts');
    expect(await staged()).toEqual([`deleted-test ${TEST}`]);
  });

  it('passes with nothing staged', async () => {
    expect(await staged()).toEqual([]);
  });
});
