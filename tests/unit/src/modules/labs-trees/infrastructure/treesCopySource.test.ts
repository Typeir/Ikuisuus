/**
 * @fileoverview Unit tests for the reader of the labs trees interface text.
 *
 * @module tests/unit/src/modules/labs-trees/infrastructure/treesCopySource.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-10
 */

import { mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  loadTreesCopy,
  TREES_COPY_FILE,
} from '@/modules/labs-trees/infrastructure/treesCopySource';

describe('loadTreesCopy', () => {
  it('reads the three sections from the labs trees folder', () => {
    const copy = loadTreesCopy();
    expect(Object.keys(copy)).toEqual(['vocation', 'points', 'spells']);
    expect(copy.points.budgets).toEqual(copy.vocation.budgets);
    expect(loadTreesCopy()).toBe(copy);
  });

  it('reads the file again only when it changed', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'trees-copy-'));
    const file = path.join(dir, TREES_COPY_FILE);
    writeFileSync(file, '{"points":{"none":"a"}}');
    utimesSync(file, new Date(1000), new Date(1000));
    const first = loadTreesCopy(dir);
    expect(first.points.none).toBe('a');
    expect(loadTreesCopy(dir)).toBe(first);
    writeFileSync(file, '{"points":{"none":"b"}}');
    utimesSync(file, new Date(2000), new Date(2000));
    expect(loadTreesCopy(dir).points.none).toBe('b');
    rmSync(dir, { recursive: true });
  });

  it('throws when the file is missing', () => {
    expect(() => loadTreesCopy(path.join(tmpdir(), 'no-trees-copy'))).toThrow();
  });
});
