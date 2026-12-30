/**
 * @fileoverview Tests the coverage report.
 *
 * @module tests/unit/scripts/metadata/golden/coverageCommand.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { formatCoverage, run } from '@scripts/metadata/golden/coverageCommand';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => vi.restoreAllMocks());

describe('formatCoverage', () => {
  it('prints counts, common unparsed shapes and rare clause shapes', () => {
    const report = formatCoverage({
      kinds: { spell: { parsed: 4, unparsed: 2 } },
      rules: { save: 4 },
      unparsed: [{ shape: 'if …', count: 2, places: ['a:1', 'a:2'] }],
      clauses: [
        { shape: 'save + stat', count: 1, places: ['a:3'] },
        { shape: 'save + dc + stat', count: 3, places: ['a:4', 'a:5', 'a:6'] },
      ],
    });
    expect(report).toMatch(/spell\s+4\s+2/);
    expect(report).toContain('if …  (a:1)');
    expect(report).toContain('save + stat  (a:3)');
    expect(report).not.toContain('save + dc + stat');
  });
});

describe('coverage command', () => {
  it('reads the named files', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'coverage-'));
    const file = path.join(root, 'a.spell.mdx');
    await writeFile(file, 'Targets save DEX or fall.\n');
    const write = vi.spyOn(process.stdout, 'write').mockReturnValue(true);
    await run([file]);
    expect(String(write.mock.calls[0][0])).toMatch(/spell\s+1\s+0/);
    await rm(root, { recursive: true, force: true });
  });
});
