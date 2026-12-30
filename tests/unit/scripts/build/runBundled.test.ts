/**
 * @fileoverview Tests the bundling runner.
 *
 * @module tests/unit/scripts/build/runBundled.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { bundleScript, runBundled } from '@scripts/build/runBundled';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const DIRECTORY = path.resolve('.mdx-plugins/run-bundled-test');
const ENTRY = path.join(DIRECTORY, 'runBundledProbe.ts');
const RESULT = path.join(DIRECTORY, 'result.txt');

beforeAll(async () => {
  await mkdir(DIRECTORY, { recursive: true });
  await writeFile(
    ENTRY,
    `import { writeFile } from 'node:fs/promises';
export const run = (args: string[]): Promise<void> =>
  writeFile(${JSON.stringify(RESULT)}, args.join(' '));
`,
  );
});

afterAll(async () => {
  await rm(DIRECTORY, { recursive: true, force: true });
  await rm(path.resolve('.mdx-plugins/runBundledProbe.mjs'), { force: true });
});

describe('runBundled', () => {
  it('names the bundle after the script', async () => {
    await expect(bundleScript(ENTRY)).resolves.toBe(
      path.resolve('.mdx-plugins/runBundledProbe.mjs'),
    );
  });

  it('hands the arguments to the script', async () => {
    await runBundled(ENTRY, ['--one', 'two']);
    await expect(readFile(RESULT, 'utf8')).resolves.toBe('--one two');
  });
});
