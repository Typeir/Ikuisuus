/**
 * @fileoverview Runs `paw sync` through the PAW CLI on PATH, or skips when PAW is not installed.
 *
 * @module scripts/multirepo/pawSync
 * @author Typeir
 *
 * @version 1.0.0
 * @since 2026-12-06
 * @deprecated A Glaux TUI over Google `repo` or another multirepo manager replaces the in-house `ik`.
 * @todo Replace `ik` with a Glaux TUI over Google `repo` or another multirepo manager.
 */

import { spawnSync } from 'node:child_process';
import { platform } from 'node:os';

/**
 * Exit status, captured output and spawn error of one finished process.
 *
 * @interface ProcessOutcome
 * @property {number | null} status - Exit code, or null when the process did not exit.
 * @property {string} stdout - Captured standard output.
 * @property {string} stderr - Captured standard error.
 * @property {Error} [error] - Spawn failure, present when the process could not start.
 */
export interface ProcessOutcome {
  status: number | null;
  stdout: string;
  stderr: string;
  error?: Error;
}

/**
 * Runs one command synchronously in a working directory.
 *
 * @param {string} command - Executable name resolved from PATH.
 * @param {string[]} args - Arguments passed to the command.
 * @param {string} cwd - Working directory.
 * @returns {ProcessOutcome} Outcome of the finished process.
 */
export type ProcessRunner = (
  command: string,
  args: string[],
  cwd: string,
) => ProcessOutcome;

/** Upper bound for one PAW process, in milliseconds. */
const PAW_TIMEOUT_MS = 30000;

/** Skip message shown when no `paw` executable is on PATH. */
export const PAW_MISSING =
  'PAW CLI not on PATH; skipped. Install it from github.com/Typeir/paw (`paw-setup path`), then run `paw sync`.';

/**
 * Runs a command through `spawnSync`, using a shell on Windows so `.cmd` shims resolve.
 *
 * @param {string} command - Executable name resolved from PATH.
 * @param {string[]} args - Fixed arguments passed to the command.
 * @param {string} cwd - Working directory.
 * @returns {ProcessOutcome} Outcome of the finished process.
 */
export function nodeRunner(
  command: string,
  args: string[],
  cwd: string,
): ProcessOutcome {
  const result = spawnSync(command, args, {
    cwd,
    encoding: 'utf8',
    stdio: 'pipe',
    shell: platform() === 'win32',
    timeout: PAW_TIMEOUT_MS,
  });
  return {
    status: result.status,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
    error: result.error,
  };
}

/**
 * Returns the PATH lookup command for the current platform.
 *
 * @param {NodeJS.Platform} os - Platform identifier.
 * @returns {string} `where` on Windows, `which` elsewhere.
 */
export function lookupCommand(os: NodeJS.Platform): string {
  return os === 'win32' ? 'where' : 'which';
}

/**
 * Returns the last non-empty line of process output.
 *
 * @param {ProcessOutcome} outcome - Finished process.
 * @returns {string} Last stderr line, else last stdout line, else an empty string.
 */
function lastLine(outcome: ProcessOutcome): string {
  const lines = `${outcome.stdout}\n${outcome.stderr}`
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  return lines.at(-1) ?? '';
}

/**
 * Runs `paw sync` in the repo root through the PAW CLI on PATH.
 *
 * @param {string} repoRoot - Absolute path to the main repo root.
 * @param {ProcessRunner} [run] - Process runner; defaults to {@link nodeRunner}.
 * @param {NodeJS.Platform} [os] - Platform identifier; defaults to the host platform.
 * @returns {string | null} Warning message when skipped or failed, null on success.
 */
export function runPawSync(
  repoRoot: string,
  run: ProcessRunner = nodeRunner,
  os: NodeJS.Platform = platform(),
): string | null {
  const lookup = run(lookupCommand(os), ['paw'], repoRoot);
  if (lookup.error !== undefined || lookup.status !== 0) {
    return PAW_MISSING;
  }
  const sync = run('paw', ['sync'], repoRoot);
  if (sync.error !== undefined) {
    return `paw sync could not start: ${sync.error.message}`;
  }
  if (sync.status !== 0) {
    const detail = lastLine(sync);
    return `paw sync exited with status ${String(sync.status)}${detail ? `: ${detail}` : ''}`;
  }
  return null;
}
