/**
 * @fileoverview Tests the store of compiled pages.
 *
 * @module tests/unit/src/modules/library/infrastructure/compile/pageStore.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import {
  loadCompiledPage,
  storeCompiledPage,
} from '@/modules/library/infrastructure/compile/pageStore';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let project = '';

beforeEach(async () => {
  project = await mkdtemp(path.join(tmpdir(), 'pages-'));
  vi.spyOn(process, 'cwd').mockReturnValue(project);
});

afterEach(async () => {
  vi.restoreAllMocks();
  await rm(project, { recursive: true, force: true });
});

describe('pageStore', () => {
  it('gives back the page of the same source', async () => {
    await storeCompiledPage('# A', 'en', 'code');
    await expect(loadCompiledPage('# A', 'en')).resolves.toBe('code');
  });

  it('finds nothing for a changed source or another locale', async () => {
    await storeCompiledPage('# A', 'en', 'code');
    await expect(loadCompiledPage('# B', 'en')).resolves.toBeNull();
    await expect(loadCompiledPage('# A', 'fi')).resolves.toBeNull();
  });
});
