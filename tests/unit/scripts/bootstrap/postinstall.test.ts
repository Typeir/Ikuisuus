/**
 * @fileoverview Tests for the postinstall bootstrap.
 *
 * @module tests/unit/scripts/bootstrap/postinstall.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  bootstrap,
  shouldSkip,
} from '../../../../scripts/bootstrap/postinstall';

describe('shouldSkip', () => {
  it('runs on a developer machine', () => {
    expect(shouldSkip({})).toBe(false);
  });

  it('skips on request and in CI', () => {
    expect(shouldSkip({ PAW_SKIP_POSTINSTALL: '1' })).toBe(true);
    expect(shouldSkip({ CI: '1' })).toBe(true);
    expect(shouldSkip({ CI: 'true' })).toBe(true);
  });

  it('lets a forced run through in CI', () => {
    expect(shouldSkip({ CI: '1', PAW_FORCE_POSTINSTALL: '1' })).toBe(false);
  });
});

describe('bootstrap', () => {
  it('runs no step when skipped', () => {
    const run = vi.fn(() => null);
    expect(
      bootstrap({ PAW_SKIP_POSTINSTALL: '1' }, [{ done: 'Done', run }]),
    ).toEqual(['[postinstall] skipped (CI or PAW_SKIP_POSTINSTALL=1).']);
    expect(run).not.toHaveBeenCalled();
  });

  it('runs each step on the repository root', () => {
    const run = vi.fn((_repoRoot: string) => null);
    expect(bootstrap({}, [{ done: 'Done', run }])).toEqual([
      '[postinstall] Done.',
    ]);
    const [root] = run.mock.calls[0];
    expect(existsSync(join(root, 'package.json'))).toBe(true);
  });

  it('reports a warning and goes on', () => {
    expect(
      bootstrap({}, [
        { done: 'First', run: () => 'first exited with status 1' },
        { done: 'Second', run: () => null },
      ]),
    ).toEqual([
      '[postinstall] first exited with status 1',
      '[postinstall] Second.',
    ]);
  });
});
