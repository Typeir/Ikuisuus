/**
 * @fileoverview Tests the printed findings and the exit code.
 *
 * @module tests/unit/scripts/metadata/golden/consistencyCommand.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import {
  formatFinding,
  run,
} from '@scripts/metadata/golden/consistencyCommand';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let root = '';
let exitCode: typeof process.exitCode;

beforeEach(async () => {
  exitCode = process.exitCode;
  process.exitCode = undefined;
  root = await mkdtemp(path.join(tmpdir(), 'consistency-'));
});

afterEach(async () => {
  process.exitCode = exitCode;
  vi.restoreAllMocks();
  await rm(root, { recursive: true, force: true });
});

/**
 * Runs the command on one file.
 *
 * @param {string} source - MDX source
 * @returns {Promise<{ output: string; code: typeof process.exitCode; after: string }>} Output, exit code and the file after the run
 */
async function check(source: string): Promise<{
  output: string;
  code: typeof process.exitCode;
  after: string;
}> {
  const file = path.join(root, 'a.spell.mdx');
  await writeFile(file, source);
  const write = vi.spyOn(process.stdout, 'write').mockReturnValue(true);
  await run([file]);
  return {
    output: write.mock.calls.map(([text]) => String(text)).join(''),
    code: process.exitCode,
    after: await readFile(file, 'utf8'),
  };
}

describe('formatFinding', () => {
  it('prints file, line, text, pattern and reason', () => {
    expect(
      formatFinding('a.mdx', '  - Text  ', {
        miss: 'cut-off',
        line: 3,
        pattern: 'P',
        reason: 'R',
      }),
    ).toBe('a.mdx:3 [cut-off] R\n  text:    - Text\n  pattern: P');
  });
});

describe('consistency command', () => {
  it('fails with a finding and leaves the file as it is', async () => {
    const source = 'Targets save CON, halving [% 5d10 %].\n';
    const { output, code, after } = await check(source);
    expect(output).toContain('a.spell.mdx:1 [typeless-damage]');
    expect(output).toContain('text:    Targets save CON, halving [% 5d10 %].');
    expect(output).toContain('1 findings in 1 files');
    expect(code).toBe(1);
    expect(after).toBe(source);
  });

  it('passes without findings', async () => {
    const { output, code } = await check('Targets save CON or fall.\n');
    expect(output).toBe('0 findings in 1 files\n');
    expect(code).toBeUndefined();
  });
});
