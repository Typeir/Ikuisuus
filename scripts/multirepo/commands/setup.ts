/**
 * @fileoverview `ik setup` — one-shot bootstrap for a fresh clone.
 *
 * @module scripts/multirepo/commands/setup
 * @author Typeir
 *
 * @version 1.0.0
 * @since 2026-04-21
 * @deprecated A Glaux TUI over Google `repo` or another multirepo manager replaces the in-house `ik`.
 * @todo Replace `ik` with a Glaux TUI over Google `repo` or another multirepo manager.
 */

import { log, spinner } from '@clack/prompts';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir, platform } from 'node:os';
import { resolve } from 'node:path';

import { REPO_STEPS } from '../../bootstrap/repoSteps';
import type { CommandMeta } from '../../utils/cli-loader';
import { MAIN_REPO } from '../constants';
import { attachContentToBranch } from '../git';
import { describeMachineContamination, splitPath } from '../pathContamination';
import { main as installContentHooks } from '../setup-hooks';

/** Command metadata for the fs-based loader. */
export const meta: CommandMeta = {
  name: 'setup',
  description: 'Bootstrap a fresh clone (PATH shim, hooks, submodule, PAW)',
};

/** Sentinel markers that delimit ik-managed blocks in rc files. */
const BEGIN_MARK = '# >>> ik managed block >>>';
const END_MARK = '# <<< ik managed block <<<';

/**
 * Builds the POSIX shell function block that exposes `ik` on the PATH.
 * @param {string} repoRoot - Absolute path to the main repo root.
 * @returns {string} Multi-line shell snippet with sentinels.
 */
function buildPosixBlock(repoRoot: string): string {
  const body = `ik() {\n  npx tsx --tsconfig "${repoRoot}/tsconfig.scripts.json" "${repoRoot}/scripts/multirepo/ik.ts" "$@"\n}`;
  return `${BEGIN_MARK}\n${body}\n${END_MARK}`;
}

/**
 * Writes or replaces the ik-managed block in a single rc file.
 * @param {string} rcPath - Absolute path to the rc file.
 * @param {string} block - Pre-formatted block including sentinels.
 * @returns {boolean} `true` when the file was modified.
 */
function upsertRcBlock(rcPath: string, block: string): boolean {
  try {
    const existing = existsSync(rcPath) ? readFileSync(rcPath, 'utf8') : '';
    const pattern = new RegExp(
      `${BEGIN_MARK.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')}[\\s\\S]*?${END_MARK.replace(
        /[-/\\^$*+?.()|[\]{}]/g,
        '\\$&',
      )}`,
      'g',
    );
    const next = pattern.test(existing)
      ? existing.replace(pattern, block)
      : `${existing.replace(/\n*$/, '\n\n')}${block}\n`;
    if (next === existing) {
      return false;
    }
    writeFileSync(rcPath, next, { encoding: 'utf8' });
    return true;
  } catch {
    return false;
  }
}

/**
 * Installs the `ik` shim on POSIX systems by inserting a shell function into
 * `~/.bashrc`
 * @param {string} repoRoot - Absolute path to the main repo root.
 * @returns {string | null} Error message if all files missing, null otherwise.
 */
function installPosixShim(repoRoot: string): string | null {
  const home = homedir();
  const block = buildPosixBlock(repoRoot);
  const candidates = ['.bashrc', '.bash_profile', '.zshrc', '.profile'];
  let found = false;
  for (const name of candidates) {
    const path = resolve(home, name);
    if (!existsSync(path)) {
      continue;
    }
    found = true;
    upsertRcBlock(path, block);
  }
  if (!found) {
    return `No shell rc files found (.bashrc, .bash_profile, .zshrc, .profile)`;
  }
  return null;
}

/**
 * Installs the `ik` shim on Windows by writing `%USERPROFILE%\.ik\ik.cmd` and
 * prepending that folder to the user PATH.
 *
 * @param {string} repoRoot - Absolute path to the main repo root.
 * @returns {string | null} Error message if failed, null otherwise.
 */
