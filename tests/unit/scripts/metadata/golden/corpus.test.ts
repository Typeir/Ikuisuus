/**
 * @fileoverview Tests the file list of the checks.
 *
 * @module tests/unit/scripts/metadata/golden/corpus.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { corpusFiles, kindOfFile } from '@scripts/metadata/golden/corpus';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

let root = '';

beforeAll(async () => {
  root = (await mkdtemp(path.join(tmpdir(), 'corpus-'))).replace(/\\/g, '/');
  await mkdir(path.join(root, 'b'));
  await writeFile(path.join(root, 'b', 'one.spell.mdx'), '');
  await writeFile(path.join(root, 'a.mdx'), '');
  await writeFile(path.join(root, 'note.md'), '');
});

afterAll(() => rm(root, { recursive: true, force: true }));

describe('kindOfFile', () => {
  it.each([
    ['x/bless.spell.mdx', 'spell'],
    ['x/plato.sheet.mdx', 'monster'],
    ['x/main.mdx', 'page'],
  ])('reads %s as %s', (file, kind) => {
    expect(kindOfFile(file)).toBe(kind);
  });
});

describe('corpusFiles', () => {
  it('lists the MDX files of a directory by name', async () => {
    expect(await corpusFiles([root])).toEqual([
      `${root}/a.mdx`,
      `${root}/b/one.spell.mdx`,
    ]);
  });

  it('names a file once', async () => {
    const file = `${root}/a.mdx`;
    expect(await corpusFiles([file, root])).toHaveLength(2);
  });

  it('refuses a directory without MDX files', async () => {
    const empty = path.join(root, 'empty');
    await mkdir(empty);
    await expect(corpusFiles([empty])).rejects.toThrow('No MDX files in');
  });

  it('refuses a file that does not exist', async () => {
    await expect(corpusFiles([`${root}/none.mdx`])).rejects.toThrow('ENOENT');
  });
});
