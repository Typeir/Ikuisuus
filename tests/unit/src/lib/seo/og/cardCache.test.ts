/**
 * @fileoverview Tests for the OG card disk cache.
 *
 * @module tests/unit/src/lib/seo/og/cardCache.test
 */
import {
  cardCacheDir,
  cardCacheKey,
  readCachedCard,
  writeCachedCard,
} from '@/lib/seo/og/cardCache';
import { mkdtemp, readdir, rm } from 'fs/promises';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const bytes = (...values: number[]) => new Uint8Array(values);
const base = { versionHash: 'aaaa1111', sourceVersion: 'src1' };

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), 'og-cards-'));
  vi.stubEnv('OG_CARD_CACHE_DIR', dir);
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(dir, { recursive: true, force: true });
});

describe('cardCacheDir', () => {
  it('uses OG_CARD_CACHE_DIR when set', () => {
    expect(cardCacheDir()).toBe(dir);
  });

  it('defaults to .cache/og-cards', () => {
    vi.stubEnv('OG_CARD_CACHE_DIR', '');
    expect(cardCacheDir()).toBe(
      path.join(process.cwd(), '.cache', 'og-cards'),
    );
  });
});

describe('cardCacheKey', () => {
  it('returns 16 hex characters', () => {
    expect(cardCacheKey({ ...base, pictures: [] })).toMatch(/^[0-9a-f]{16}$/);
  });

  it('is stable for equal inputs', () => {
    expect(cardCacheKey({ ...base, pictures: [bytes(1, 2)] })).toBe(
      cardCacheKey({ ...base, pictures: [bytes(1, 2)] }),
    );
  });

  it('changes with the content hash', () => {
    expect(cardCacheKey({ ...base, pictures: [] })).not.toBe(
      cardCacheKey({ ...base, versionHash: 'bbbb2222', pictures: [] }),
    );
  });

  it('changes with the source version', () => {
    expect(cardCacheKey({ ...base, pictures: [] })).not.toBe(
      cardCacheKey({ ...base, sourceVersion: 'src2', pictures: [] }),
    );
  });

  it('changes with the picture bytes', () => {
    expect(cardCacheKey({ ...base, pictures: [bytes(1)] })).not.toBe(
      cardCacheKey({ ...base, pictures: [bytes(2)] }),
    );
  });

  it('tells a picture in one slot from the same picture in another', () => {
    expect(cardCacheKey({ ...base, pictures: [bytes(1), undefined] })).not.toBe(
      cardCacheKey({ ...base, pictures: [undefined, bytes(1)] }),
    );
  });

  it('returns null without a content hash', () => {
    expect(
      cardCacheKey({ ...base, versionHash: undefined, pictures: [] }),
    ).toBeNull();
  });

  it('returns null without a source version', () => {
    expect(
      cardCacheKey({ ...base, sourceVersion: undefined, pictures: [] }),
    ).toBeNull();
  });
});

describe('readCachedCard and writeCachedCard', () => {
  const address = { path: 'monsters/ghoul', key: '0123456789abcdef' };

  it('misses before a write', async () => {
    expect(await readCachedCard(address)).toBeUndefined();
  });

  it('returns the bytes that were written', async () => {
    await writeCachedCard(address, bytes(137, 80, 78, 71));
    expect(await readCachedCard(address)).toEqual(bytes(137, 80, 78, 71));
  });

  it('misses under another key', async () => {
    await writeCachedCard(address, bytes(1));
    expect(
      await readCachedCard({ ...address, key: 'fedcba9876543210' }),
    ).toBeUndefined();
  });

  it('drops the older card of the same slug', async () => {
    await writeCachedCard(address, bytes(1));
    await writeCachedCard({ ...address, key: 'fedcba9876543210' }, bytes(2));

    expect(await readdir(path.join(dir, 'monsters'))).toEqual([
      'ghoul.fedcba9876543210.jpg',
    ]);
  });

  it('keeps the cards of other slugs', async () => {
    await writeCachedCard({ ...address, path: 'monsters/ghoul-king' }, bytes(1));
    await writeCachedCard(address, bytes(2));
    await writeCachedCard({ ...address, key: 'fedcba9876543210' }, bytes(3));

    expect((await readdir(path.join(dir, 'monsters'))).sort()).toEqual([
      'ghoul-king.0123456789abcdef.jpg',
      'ghoul.fedcba9876543210.jpg',
    ]);
  });

  it.each([
    ['../outside'],
    ['monsters/../../outside'],
    ['monsters//ghoul'],
    ['monsters/..'],
    ['monsters\\ghoul'],
    ['C:/ghoul'],
    [''],
  ])('never reads or writes outside the cache for path %j', async (unsafe) => {
    const escaped = { path: unsafe, key: '0123456789abcdef' };

    await writeCachedCard(escaped, bytes(1));

    expect(await readCachedCard(escaped)).toBeUndefined();
    expect(await readdir(dir)).toEqual([]);
    expect(
      (await readdir(path.dirname(dir))).filter((name) =>
        name.startsWith('outside'),
      ),
    ).toEqual([]);
  });

  it('refuses a key that is not a plain name', async () => {
    const escaped = { path: 'monsters/ghoul', key: '../../x' };

    await writeCachedCard(escaped, bytes(1));

    expect(await readCachedCard(escaped)).toBeUndefined();
    expect(await readdir(dir)).toEqual([]);
  });

  it('stores a folder card beside the folder of its children', async () => {
    const folder = { path: 'rules', key: '0123456789abcdef' };
    const child = { path: 'rules/combat', key: '0123456789abcdef' };
    await writeCachedCard(folder, bytes(1));
    await writeCachedCard(child, bytes(2));

    expect(await readCachedCard(folder)).toEqual(bytes(1));
    expect(await readCachedCard(child)).toEqual(bytes(2));
  });

  it('leaves no temporary file behind', async () => {
    await writeCachedCard(address, bytes(1));
    const names = await readdir(path.join(dir, 'monsters'));
    expect(names.some((name) => name.endsWith('.tmp'))).toBe(false);
  });

  it('ignores a failed write', async () => {
    vi.stubEnv('OG_CARD_CACHE_DIR', path.join(dir, 'ghoul.txt', '\0bad'));
    await expect(writeCachedCard(address, bytes(1))).resolves.toBeUndefined();
  });
});
