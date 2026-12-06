/**
 * @fileoverview Tests for the `paw sync` runner used by `ik setup`.
 *
 * @module tests/unit/scripts/multirepo/pawSync.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { describe, expect, it } from 'vitest';
import {
  PAW_MISSING,
  lookupCommand,
  nodeRunner,
  runPawSync,
  type ProcessOutcome,
  type ProcessRunner,
} from '../../../../scripts/multirepo/pawSync';

/**
 * One recorded call to a fake runner.
 *
 * @interface RecordedCall
 * @property {string} command - Executable name.
 * @property {string[]} args - Arguments passed.
 * @property {string} cwd - Working directory.
 */
interface RecordedCall {
  command: string;
  args: string[];
  cwd: string;
}

/**
 * Builds a successful process outcome with optional output.
 *
 * @param {Partial<ProcessOutcome>} [overrides] - Fields replacing the defaults.
 * @returns {ProcessOutcome} Outcome with status 0 unless overridden.
 */
const outcome = (overrides: Partial<ProcessOutcome> = {}): ProcessOutcome => ({
  status: 0,
  stdout: '',
  stderr: '',
  ...overrides,
});

/**
 * Builds a fake runner that answers the PATH lookup and `paw sync` separately.
 *
 * @param {ProcessOutcome} lookup - Outcome returned for the PATH lookup.
 * @param {ProcessOutcome} sync - Outcome returned for `paw sync`.
 * @returns {{ run: ProcessRunner; calls: RecordedCall[] }} Runner and its call log.
 */
const fakeRunner = (
  lookup: ProcessOutcome,
  sync: ProcessOutcome,
): { run: ProcessRunner; calls: RecordedCall[] } => {
  const calls: RecordedCall[] = [];
  const run: ProcessRunner = (command, args, cwd) => {
    calls.push({ command, args, cwd });
    return command === 'paw' ? sync : lookup;
  };
  return { run, calls };
};

describe('lookupCommand', () => {
  it('uses where on Windows', () => {
    expect(lookupCommand('win32')).toBe('where');
  });

  it('uses which elsewhere', () => {
    expect(lookupCommand('linux')).toBe('which');
    expect(lookupCommand('darwin')).toBe('which');
  });
});

describe('runPawSync', () => {
  it('looks up paw, then runs paw sync in the repo root', () => {
    const { run, calls } = fakeRunner(outcome(), outcome());
    expect(runPawSync('/repo', run, 'linux')).toBeNull();
    expect(calls).toEqual([
      { command: 'which', args: ['paw'], cwd: '/repo' },
      { command: 'paw', args: ['sync'], cwd: '/repo' },
    ]);
  });

  it('skips with the install hint when paw is not on PATH', () => {
    const { run, calls } = fakeRunner(outcome({ status: 1 }), outcome());
    expect(runPawSync('/repo', run, 'win32')).toBe(PAW_MISSING);
    expect(calls).toEqual([{ command: 'where', args: ['paw'], cwd: '/repo' }]);
  });

  it('skips when the PATH lookup cannot start', () => {
    const { run } = fakeRunner(
      outcome({ status: null, error: new Error('spawn which ENOENT') }),
      outcome(),
    );
    expect(runPawSync('/repo', run, 'linux')).toBe(PAW_MISSING);
  });

  it('reports a spawn failure of paw sync', () => {
    const { run } = fakeRunner(
      outcome(),
      outcome({ status: null, error: new Error('spawn paw EACCES') }),
    );
    expect(runPawSync('/repo', run, 'linux')).toBe(
      'paw sync could not start: spawn paw EACCES',
    );
  });

  it('reports the exit status and last output line of a failed sync', () => {
    const { run } = fakeRunner(
      outcome(),
      outcome({
        status: 1,
        stdout: 'sync: /repo\n  refused: config unreadable\n',
      }),
    );
    expect(runPawSync('/repo', run, 'linux')).toBe(
      'paw sync exited with status 1: refused: config unreadable',
    );
  });

  it('prefers stderr over stdout for the failure detail', () => {
    const { run } = fakeRunner(
      outcome(),
      outcome({
        status: 1,
        stdout: 'sync: /repo\n',
        stderr: 'error: not inside a git repository\n',
      }),
    );
    expect(runPawSync('/repo', run, 'linux')).toBe(
      'paw sync exited with status 1: error: not inside a git repository',
    );
  });

  it('reports the exit status alone when the sync printed nothing', () => {
    const { run } = fakeRunner(outcome(), outcome({ status: null }));
    expect(runPawSync('/repo', run, 'linux')).toBe(
      'paw sync exited with status null',
    );
  });
});

describe('nodeRunner', () => {
  it('captures the output of a real process', () => {
    const result = nodeRunner('node', ['-p', '6*7'], process.cwd());
    expect(result.status).toBe(0);
    expect(result.stdout.trim()).toBe('42');
    expect(result.error).toBeUndefined();
  });

  it('captures the exit status of a real process', () => {
    const result = nodeRunner('node', ['-e', 'process.exit(3)'], process.cwd());
    expect(result.status).toBe(3);
  });
});
