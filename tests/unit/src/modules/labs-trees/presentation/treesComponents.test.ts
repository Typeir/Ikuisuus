/**
 * @fileoverview treesComponents tests
 * @description Checks that every element the trees pages use is mapped and that no name shadows another lab or the library.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/treesComponents
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it, vi } from 'vitest';

import { economyComponents } from '@/modules/labs-economy/presentation/economyComponents';
import { proseComponents } from '@/modules/labs/presentation/prose/Prose';
import { TREES_DIR } from '@/modules/labs-trees/infrastructure/treesSource';
import { treesComponents } from '@/modules/labs-trees/presentation/treesComponents';
import libraryComponents from '@/modules/library/presentation/components';

vi.mock('@/i18n/navigation', () => ({ Link: () => null }));

const pageFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? pageFiles(join(dir, e.name))
      : e.name.endsWith('.mdx')
        ? [join(dir, e.name)]
        : [],
  );

describe('treesComponents', () => {
  it('maps every capitalised element of the trees pages', () => {
    const used = new Set(
      pageFiles(TREES_DIR).flatMap((f) =>
        [...readFileSync(f, 'utf8').matchAll(/<([A-Z][A-Za-z]+)/g)].map(
          (m) => m[1],
        ),
      ),
    );
    expect(
      [...used].filter(
        (name) => !(name in treesComponents) && !(name in proseComponents),
      ),
    ).toEqual([]);
  });

  it('shadows no library, prose or economy component', () => {
    const names = Object.keys(treesComponents);
    expect(
      names.filter(
        (n) =>
          n in libraryComponents ||
          n in proseComponents ||
          n in economyComponents,
      ),
    ).toEqual([]);
  });
});