function installWindowsShim(repoRoot: string): string | null {
  const ikDir = resolve(homedir(), '.ik');
  mkdirSync(ikDir, { recursive: true });

  const cmdPath = resolve(ikDir, 'ik.cmd');
  const cmdBody = `@echo off\r\nnpx tsx --tsconfig "${repoRoot}\\tsconfig.scripts.json" "${repoRoot}\\scripts\\multirepo\\ik.ts" %*\r\n`;
  writeFileSync(cmdPath, cmdBody, { encoding: 'utf8' });

  const readPath = (scope: 'User' | 'Machine') =>
    spawnSync(
      'powershell',
      [
        '-NoProfile',
        '-Command',
        `[Environment]::GetEnvironmentVariable("PATH","${scope}")`,
      ],
      { encoding: 'utf8', stdio: 'pipe' },
    );

  const read = readPath('User');
  if (read.status !== 0) {
    return `Could not read the user PATH. Add "${ikDir}" to PATH manually.`;
  }

  const entries = splitPath(read.stdout ?? '');
  if (entries.some((entry) => entry.toLowerCase() === ikDir.toLowerCase())) {
    return null;
  }

  const machine = readPath('Machine');
  if (machine.status !== 0) {
    return `Could not read the machine PATH to check the user PATH for copied entries. Add "${ikDir}" to PATH manually.`;
  }

  const contamination = describeMachineContamination(
    entries,
    splitPath(machine.stdout ?? ''),
  );
  if (contamination) {
    return `${contamination} Writing to it would preserve the damage, so nothing was changed. Add "${ikDir}" to PATH manually, and remove the machine-scope entries from your user PATH.`;
  }

  const write = spawnSync(
    'powershell',
    [
      '-NoProfile',
      '-Command',
      '[Environment]::SetEnvironmentVariable("PATH", $env:IK_NEXT_PATH, "User")',
    ],
    {
      stdio: 'pipe',
      env: { ...process.env, IK_NEXT_PATH: [ikDir, ...entries].join(';') },
    },
  );
  if (write.status !== 0) {
    const stderr = write.stderr?.toString() ?? 'unknown error';
    return `PATH update failed: ${stderr.trim()}. Add "${ikDir}" to PATH manually.`;
  }
  return null;
}

/**
 * Configures the content submodule to merge upstream changes rather than
 * detach HEAD on `git submodule update`.
 * @param {string} repoRoot - Absolute path to the main repo root.
 * @returns {void}
 */
function configureSubmodule(repoRoot: string): void {
  spawnSync(
    'git',
    ['-C', repoRoot, 'config', 'submodule.src/content.update', 'merge'],
    { stdio: 'pipe' },
  );
}

/**
 * Initializes and updates all submodules.
 * @param {string} repoRoot - Absolute path to the main repo root.
 * @returns {void}
 */
function initializeSubmodules(repoRoot: string): void {
  spawnSync('git', ['-C', repoRoot, 'submodule', 'init'], { stdio: 'pipe' });
  spawnSync(
    'git',
    ['-C', repoRoot, 'submodule', 'update', '--init', '--recursive'],
    { stdio: 'pipe' },
  );
}

/**
 * Runs the full setup flow.
 * @param {string[]} _args - Ignored; accepted for CliCommand signature.
 * @returns {Promise<void>}
 */
export async function run(_args: string[]): Promise<void> {
  const s = spinner();
  const repoRoot = MAIN_REPO;

  s.start('Installing ik PATH shim');
  const windowsErr =
    platform() === 'win32' ? installWindowsShim(repoRoot) : null;
  const posixErr = installPosixShim(repoRoot);
  if (windowsErr || posixErr) {
    s.stop('PATH shim installed (with warnings)');
    if (windowsErr) log.error(windowsErr);
    if (posixErr) log.error(posixErr);
  } else {
    s.stop('PATH shim installed');
  }

  s.start('Configuring content submodule');
  configureSubmodule(repoRoot);
  s.stop('Submodule configured (merge on update)');

  s.start('Initializing submodules');
  initializeSubmodules(repoRoot);
  s.stop('Submodules initialized');

  attachContentToBranch();

  s.start('Installing content-repo git hooks');
  let hookErr: string | null = null;
  try {
    const originalLog = console.log;
    const originalError = console.error;
    const originalWrite = process.stdout.write.bind(process.stdout);
    const stderrWrite = process.stderr.write.bind(process.stderr);

    console.log = () => {};
    console.error = () => {};
    process.stdout.write = () => true;
    process.stderr.write = () => true;

    try {
      await installContentHooks();
    } finally {
      console.log = originalLog;
      console.error = originalError;
      process.stdout.write = originalWrite;
      process.stderr.write = stderrWrite;
    }

    s.stop('Content hooks installed');
  } catch (error) {
    hookErr = String(error);
    s.stop('Content hooks skipped');
    log.error(hookErr);
  }

  for (const step of REPO_STEPS) {
    s.start(step.done);
    const warning = step.run(repoRoot);
    s.stop(warning ? `${step.done} (with warnings)` : step.done);
    if (warning) log.error(warning);
  }

  log.success('ik setup complete — open a new shell and run `ik help`.');
}
