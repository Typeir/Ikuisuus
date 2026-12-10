/**
 * @fileoverview Unit tests for the labs page compiler.
 *
 * @module tests/unit/src/modules/labs/application/compileLabPage.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import {
  clearLabPageCache,
  compileLabPage,
} from '@/modules/labs/application/compileLabPage';
import { labsComponents } from '@/modules/labs/presentation/labsComponents';
import { compileStatic } from '@/modules/library/infrastructure/compile/compileStatic';
import { mkdtempSync, rmSync, utimesSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';
import { pathToFileURL } from 'url';
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

vi.mock('@/modules/library/infrastructure/compile/compileStatic', () => ({
  compileStatic: vi.fn(),
}));

vi.mock('@/modules/labs/presentation/labsComponents', () => ({
  labsComponents: { Marker: 'test-marker' },
}));

type Compiled = Awaited<ReturnType<typeof compileStatic>>;

let root: string;

const compiledAs = (frontmatter: Record<string, unknown>): Compiled =>
  ({ content: 'test-content', frontmatter, shards: [] }) as unknown as Compiled;

beforeAll(() => {
  root = mkdtempSync(path.join(tmpdir(), 'labs-compile-'));
  writeFileSync(path.join(root, 'trees.mdx'), '# Trees');
});

afterEach(() => {
  vi.mocked(compileStatic).mockReset();
  clearLabPageCache();
});

afterAll(() => {
  rmSync(root, { recursive: true, force: true });
});

describe('compileLabPage', () => {
  it('compiles the file with the labs components and its own base URL', async () => {
    vi.mocked(compileStatic).mockResolvedValue(compiledAs({ title: 'Trees' }));

    const page = await compileLabPage(['trees'], 'en', root);

    expect(page).toEqual({ content: 'test-content', title: 'Trees' });
    expect(compileStatic).toHaveBeenCalledWith({
      source: '# Trees',
      components: labsComponents,
      baseUrl: pathToFileURL(path.join(root, 'trees.mdx')).toString(),
      parseFrontmatter: true,
      locale: 'en',
    });
  });

  it('returns null and compiles nothing for a route with no file', async () => {
    expect(await compileLabPage(['missing'], 'en', root)).toBeNull();
    expect(compileStatic).not.toHaveBeenCalled();
  });

  it.each([[{}], [{ title: 7 }]])(
    'gives no title for the frontmatter %j',
    async (frontmatter) => {
      vi.mocked(compileStatic).mockResolvedValue(compiledAs(frontmatter));

      expect((await compileLabPage(['trees'], 'en', root))?.title).toBeNull();
    },
  );

  it('compiles a file once per locale', async () => {
    vi.mocked(compileStatic).mockResolvedValue(compiledAs({}));

    const first = await compileLabPage(['trees'], 'en', root);
    const second = await compileLabPage(['trees'], 'en', root);
    await compileLabPage(['trees'], 'fi', root);

    expect(second).toBe(first);
    expect(compileStatic).toHaveBeenCalledTimes(2);
  });

  it('compiles again after the file changes', async () => {
    vi.mocked(compileStatic).mockResolvedValue(compiledAs({}));
    await compileLabPage(['trees'], 'en', root);

    const later = new Date(Date.now() + 60_000);
    utimesSync(path.join(root, 'trees.mdx'), later, later);
    await compileLabPage(['trees'], 'en', root);

    expect(compileStatic).toHaveBeenCalledTimes(2);
  });

  it('raises the compiler error and does not keep it', async () => {
    vi.mocked(compileStatic)
      .mockResolvedValueOnce({
        ...compiledAs({}),
        error: new Error('bad mdx'),
      } as Compiled)
      .mockResolvedValueOnce(compiledAs({ title: 'Fixed' }));

    await expect(compileLabPage(['trees'], 'en', root)).rejects.toThrow(
      'bad mdx',
    );
    expect((await compileLabPage(['trees'], 'en', root))?.title).toBe('Fixed');
  });

  it('does not keep a rejected compile', async () => {
    vi.mocked(compileStatic)
      .mockRejectedValueOnce(new Error('plugin failed'))
      .mockResolvedValueOnce(compiledAs({}));

    await expect(compileLabPage(['trees'], 'en', root)).rejects.toThrow(
      'plugin failed',
    );
    await expect(compileLabPage(['trees'], 'en', root)).resolves.not.toBeNull();
  });
});
