/**
 * @fileoverview Search collection checks for live and mirrored pages.
 * @module tests/unit/scripts/search/collectRecords.roots.test
 */

import { collectRecords, type IndexRecord } from '@scripts/search/collectRecords';
import { promises as fs } from 'fs';
import os from 'os';
import path from 'path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

const PAGES: Record<string, string> = {
  'en/monsters/ported.sheet.mdx': '# Ported Anew\n\nLive prose.\n',
  'quarantine/en/monsters/ported.sheet.mdx': '# Ported\n\nHeld prose.\n',
  'quarantine/en/monsters/held-beast.sheet.mdx':
    '---\nsource: Ikuisuus\n---\n\n# Held Beast\n\nHeld prose.\n',
  'quarantine/en/items/heirlooms/nullbrand.heirloom.mdx': '# Nullbrand\n\nA blade.\n',
};

let root = '';
let records: IndexRecord[] = [];

const byUrl = (url: string) => records.filter((record) => record.url === url);

beforeAll(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), 'ik-search-'));
  for (const [file, source] of Object.entries(PAGES)) {
    const target = path.join(root, 'src', 'content', file);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, source);
  }
  vi.spyOn(process, 'cwd').mockReturnValue(root);
  records = await collectRecords('en');
});

afterAll(async () => {
  vi.restoreAllMocks();
  await fs.rm(root, { recursive: true, force: true });
});

describe('collectRecords · roots', () => {
  it('gives a mirrored page its live route and marks its root', () => {
    const [held] = byUrl('/en/library/monsters/held-beast');

    expect(held.filters.root).toEqual(['quarantine']);
    expect(held.filters.type).toEqual(['monsters']);
    expect(byUrl('/en/library/items/heirlooms/nullbrand')).toHaveLength(1);
  });

  it('titles a page without a sidecar by its heading', () => {
    expect(byUrl('/en/library/monsters/held-beast')[0].meta.title).toBe(
      'Held Beast',
    );
  });

  it('leaves out a mirrored page that a live page replaced', () => {
    const ported = byUrl('/en/library/monsters/ported');

    expect(ported).toHaveLength(1);
    expect(ported[0].filters.root).toEqual(['live']);
    expect(ported[0].meta.title).toBe('Ported Anew');
  });
});
