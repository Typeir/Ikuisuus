/**
 * @fileoverview Tests for the pre-push hook, run by a real shell with stand-ins for npm and Git LFS.
 *
 * @module tests/unit/scripts/bootstrap/installPrePush.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { execFileSync, spawnSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  installPrePush,
  prePushHook,
} from '../../../../scripts/bootstrap/installPrePush';

/**
 * Time limit for tests that start other processes, which are slow on a busy machine.
 */
const PROCESS_TIMEOUT_MS = 30_000;

vi.setConfig({
  testTimeout: PROCESS_TIMEOUT_MS,
  hookTimeout: PROCESS_TIMEOUT_MS,
});

const ZERO = '0'.repeat(40);
const OID = '00a1'.padEnd(40, '5');
const PUSH = `refs/heads/x ${OID} refs/heads/x ${ZERO}\n`;
const DELETE = `(delete) ${ZERO} refs/heads/old ${OID}\n`;
const LFS =
  '#!/bin/sh\ncommand -v git-lfs >/dev/null 2>&1 || { exit 2; }\ngit lfs pre-push "$@"\n';

let root: string;

/**
 * Finds a POSIX shell, which on Windows comes with git.
 *
 * @returns {string} Command or absolute path.
 */
function shell(): string {
  if (process.platform !== 'win32') return 'sh';
  const exec = execFileSync('git', ['--exec-path'], { encoding: 'utf8' });
  return join(exec.trim(), '../../../usr/bin/sh.exe');
}

/**
 * Writes an executable stand-in that logs its arguments and stdin.
 *
 * @param {string} name - Command name.
 * @param {string} [fails] - Arguments it fails on.
 */
function fake(name: string, fails?: string): void {
  const file = join(root, 'bin', name);
  writeFileSync(
    file,
    `#!/bin/sh\necho "${name} $* [$(cat)] \${GIT_DIR-unset}" >> "$IK_LOG"\n[ "$*" != "${fails ?? 'never'}" ]\n`,
  );
  chmodSync(file, 0o755);
}

/**
 * Runs the installed hook.
 *
 * @param {string} stdin - Ref lines as git sends them.
 * @param {string} [fails] - npm arguments that fail.
 * @returns {{ status: number | null; log: string }} Exit code and the stand-ins' log.
 */
function push(
  stdin: string,
  fails?: string,
): { status: number | null; log: string } {
  fake('npm', fails);
  fake('git-lfs');
  const log = join(root, 'log');
  rmSync(log, { force: true });
  const result = spawnSync(
    shell(),
    [join(root, '.git/hooks/pre-push'), 'origin', 'url'],
    {
      cwd: root,
      input: stdin,
      encoding: 'utf8',
      windowsHide: true,
      env: {
        ...process.env,
        GIT_DIR: '.git',
        IK_LOG: log,
        PATH: `${join(root, 'bin')}${delimiter}${process.env.PATH}`,
      },
    },
  );
  return {
    status: result.status,
    log: existsSync(log) ? readFileSync(log, 'utf8') : '',
  };
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'ik-hook-'));
  mkdirSync(join(root, 'bin'));
  execFileSync('git', ['init', '-q'], { cwd: root });
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

describe('prePushHook', () => {
  it('keeps the Git LFS lines and repeats without change', () => {
    const hook = prePushHook(LFS);
    expect(hook).toContain('git lfs pre-push "$@"');
    expect(hook).toContain("'run health:check' test");
    expect(prePushHook(hook)).toBe(hook);
  });

  it('includes Git LFS when there is no hook yet', () => {
    const hook = prePushHook(null);
    expect(hook).toContain('git lfs pre-push "$@"');
    expect(prePushHook(hook)).toBe(hook);
  });

  it('refuses a hook with other commands', () => {
    expect(prePushHook(`${LFS}echo mine\n`)).toBeNull();
    expect(prePushHook('#!/usr/bin/env python\nprint(1)\n')).toBeNull();
  });
});

describe('installPrePush', () => {
  it('runs the checks without git variables, then gives Git LFS the refs', () => {
    expect(installPrePush(root)).toBeNull();
    const { status, log } = push(PUSH);
    expect(status).toBe(0);
    expect(log.split('\n')).toEqual([
      'npm run health:check [] unset',
      'npm test [] unset',
      `git-lfs pre-push origin url [${PUSH.trim()}] .git`,
      '',
    ]);
  });

  it('stops the push at the first check that fails', () => {
    installPrePush(root);
    const health = push(PUSH, 'run health:check');
    expect(health.status).toBe(1);
    expect(health.log).not.toContain('npm test');
    const suite = push(PUSH, 'test');
    expect(suite.status).toBe(1);
    expect(suite.log).not.toContain('git-lfs');
  });

  it('skips the checks when nothing but deletions is pushed', () => {
    installPrePush(root);
    expect(push(DELETE, 'test')).toMatchObject({ status: 0 });
    expect(push(DELETE, 'test').log).not.toContain('npm');
    expect(push('', 'test').log).not.toContain('npm');
    expect(push(DELETE + PUSH, 'test').status).toBe(1);
  });

  it('leaves a foreign hook alone', () => {
    const file = join(root, '.git/hooks/pre-push');
    mkdirSync(join(root, '.git/hooks'), { recursive: true });
    writeFileSync(file, '#!/bin/sh\necho mine\n');
    expect(installPrePush(root)).toContain('left alone');
    expect(readFileSync(file, 'utf8')).toBe('#!/bin/sh\necho mine\n');
  });

  it('does not write into a shared hooks folder', () => {
    const shared = join(root, 'shared');
    execFileSync('git', ['config', 'core.hooksPath', shared], { cwd: root });
    expect(installPrePush(root)).toContain('core.hooksPath');
    expect(existsSync(shared)).toBe(false);
  });

  it('skips a folder that is not a repository', () => {
    rmSync(join(root, '.git'), { recursive: true });
    expect(installPrePush(root)).toContain('not a git repository');
  });
});
