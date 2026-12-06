/**
 * Vitest File Runner
 *
 * @fileoverview Runs given test files in vitest and lists what failed.
 *
 * @module runVitestFiles
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-06
 */

import { spawnSync } from 'child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';

/** Longest list of paths in one command; Windows allows 32767 characters in all. */
const MAX_ARGS_LENGTH = 24000;

/** Time for all test files, below the limit the hooks set, in milliseconds. */
const TIMEOUT_MS = 240000;

/**
 * Outcome of a run that vitest finished.
 *
 * @typedef {object} VitestRun
 * @property {string[]} failures - One line per failed test or file
 */
export type VitestRun = { failures: string[] };

/**
 * Parts of vitest's JSON report that are read here.
 *
 * @typedef {object} VitestReport
 * @property {object[]} testResults - One entry per test file
 */
export type VitestReport = {
  testResults: {
    name: string;
    status: string;
    message?: string;
    assertionResults: {
      status: string;
      fullName: string;
      failureMessages?: string[] | null;
    }[];
  }[];
};

/**
 * Splits paths into groups that fit on one command line.
 *
 * @param {string[]} files - Paths
 * @param {number} [limit] - Characters per group
 * @returns {string[][]} Groups in the original order
 */
export function groupByLength(
  files: string[],
  limit: number = MAX_ARGS_LENGTH,
): string[][] {
  const groups: string[][] = [];
  let length = limit;
  for (const file of files) {
    length += file.length + 1;
    if (length > limit) {
      groups.push([]);
      length = file.length + 1;
    }
    groups[groups.length - 1].push(file);
  }
  return groups;
}

/**
 * Lists the failures in a report.
 *
 * @param {string} root - Repository root
 * @param {VitestReport} report - Vitest's JSON report
 * @returns {string[]} One line per failed test, or per file that failed to load
 */
export function listFailures(root: string, report: VitestReport): string[] {
  const firstLine = (text?: string): string => {
    const line = (text ?? '').split('\n')[0].trim();
    return line ? `: ${line.slice(0, 200)}` : '';
  };
  return report.testResults.flatMap((file) => {
    const name = path.relative(root, file.name).replace(/\\/g, '/');
    const failed = file.assertionResults.filter(
      (test) => test.status === 'failed',
    );
    if (failed.length === 0 && file.status === 'failed') {
      return [`${name}${firstLine(file.message)}`];
    }
    return failed.map(
      (test) =>
        `${name} > ${test.fullName}${firstLine(test.failureMessages?.[0])}`,
    );
  });
}

/**
 * Runs test files in as few vitest processes as the command line allows.
 *
 * @param {string} root - Repository root, with its real letter case
 * @param {string[]} files - Root-relative test files
 * @param {boolean} quiet - Hide vitest's own output
 * @returns {VitestRun | null} Failures, or null when vitest is missing, broken or too slow
 */
export function runVitest(
  root: string,
  files: string[],
  quiet: boolean,
): VitestRun | null {
  const vitest = path.join(root, 'node_modules/vitest/vitest.mjs');
  if (!existsSync(vitest)) return null;
  const deadline = Date.now() + TIMEOUT_MS;
  const dir = mkdtempSync(path.join(tmpdir(), 'ik-mirror-'));
  const output = path.join(dir, 'report.json');
  const failures: string[] = [];
  try {
    for (const group of groupByLength(files)) {
      rmSync(output, { force: true });
      const { status } = spawnSync(
        process.execPath,
        [
          vitest,
          'run',
          ...(quiet ? [] : ['--reporter=default']),
          '--reporter=json',
          `--outputFile.json=${output}`,
          ...group,
        ],
        {
          cwd: root,
          stdio: quiet ? 'ignore' : 'inherit',
          timeout: quiet ? Math.max(1, deadline - Date.now()) : undefined,
          windowsHide: true,
        },
      );
      if (status === null || !existsSync(output)) return null;
      const report = JSON.parse(readFileSync(output, 'utf8')) as VitestReport;
      if (status !== 0 && report.testResults.length === 0) return null;
      const failed = listFailures(root, report);
      if (status !== 0 && failed.length === 0) {
        failed.push(`vitest found an error outside the tests (exit ${status})`);
      }
      failures.push(...failed);
    }
    return { failures };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
