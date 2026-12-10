/**
 * @fileoverview Tests for the JSON file store of the filesystem auth backend.
 * @description Uses a real temporary directory as the working directory.
 *
 * @module tests/unit/src/lib/db/auth/fsJsonStore.test
 * @version 2.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Temporary working directory of the current test.
 *
 * @type {string}
 */
let dir = '';

/**
 * Loads a fresh copy of the store module.
 *
 * @returns {Promise<typeof import('@/lib/db/auth/fsJsonStore')>} The module
 */
async function load(): Promise<typeof import('@/lib/db/auth/fsJsonStore')> {
  vi.resetModules();
  return import('@/lib/db/auth/fsJsonStore');
}

/**
 * Path of a file in the runtime directory.
 *
 * @param {string} name - File name
 * @returns {string} Absolute path
 */
function runtimeFile(name: string): string {
  return path.join(dir, '.meta', 'runtime', name);
}

/**
 * Writes raw text into a runtime file.
 *
 * @param {string} name - File name
 * @param {string} text - File contents
 * @returns {Promise<void>}
 */
async function plant(name: string, text: string): Promise<void> {
  await fs.mkdir(path.dirname(runtimeFile(name)), { recursive: true });
  await fs.writeFile(runtimeFile(name), text);
}

/**
 * Lists the files left in the runtime directory.
 *
 * @returns {Promise<string[]>} File names
 */
async function runtimeFiles(): Promise<string[]> {
  return fs.readdir(path.join(dir, '.meta', 'runtime'));
}

beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'ik-auth-store-'));
  vi.spyOn(process, 'cwd').mockReturnValue(dir);
});

afterEach(async () => {
  vi.restoreAllMocks();
  await fs.rm(dir, { recursive: true, force: true });
});

describe('createFsJsonStore', () => {
  it('reads no rows when the file is absent', async () => {
    const { createFsJsonStore } = await load();
    const store = createFsJsonStore<number>('absent.json');

    await expect(store.read()).resolves.toEqual([]);
  });

  it('creates the runtime directory and round-trips rows', async () => {
    const { createFsJsonStore } = await load();
    const store = createFsJsonStore<{ a: number }>('rows.json');

    await store.write([{ a: 1 }, { a: 2 }]);

    await expect(store.read()).resolves.toEqual([{ a: 1 }, { a: 2 }]);
    const raw = await fs.readFile(runtimeFile('rows.json'), 'utf-8');
    expect(JSON.parse(raw)).toEqual([{ a: 1 }, { a: 2 }]);
  });

  it('writes a temporary file readable by its owner only, then renames it', async () => {
    const writeFile = vi.spyOn(fs, 'writeFile');
    const rename = vi.spyOn(fs, 'rename');
    const { createFsJsonStore } = await load();

    await createFsJsonStore<number>('mode.json').write([1]);

    const temp = String(writeFile.mock.calls[0][0]);
    expect(temp).toMatch(/mode\.json\.[0-9a-f-]{36}\.tmp$/);
    expect(writeFile).toHaveBeenCalledWith(temp, '[\n  1\n]', {
      encoding: 'utf-8',
      mode: 0o600,
    });
    expect(rename).toHaveBeenCalledWith(temp, runtimeFile('mode.json'));
    await expect(runtimeFiles()).resolves.toEqual(['mode.json']);
  });

  it('removes the temporary file and keeps the old rows when the rename fails', async () => {
    const { createFsJsonStore } = await load();
    const store = createFsJsonStore<number>('kept.json');
    await store.write([1]);
    vi.spyOn(fs, 'rename').mockRejectedValueOnce(new Error('test-rename-down'));

    await expect(store.write([2])).rejects.toThrow('test-rename-down');

    await expect(runtimeFiles()).resolves.toEqual(['kept.json']);
    await expect(store.read()).resolves.toEqual([1]);
  });

  it('retries a rename that another handle keeps busy', async () => {
    const { createFsJsonStore } = await load();
    const store = createFsJsonStore<number>('busy.json');
    const busy = (code: string): Error =>
      Object.assign(new Error(`test-${code}`), { code });
    const rename = vi
      .spyOn(fs, 'rename')
      .mockRejectedValueOnce(busy('EPERM'))
      .mockRejectedValueOnce(busy('EBUSY'))
      .mockRejectedValueOnce(busy('EACCES'));

    await store.write([4]);

    expect(rename).toHaveBeenCalledTimes(4);
    await expect(store.read()).resolves.toEqual([4]);
    await expect(runtimeFiles()).resolves.toEqual(['busy.json']);
  });

  it('gives up on a rename that stays busy', async () => {
    const { createFsJsonStore } = await load();
    const store = createFsJsonStore<number>('stuck.json');
    const rename = vi
      .spyOn(fs, 'rename')
      .mockRejectedValue(
        Object.assign(new Error('test-still-busy'), { code: 'EPERM' }),
      );

    await expect(store.write([5])).rejects.toThrow('test-still-busy');

    expect(rename).toHaveBeenCalledTimes(6);
    await expect(runtimeFiles()).resolves.toEqual([]);
  });

  it('serialises two copies of the module over the same file', async () => {
    const first = (await load()).createFsJsonStore<number>('copies.json');
    const second = (await load()).createFsJsonStore<number>('copies.json');

    await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        (i % 2 ? first : second).update((rows) => ({
          rows: [...rows, i],
          result: null,
        })),
      ),
    );

    await expect(first.read()).resolves.toHaveLength(10);
  });

  it('throws on a file that is not an array', async () => {
    await plant('object.json', '{"a":1}');
    const { createFsJsonStore } = await load();

    await expect(createFsJsonStore('object.json').read()).rejects.toThrow(
      'Not a JSON array: object.json',
    );
  });

  it('throws on a corrupt file instead of reading it as empty', async () => {
    await plant('broken.json', '[{');
    const { createFsJsonStore } = await load();

    await expect(createFsJsonStore('broken.json').read()).rejects.toThrow(
      SyntaxError,
    );
  });

  it('rethrows read errors other than a missing file', async () => {
    const { createFsJsonStore } = await load();
    const denied = Object.assign(new Error('test-denied'), { code: 'EACCES' });
    vi.spyOn(fs, 'readFile').mockRejectedValueOnce(denied);

    await expect(createFsJsonStore('denied.json').read()).rejects.toBe(denied);
  });

  it('refuses to update a corrupt file and leaves it as it was', async () => {
    await plant('broken.json', '[{');
    const { createFsJsonStore } = await load();
    const mutate = vi.fn((rows: number[]) => ({ rows, result: null }));

    await expect(
      createFsJsonStore<number>('broken.json').update(mutate),
    ).rejects.toThrow(SyntaxError);

    expect(mutate).not.toHaveBeenCalled();
    await expect(
      fs.readFile(runtimeFile('broken.json'), 'utf-8'),
    ).resolves.toBe('[{');
  });

  it('resolves the file against the working directory at creation', async () => {
    const { createFsJsonStore } = await load();
    const store = createFsJsonStore<number>('fixed.json');
    vi.spyOn(process, 'cwd').mockReturnValue(os.tmpdir());

    await store.write([7]);

    await expect(fs.readFile(runtimeFile('fixed.json'), 'utf-8')).resolves.toBe(
      '[\n  7\n]',
    );
  });
});

