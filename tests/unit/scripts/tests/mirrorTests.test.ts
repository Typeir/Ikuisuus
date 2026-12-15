/**
 * @fileoverview Tests for the mirror test plan and the stop decision.
 *
 * @module tests/unit/scripts/tests/mirrorTests.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { describe, expect, it, vi } from 'vitest';
import {
  checkStop,
  planMirrors,
  type HookDeps,
  type MirrorState,
} from '../../../scripts/mirrorTests';

const SOURCE = 'src/lib/a.ts';
const TEST = 'tests/unit/src/lib/a.test.ts';

/**
 * Builds dependencies with one changed source file and an in-memory state.
 *
 * @param {Partial<HookDeps>} [overrides] - Parts to replace
 * @returns {HookDeps} Dependencies
 */
function makeDeps(overrides: Partial<HookDeps> = {}): HookDeps {
  let state: MirrorState | null = null;
  return {
    changed: () => [SOURCE],
    exists: () => true,
    hash: () => 'tree-1',
    run: vi.fn(() => ({ failures: [] })),
    load: () => state,
    save: (next) => {
      state = next;
    },
    ...overrides,
  };
}

describe('planMirrors', () => {
  const disk = new Set([
    SOURCE,
    TEST,
    'tests/integration/src/lib/a.test.ts',
    'src/lib/b.ts',
    'src/lib/index.ts',
    'scripts/c.ts',
    'tests/unit/scripts/c.test.ts',
    'scripts/d.ts',
    'README.md',
  ]);
  const plan = (...files: string[]) =>
    planMirrors(files, (file) => disk.has(file));

  it('runs every mirror of a changed source file once', () => {
    expect(plan(SOURCE, TEST)).toEqual({
      tests: ['tests/integration/src/lib/a.test.ts', TEST],
      missing: [],
    });
  });

  it('reports a required mirror that is missing', () => {
    expect(plan('src/lib/b.ts')).toEqual({
      tests: [],
      missing: ['src/lib/b.ts'],
    });
  });

  it('runs an optional mirror and does not ask for one', () => {
    expect(plan('scripts/c.ts', 'scripts/d.ts', 'src/lib/index.ts')).toEqual({
      tests: ['tests/unit/scripts/c.test.ts'],
      missing: [],
    });
  });

  it('ignores deleted files and other types', () => {
    expect(plan('src/lib/gone.ts', 'README.md')).toEqual({
      tests: [],
      missing: [],
    });
  });
});

describe('checkStop', () => {
  it('lets the agent stop on a pass', () => {
    const deps = makeDeps();
    expect(checkStop({}, deps)).toBeNull();
    expect(deps.run).toHaveBeenCalledTimes(1);
  });

  it('does nothing without a relevant change', () => {
    const deps = makeDeps({ changed: () => ['README.md'], hash: vi.fn() });
    expect(checkStop({}, deps)).toBeNull();
    expect(deps.hash).not.toHaveBeenCalled();
    expect(deps.run).not.toHaveBeenCalled();
  });

  it('blocks a failure once per state', () => {
    const deps = makeDeps({ run: vi.fn(() => ({ failures: ['a > b'] })) });
    expect(checkStop({}, deps)).toContain('- a > b');
    expect(checkStop({ stop_hook_active: true }, deps)).toBeNull();
    expect(checkStop({}, deps)).toBeNull();
    expect(deps.run).toHaveBeenCalledTimes(1);
  });

  it('runs again after a change, and gives up after five blocks in a row', () => {
    let tree = 0;
    const deps = makeDeps({
      hash: () => `tree-${(tree += 1)}`,
      run: () => ({ failures: ['a > b'] }),
    });
    expect(checkStop({}, deps)).not.toBeNull();
    for (let i = 0; i < 4; i += 1) {
      expect(checkStop({ stop_hook_active: true }, deps)).not.toBeNull();
    }
    expect(checkStop({ stop_hook_active: true }, deps)).toBeNull();
    expect(checkStop({ stop_hook_active: false }, deps)).not.toBeNull();
  });

  it('runs only the tests whose own files changed since their last pass', () => {
    const other = 'tests/integration/src/lib/slow.test.ts';
    const content: Record<string, number> = { [SOURCE]: 1, [other]: 1 };
    const run = vi.fn((_tests: string[]) => ({ failures: [] as string[] }));
    const deps = makeDeps({
      changed: () => [SOURCE, other],
      exists: (file) => [SOURCE, TEST, other].includes(file),
      hash: (files) => files.map((file) => content[file] ?? 0).join(),
      run,
    });
    checkStop({}, deps);
    expect(run).toHaveBeenLastCalledWith([other, TEST]);
    content[SOURCE] = 2;
    checkStop({}, deps);
    expect(run).toHaveBeenLastCalledWith([TEST]);
  });

  it('runs a failed test again, and every test after an unnamed failure', () => {
    const other = 'tests/unit/src/lib/b.test.ts';
    let tree = 0;
    const failures = ['vitest found an error outside the tests (exit 1)'];
    const run = vi.fn((_tests: string[]) => ({ failures: [...failures] }));
    const deps = makeDeps({
      changed: () => [TEST, other],
      hash: (files) => (files.length > 1 ? `tree-${(tree += 1)}` : files[0]),
      run,
    });
    checkStop({}, deps);
    failures[0] = `${TEST} > fails`;
    checkStop({}, deps);
    expect(run).toHaveBeenLastCalledWith([TEST, other]);
    checkStop({}, deps);
    expect(run).toHaveBeenLastCalledWith([TEST]);
  });

  it('blocks a missing mirror without running vitest', () => {
    const deps = makeDeps({ exists: (file) => file === SOURCE });
    expect(checkStop({}, deps)).toContain(
      `${SOURCE} has no test; expected ${TEST}`,
    );
    expect(deps.run).not.toHaveBeenCalled();
  });

  it('does not block or remember when vitest is broken', () => {
    const save = vi.fn();
    expect(checkStop({}, makeDeps({ run: () => null, save }))).toBeNull();
    expect(save).not.toHaveBeenCalled();
  });

  it('does not block when the state cannot be saved', () => {
    const deps = makeDeps({
      run: () => ({ failures: ['a > b'] }),
      save: () => {
        throw new Error('read-only');
      },
    });
    expect(() => checkStop({}, deps)).toThrow('read-only');
  });

  it('waits for background agents, not for background shells', () => {
    const deps = makeDeps();
    checkStop({ background_tasks: [{ type: 'subagent' }] }, deps);
    expect(deps.run).not.toHaveBeenCalled();
    checkStop({ background_tasks: [{ type: 'shell' }] }, deps);
    expect(deps.run).toHaveBeenCalledTimes(1);
  });

  it('keeps a long list short', () => {
    const failures = Array.from({ length: 12 }, (_, i) => `test ${i}`);
    const reason = checkStop({}, makeDeps({ run: () => ({ failures }) }));
    expect(reason).toContain('- test 9');
    expect(reason).not.toContain('- test 10');
    expect(reason).toContain('- and 2 more');
  });
});
