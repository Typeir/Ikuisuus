/**
 * Mirror Tests
 *
 * @fileoverview Runs the mirrored tests of the files changed against HEAD, by hand or as an agent's `Stop` hook.
 *
 * @module mirrorTests
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-06
 */

import { execFileSync } from 'child_process';
import { createHash } from 'crypto';
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { runVitest, type VitestRun } from './runVitestFiles';
import { isTestFile, mirrorCandidates, needsMirror } from './testMirror';

/** Repository root with its real letter case, because vitest fails below a lowercase drive. */
const ROOT = realpathSync.native(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'),
);

/** Git-ignored file that remembers the last tested state. */
const STATE_FILE = '.cache/mirror-tests.json';

/** Blocks in a row after which the agent may stop anyway. */
const MAX_BLOCKS = 5;

/** Failures named in a block reason. */
const MAX_LISTED = 10;

/** Background tasks that edit files and wake the agent again when they end. */
const AGENT_TASKS = ['subagent', 'teammate', 'workflow'];

/**
 * Tests to run for a set of changed files.
 *
 * @typedef {object} MirrorPlan
 * @property {string[]} tests - Test files that exist
 * @property {string[]} missing - Source files whose required test does not exist
 */
export type MirrorPlan = { tests: string[]; missing: string[] };

/**
 * Last tested state.
 *
 * @typedef {object} MirrorState
 * @property {string} tree - Hash of the changed files
 * @property {number} blocks - Blocks in a row up to this state
 * @property {Record<string, string>} [passed] - Stamp of each test at its last pass
 */
export type MirrorState = {
  tree: string;
  blocks: number;
  passed?: Record<string, string>;
};

/**
 * Fields read from the hook payload; Claude Code and Copilot spell them the same.
 *
 * @typedef {object} StopPayload
 * @property {boolean} [stop_hook_active] - True when the agent goes on because of a block
 * @property {{ type?: string }[]} [background_tasks] - Work still running, Claude Code only
 */
export type StopPayload = {
  stop_hook_active?: boolean;
  background_tasks?: { type?: string }[];
};

/**
 * Everything the hook touches outside its own logic.
 *
 * @typedef {object} HookDeps
 * @property {() => string[]} changed - Lists changed files
 * @property {(file: string) => boolean} exists - Reports whether a file exists
 * @property {(files: string[]) => string} hash - Hashes the state of the changed files
 * @property {(tests: string[]) => VitestRun | null} run - Runs test files
 * @property {() => MirrorState | null} load - Reads the last state
 * @property {(state: MirrorState) => void} save - Writes the last state
 */
export type HookDeps = {
  changed: () => string[];
  exists: (file: string) => boolean;
  hash: (files: string[]) => string;
  run: (tests: string[]) => VitestRun | null;
  load: () => MirrorState | null;
  save: (state: MirrorState) => void;
};

/**
 * Runs git and splits its NUL-separated output.
 *
 * @param {string[]} args - Git arguments
 * @returns {string[]} Non-empty entries
 */
function git(args: string[]): string[] {
  return execFileSync('git', args, {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'ignore'],
    windowsHide: true,
  })
    .split('\0')
    .filter(Boolean);
}

/**
 * Hashes HEAD and the content of every changed file.
 *
 * @param {string[]} files - Root-relative paths
 * @returns {string} Hash in hex
 */
function hashTree(files: string[]): string {
  const hash = createHash('sha256').update(git(['rev-parse', 'HEAD']).join());
  for (const file of files) {
    const full = path.join(ROOT, file);
    hash.update(`\0${file}\0`);
    if (lstatSync(full, { throwIfNoEntry: false })?.isFile()) {
      hash.update(readFileSync(full));
    }
  }
  return hash.digest('hex');
}

/** Real git, disk and vitest. */
const DEPS: HookDeps = {
  changed: () =>
    [
      ...new Set([
        ...git(['diff', '--name-only', '--no-renames', '-z', 'HEAD']),
        ...git(['ls-files', '--others', '--exclude-standard', '-z']),
      ]),
    ].sort(),
  exists: (file) => existsSync(path.join(ROOT, file)),
  hash: hashTree,
  run: (tests) => runVitest(ROOT, tests, true),
  load: () => {
    const file = path.join(ROOT, STATE_FILE);
    return existsSync(file)
      ? (JSON.parse(readFileSync(file, 'utf8')) as MirrorState)
      : null;
  },
  save: (state) => {
    const file = path.join(ROOT, STATE_FILE);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify(state));
  },
};

/**
 * Finds the tests for a set of changed files.
 *
 * @param {string[]} files - Root-relative changed paths, deleted ones included
 * @param {(file: string) => boolean} exists - Reports whether a file exists
 * @returns {MirrorPlan} Tests to run and source files without one
 */