describe('update', () => {
  it('stores the changed rows and hands back the result', async () => {
    const { createFsJsonStore } = await load();
    const store = createFsJsonStore<number>('counter.json');

    const result = await store.update((rows) => ({
      rows: [...rows, 1],
      result: rows.length,
    }));

    expect(result).toBe(0);
    await expect(store.read()).resolves.toEqual([1]);
  });

  it('loses no change among many concurrent updates', async () => {
    const { createFsJsonStore } = await load();
    const store = createFsJsonStore<number>('race.json');

    const results = await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        store.update((rows) => ({ rows: [...rows, i], result: rows.length })),
      ),
    );

    expect([...results].sort((a, b) => a - b)).toEqual(
      Array.from({ length: 10 }, (_, i) => i),
    );
    await expect(store.read()).resolves.toHaveLength(10);
  });

  it('serialises two stores over the same file', async () => {
    const { createFsJsonStore } = await load();
    const first = createFsJsonStore<string>('shared.json');
    const second = createFsJsonStore<string>('shared.json');

    await Promise.all([
      first.update((rows) => ({ rows: [...rows, 'a'], result: null })),
      second.update((rows) => ({ rows: [...rows, 'b'], result: null })),
    ]);

    await expect(first.read()).resolves.toEqual(['a', 'b']);
  });

  it('keeps the queue running after a change throws', async () => {
    const { createFsJsonStore } = await load();
    const store = createFsJsonStore<number>('recover.json');

    const failed = store.update(() => {
      throw new Error('test-mutate-failed');
    });
    const next = store.update((rows) => ({ rows: [...rows, 3], result: 'ok' }));

    await expect(failed).rejects.toThrow('test-mutate-failed');
    await expect(next).resolves.toBe('ok');
    await expect(store.read()).resolves.toEqual([3]);
  });
});
