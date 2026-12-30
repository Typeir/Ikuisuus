/**
 * @fileoverview Tests the golden sidecar.
 *
 * @module tests/unit/scripts/metadata/golden/sidecar.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import {
  isGoldenOutput,
  writeGolden,
} from '@scripts/metadata/golden/sidecar';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('sidecar', () => {
  it('tells a golden output from a plain record', () => {
    expect(isGoldenOutput({ golden: {}, metadata: null })).toBe(true);
    expect(isGoldenOutput({ slug: 'a' })).toBe(false);
    expect(isGoldenOutput(null)).toBe(false);
  });

  it('writes beside the metadata file', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'sidecar-'));
    await writeGolden(path.join(directory, 'a.metadata.json'), { slug: 'a' });
    const text = await readFile(path.join(directory, 'a.golden.json'), 'utf8');
    expect(JSON.parse(text)).toEqual({ slug: 'a' });
    await rm(directory, { recursive: true, force: true });
  });
});