export function planMirrors(
  files: string[],
  exists: (file: string) => boolean,
): MirrorPlan {
  const tests = new Set<string>();
  const missing: string[] = [];
  for (const file of files.filter(exists)) {
    if (isTestFile(file)) {
      tests.add(file);
    } else if (/\.(ts|tsx)$/.test(file)) {
      const mirrors = mirrorCandidates(file).filter(exists);
      mirrors.forEach((mirror) => tests.add(mirror));
      if (mirrors.length === 0 && needsMirror(file)) missing.push(file);
    }
  }
  return { tests: [...tests].sort(), missing };
}

/**
 * Stamps each test with the state of itself and of the changed files it mirrors.
 *
 * @param {string[]} files - Root-relative changed paths
 * @param {string[]} tests - Root-relative test files
 * @param {(files: string[]) => string} hash - Hashes the state of files
 * @returns {Record<string, string>} Stamp per test
 */
export function stampTests(
  files: string[],
  tests: string[],
  hash: (files: string[]) => string,
): Record<string, string> {
  return Object.fromEntries(
    tests.map((test) => [
      test,
      hash([
        test,
        ...files.filter((file) => mirrorCandidates(file).includes(test)),
      ]),
    ]),
  );
}

/**
 * Describes source files without a test.
 *
 * @param {string[]} missing - Root-relative source paths
 * @returns {string[]} One line per file
 */
function describeMissing(missing: string[]): string[] {
  return missing.map(
    (file) => `${file} has no test; expected ${mirrorCandidates(file)[0]}`,
  );
}

/**
 * Decides whether an agent may stop.
 *
 * @param {StopPayload} payload - Hook input
 * @param {HookDeps} [deps] - Git, disk and vitest
 * @returns {string | null} Reason to block, or null to let the agent stop
 */
export function checkStop(
  payload: StopPayload,
  deps: HookDeps = DEPS,
): string | null {
  const waits = payload.background_tasks?.some((task) =>
    AGENT_TASKS.includes(task.type ?? ''),
  );
  if (waits) return null;

  const files = deps.changed();
  const { tests, missing } = planMirrors(files, deps.exists);
  if (tests.length === 0 && missing.length === 0) return null;

  const tree = deps.hash(files);
  const last = deps.load();
  if (last?.tree === tree) return null;
  const blocks = payload.stop_hook_active ? (last?.blocks ?? 0) : 0;
  if (blocks >= MAX_BLOCKS) return null;

  const stamps = stampTests(files, tests, deps.hash);
  const stale = tests.filter((test) => last?.passed?.[test] !== stamps[test]);
  const result = stale.length > 0 ? deps.run(stale) : { failures: [] };
  if (result === null) return null;
  const failures = [...describeMissing(missing), ...result.failures];
  const named = result.failures.every((failure) =>
    stale.some((test) => failure.startsWith(test)),
  );
  const passed = Object.fromEntries(
    Object.entries(stamps).filter(
      ([test]) =>
        !stale.includes(test) ||
        (named && !result.failures.some((line) => line.startsWith(test))),
    ),
  );
  deps.save({ tree, blocks: failures.length > 0 ? blocks + 1 : 0, passed });
  if (failures.length === 0) return null;

  const more = failures.length - MAX_LISTED;
  return [
    'Mirror tests of your changed files fail. Fix the cause before you finish:',
    ...failures.slice(0, MAX_LISTED).map((failure) => `- ${failure}`),
    ...(more > 0 ? [`- and ${more} more`] : []),
    'Run them again with: npm run test:mirror',
  ].join('\n');
}

/**
 * Answers a `Stop` hook; any error of its own lets the agent stop.
 *
 * @returns {void}
 */
function runHook(): void {
  try {
    const input = readFileSync(0, 'utf8').replace(/^﻿/, '').trim();
    const reason = checkStop(input ? (JSON.parse(input) as StopPayload) : {});
    if (reason) {
      process.stdout.write(JSON.stringify({ decision: 'block', reason }));
    }
  } catch (error) {
    process.stderr.write(`mirror tests did not run: ${String(error)}\n`);
  }
}

/**
 * Runs the tests for a person and sets the exit code.
 *
 * @returns {void}
 */
function runByHand(): void {
  const files = DEPS.changed();
  const { tests, missing } = planMirrors(files, DEPS.exists);
  if (tests.length === 0 && missing.length === 0) {
    console.log('No changed file has a mirrored test.');
    return;
  }
  const tree = hashTree(files);
  const result =
    tests.length > 0 ? runVitest(ROOT, tests, false) : { failures: [] };
  describeMissing(missing).forEach((line) => console.error(line));
  if (result === null) console.error('vitest did not run.');
  if (result === null || missing.length > 0 || result.failures.length > 0) {
    process.exitCode = 1;
    return;
  }
  DEPS.save({ tree, blocks: 0, passed: stampTests(files, tests, hashTree) });
}

const invokedDirectly = process.argv[1]
  ?.replace(/\\/g, '/')
  .endsWith('tests/scripts/mirrorTests.ts');

if (invokedDirectly) {
  if (process.argv.includes('--hook')) runHook();
  else runByHand();
}
