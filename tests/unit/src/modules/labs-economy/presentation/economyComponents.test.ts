/**
 * @fileoverview Unit tests for the economy atlas component map.
 *
 * @module tests/unit/src/modules/labs-economy/presentation/economyComponents.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-10
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import libraryComponents from '@/modules/library/presentation/components';
import { economyComponents } from '@/modules/labs-economy/presentation/economyComponents';
import { proseComponents } from '@/modules/labs/presentation/prose/Prose';

/**
 * Lists every MDX file under a folder.
 *
 * @param {string} dir - Folder.
 * @returns {string[]} File paths.
 */
function mdxFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? mdxFiles(join(dir, e.name))
      : e.name.endsWith('.mdx')
        ? [join(dir, e.name)]
        : [],
  );
}

describe('economyComponents', () => {
  it('shares no name with the library map', () => {
    const library = Object.keys(libraryComponents);
    expect(
      Object.keys(economyComponents).filter((k) => library.includes(k)),
    ).toEqual([]);
  });

  it('maps every component name the atlas and gear pages use', () => {
    const used = new Set(
      ['src/labs/economy', 'src/labs/gear']
        .flatMap((dir) => mdxFiles(join(process.cwd(), dir)))
        .flatMap((f) =>
          [...readFileSync(f, 'utf8').matchAll(/<([A-Z][A-Za-z]*)/g)].map(
            (m) => m[1],
          ),
        ),
    );
    expect(
      [...used].filter(
        (n) => !(n in economyComponents) && !(n in proseComponents),
      ),
    ).toEqual([]);
    expect(Object.keys(economyComponents).filter((n) => !used.has(n))).toEqual(
      [],
    );
  });
});
