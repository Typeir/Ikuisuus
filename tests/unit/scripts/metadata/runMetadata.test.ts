/**
 * @fileoverview Tests the metadata commands as the shell runs them.
 *
 * @module tests/unit/scripts/metadata/runMetadata.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { MetadataOrchestrator } from '@scripts/metadata/generateMetadata';
import { spawnSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const TRINKETS = 'src/content/en/items/trinkets';
const TIMEOUT = 60_000;

let project = '';

/**
 * Runs `generate-metadata` in the test project with one trinket.
 *
 * @param {string} source - Trinket source
 * @returns {Promise<{ status: number | null; output: string }>} Exit code and output
 */
async function generate(
  source: string,
): Promise<{ status: number | null; output: string }> {
  await writeFile(path.join(project, TRINKETS, 'test.trinket.mdx'), source);
  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    [path.join(project, '.mdx-plugins', 'run.mjs')],
    { cwd: project, encoding: 'utf8' },
  );
  return { status, output: `${stdout}${stderr}` };
}

beforeAll(async () => {
  await mkdir(path.join(ROOT, '.mdx-plugins'), { recursive: true });
  project = await mkdtemp(path.join(ROOT, '.mdx-plugins', 'test-'));
  await mkdir(path.join(project, TRINKETS), { recursive: true });
  await mkdir(path.join(project, 'scripts/core'), { recursive: true });
  await cp(
    path.join(ROOT, 'scripts/core/shared-data.json'),
    path.join(project, 'scripts/core/shared-data.json'),
  );
  const { build } = await import('esbuild');
  await build({
    stdin: {
      contents:
        "import { run } from './scripts/metadata/generateMetadata'; await run(['--trinkets', '--materials']);",
      resolveDir: ROOT,
      loader: 'ts',
    },
    outfile: path.join(project, '.mdx-plugins', 'run.mjs'),
    bundle: true,
    format: 'esm',
    platform: 'node',
    packages: 'external',
    tsconfig: path.join(ROOT, 'tsconfig.scripts.json'),
    logLevel: 'silent',
  });
}, TIMEOUT);

afterAll(() => rm(project, { recursive: true, force: true }));

describe('generate-metadata', () => {
  it(
    'writes a good file, skips an absent directory and exits zero',
    async () => {
      const { status, output } = await generate(
        '# Pot\n\n<Trinket category="Gear">\n\nA pot.\n\n</Trinket>\n',
      );
      expect(output).toContain('Skipped materials');
      expect(status).toBe(0);
    },
    TIMEOUT,
  );

  it(
    'exits non-zero for a file that does not compile',
    async () => {
      const { status, output } = await generate('# Pot\n\n<Trinket>\n\nA pot.\n');
      expect(output).toMatch(/test\.trinket\.mdx:\d+ /);
      expect(status).toBe(1);
    },
    TIMEOUT,
  );

  it(
    'exits non-zero for an unknown slot',
    async () => {
      const { status, output } = await generate(
        '# Pot\n\n<Trinket\n  colour="red">\n\nA pot.\n\n</Trinket>\n',
      );
      expect(output).toContain('test.trinket.mdx:4 <Trinket> has no slot "colour"');
      expect(status).toBe(1);
    },
    TIMEOUT,
  );

  it(
    'exits non-zero for a slot element the component does not have',
    async () => {
      const { status, output } = await generate(
        '# Pot\n\n<Trinket>\n\n<Duration>5</Duration>\n\nA pot.\n\n</Trinket>\n',
      );
      expect(output).toContain('test.trinket.mdx:5 <Duration> is a slot');
      expect(status).toBe(1);
    },
    TIMEOUT,
  );
});

describe('MetadataOrchestrator', () => {
  it.each([[['--trinkts']], [['trinkets']], [['--file']], [['--file', '--spells']]])(
    'refuses %j',
    (args) => {
      expect(() => MetadataOrchestrator.parseArgs(args)).toThrow();
    },
  );

  it('reads types in either number, and none as all', () => {
    expect(
      MetadataOrchestrator.parseArgs(['--spell', '--lore', '--file', 'a.mdx']),
    ).toEqual(['spells', 'world']);
    expect(MetadataOrchestrator.parseArgs(['--persist'])).toBeNull();
  });

  it('refuses a file name no type has', async () => {
    await expect(
      new MetadataOrchestrator().generate(['trinkets'], {
        fileFilter: 'no-such.trinket.mdx',
      }),
    ).rejects.toThrow('No file "no-such.trinket.mdx"');
  });

  it('refuses an empty directory of a type that must have files', async () => {
    const contentDir = path.join(project, 'empty');
    await mkdir(contentDir);
    await expect(
      new MetadataOrchestrator().runSpecificGenerator('spells', { contentDir }),
    ).rejects.toThrow('has no file of the type');
  });
});
