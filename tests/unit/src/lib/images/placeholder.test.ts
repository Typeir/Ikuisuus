/**
 * @fileoverview Tests for the library image placeholder resolver.
 *
 * @module tests/unit/src/lib/images/placeholder.test
 */
import path from 'path';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { mockAccess } = vi.hoisted(() => ({ mockAccess: vi.fn() }));

vi.mock('fs/promises', () => ({
  access: mockAccess,
  default: { access: mockAccess },
}));

vi.mock('@/lib/utils/getPublicFolder', () => ({
  getPublicFolder: () => path.resolve('/app/public'),
}));

import {
  placeholderCandidates,
  publicFilePath,
  resolvePlaceholder,
} from '@/lib/images/placeholder';

const DIR = '/library/images/_placeholders';

/**
 * Makes only the named placeholder files exist.
 *
 * @param {string[]} names - Placeholder names without extension
 * @returns {void}
 */
function existing(names: string[]): void {
  const present = names.map((name) =>
    path.resolve(`/app/public${DIR}/${name}.webp`),
  );
  mockAccess.mockImplementation(async (file: string) => {
    if (!present.includes(file)) throw new Error('ENOENT');
  });
}

afterEach(() => {
  vi.resetAllMocks();
});

describe('placeholderCandidates', () => {
  it('lists taxonomy then default for a primary image', () => {
    expect(
      placeholderCandidates('/library/images/monsters/albedo.sheet.webp'),
    ).toEqual([`${DIR}/sheet.webp`, `${DIR}/default.webp`]);
  });

  it('lists the labelled placeholder first for an extra image', () => {
    expect(
      placeholderCandidates('/library/images/monsters/albedo.sheet.rear.webp'),
    ).toEqual([
      `${DIR}/sheet.rear.webp`,
      `${DIR}/sheet.webp`,
      `${DIR}/default.webp`,
    ]);
  });

  it('lists only background placeholders for a background image', () => {
    expect(
      placeholderCandidates(
        '/library/images/items/heirlooms/x.heirloom.background.webp',
      ),
    ).toEqual([`${DIR}/heirloom.background.webp`, `${DIR}/background.webp`]);
  });

  it('lists only the default for a file without taxonomy', () => {
    expect(placeholderCandidates('/library/images/rules/main.webp')).toEqual([
      `${DIR}/default.webp`,
    ]);
  });

  it('ignores an unknown middle segment', () => {
    expect(placeholderCandidates('/library/images/maps/town.night.webp')).toEqual([
      `${DIR}/default.webp`,
    ]);
  });

  it('reads the taxonomy from the file name, never the folder', () => {
    expect(
      placeholderCandidates(
        '/library/images/character-creation/vocations/bard/bard.vocation.webp',
      ),
    ).toEqual([`${DIR}/vocation.webp`, `${DIR}/default.webp`]);
  });
});

describe('publicFilePath', () => {
  it('joins the path under the public folder', () => {
    expect(publicFilePath(`${DIR}/sheet.webp`)).toBe(
      path.resolve(`/app/public${DIR}/sheet.webp`),
    );
  });
});

describe('resolvePlaceholder', () => {
  it('returns the taxonomy placeholder when it exists', async () => {
    existing(['sheet', 'default']);
    expect(
      await resolvePlaceholder('/library/images/monsters/albedo.sheet.webp'),
    ).toBe(`${DIR}/sheet.webp`);
  });

  it('falls back to the default placeholder', async () => {
    existing(['default']);
    expect(
      await resolvePlaceholder('/library/images/spells/bane.spell.webp'),
    ).toBe(`${DIR}/default.webp`);
  });

  it('returns undefined for a background with no background placeholder', async () => {
    existing(['sheet', 'default']);
    expect(
      await resolvePlaceholder(
        '/library/images/monsters/albedo.sheet.background.webp',
      ),
    ).toBeUndefined();
  });

  it('returns undefined when no placeholder exists', async () => {
    existing([]);
    expect(
      await resolvePlaceholder('/library/images/monsters/albedo.sheet.webp'),
    ).toBeUndefined();
  });
});
