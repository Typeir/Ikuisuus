/**
 * @fileoverview Tests the file reader of a kind.
 *
 * @module tests/unit/scripts/metadata/golden/goldenFile.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { goldenReader } from '@scripts/metadata/golden/goldenFile';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { SHARED_DATA } from './goldenFixture';

let directory = '';

beforeAll(async () => {
  directory = await mkdtemp(path.join(tmpdir(), 'golden-'));
});

afterAll(() => rm(directory, { recursive: true, force: true }));

describe('goldenReader', () => {
  it('gives the golden record and its projection', async () => {
    const file = path.join(directory, 'bolt.spell.mdx');
    await writeFile(file, '# Bolt\n\n<Spell level="1">\n\n</Spell>\n');
    const read = goldenReader('spell', ({ slug }) => slug.toUpperCase());
    await expect(read(file, SHARED_DATA)).resolves.toMatchObject({
      golden: { slug: 'bolt', kind: 'spell' },
      metadata: 'BOLT',
      page: {
        source: '# Bolt\n\n<Spell level="1">\n\n</Spell>\n',
        code: expect.stringContaining('Bolt'),
      },
    });
  });

  it('rejects a file that does not compile', async () => {
    const file = path.join(directory, 'broken.spell.mdx');
    await writeFile(file, '# Broken\n\n<Spell>\n');
    const read = goldenReader('spell', () => null);
    await expect(read(file, SHARED_DATA)).rejects.toThrow('broken.spell.mdx:');
  });
});
