/**
 * @fileoverview Unit tests for the labs trees corpus reader, including the byte-for-byte data check against the artifact.
 *
 * @module tests/unit/src/modules/labs-trees/infrastructure/treesSource.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { createHash } from 'node:crypto';
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { readFixture } from '@tests/fixtures/labs-trees/harness';
import {
  corpusFromElements,
  loadTreesCorpus,
  readTreesCorpus,
} from '@/modules/labs-trees/infrastructure/treesSource';

interface PageDataGolden {
  inlinedSha256: string;
  inlinedLength: number;
  counts: { vocations: number; specs: number; talents: number; spells: number };
}

describe('readTreesCorpus on labs/trees', () => {
  const corpus = readTreesCorpus();
  const golden = readFixture<PageDataGolden>('pageData.golden.json');

  it('rebuilds the data the artifact inlines, byte for byte', () => {
    const json = JSON.stringify({
      generated: corpus.generated,
      vocations: corpus.vocations,
      spells: corpus.spells,
    });
    expect(json.length).toBe(golden.inlinedLength);
    expect(createHash('sha256').update(json).digest('hex')).toBe(
      golden.inlinedSha256,
    );
  });

  it('matches the artifact counts and keeps the snapshot note', () => {
    const specs = corpus.vocations.flatMap((v) => v.specs);
    expect({
      vocations: corpus.vocations.length,
      specs: specs.length,
      talents: specs.reduce((a, s) => a + s.talents.length, 0),
      spells: corpus.spells.length,
    }).toEqual(golden.counts);
    expect(corpus.footer).toMatch(/^Built from the Ikuisuus content repo/);
  });
});

describe('corpusFromElements', () => {
  it('leaves the snapshot fields empty when no snapshot is authored', () => {
    expect(corpusFromElements([])).toEqual({
      generated: '',
      footer: '',
      vocations: [],
      spells: [],
      overcasts: [],
    });
  });
});

describe('loadTreesCorpus', () => {
  let dir: string;

  beforeAll(() => {
    dir = mkdtempSync(path.join(tmpdir(), 'labs-trees-'));
    mkdirSync(path.join(dir, 'spells', '_data'), { recursive: true });
    writeFileSync(
      path.join(dir, 'index.mdx'),
      '<TreesSnapshot generated="d">Note.</TreesSnapshot>',
    );
    writeFileSync(path.join(dir, 'notes.txt'), 'ignored');
    writeFileSync(
      path.join(dir, 'spells', '_data', 'level-1.mdx'),
      '<TierSpell catalogue={2} name="B" level={1} read={1} conf="high" role="r" targets={1} rounds={1} action="a" />\n\n<TierSpell catalogue={1} name="A" level={1} read={1} conf="high" role="r" targets={1} rounds={1} action="a" />',
    );
  });

  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('orders spells by catalogue and reuses the corpus until a file changes', () => {
    const first = loadTreesCorpus(dir);
    expect(first.spells.map((s) => s.name)).toEqual(['A', 'B']);
    expect(first.footer).toBe('Note.');
    expect(loadTreesCorpus(dir)).toBe(first);
    const later = new Date(Date.now() + 60_000);
    utimesSync(path.join(dir, 'index.mdx'), later, later);
    const second = loadTreesCorpus(dir);
    expect(second).not.toBe(first);
    expect(second).toEqual(first);
  });
});
