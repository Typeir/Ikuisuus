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
  });

  it('lets a forced run through in CI', () => {
    expect(shouldSkip({ CI: '1', PAW_FORCE_POSTINSTALL: '1' })).toBe(false);
  });
});

describe('bootstrap', () => {
  it('does not sync when skipped', () => {
    const sync = vi.fn(() => null);
    expect(bootstrap({ PAW_SKIP_POSTINSTALL: '1' }, sync)).toContain('skipped');
    expect(sync).not.toHaveBeenCalled();
  });

  it('syncs the repository root', () => {
    const sync = vi.fn((_repoRoot: string) => null);
    expect(bootstrap({}, sync)).toBe('[postinstall] PAW synced.');
    const [root] = sync.mock.calls[0];
    expect(existsSync(join(root, 'package.json'))).toBe(true);
  });

  it('reports a sync warning without throwing', () => {
    expect(bootstrap({}, () => 'paw sync exited with status 1')).toBe(
      '[postinstall] paw sync exited with status 1',
    );
  });
});
