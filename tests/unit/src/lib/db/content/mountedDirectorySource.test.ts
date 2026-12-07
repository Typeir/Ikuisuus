/**
 * @fileoverview Tests for overlaying mirror folders on the locale tree.
 * @module tests/unit/src/lib/db/content/mountedDirectorySource.test
 */

import type {
  DirectoryEntry,
  DirectorySourceAdapter,
} from '@/lib/db/content/directorySourceAdapter';
import {
  mergeListings,
  mountDirectorySource,
} from '@/lib/db/content/mountedDirectorySource';
import { shallowWalk } from '@/modules/library/infrastructure/navigation/walkShallow';
import { describe, expect, it } from 'vitest';

const dir = (name: string): DirectoryEntry => ({ name, isDirectory: true });
const file = (name: string): DirectoryEntry => ({ name, isDirectory: false });

/**
 * Builds a source from a map of `root/path` to its entries.
 *
 * @param {Record<string, DirectoryEntry[]>} folders - Listings by folder
 * @returns {DirectorySourceAdapter} In-memory source
 */
function sourceOf(
  folders: Record<string, DirectoryEntry[]>,
): DirectorySourceAdapter {
  return {
    listEntries: async (locale, relativePath) =>
      folders[relativePath ? `${locale}/${relativePath}` : locale] ?? [],
  };
}

const source = sourceOf({
  en: [dir('items'), dir('spells')],
  'en/items': [dir('trinkets')],
  'en/items/trinkets': [file('main.mdx')],
  'en/spells': [file('affix.spell.mdx')],
  'quarantine/en': [dir('items'), dir('monsters')],
  'quarantine/en/items': [dir('heirlooms')],
  'quarantine/en/items/heirlooms': [file('blackbone.heirloom.mdx')],
  'quarantine/en/monsters': [file('albedo.sheet.mdx')],
});

describe('mergeListings', () => {
  it('keeps one entry for a folder both listings hold', () => {
    expect(mergeListings([[dir('items')], [dir('items')]], '')).toEqual([
      dir('items'),
    ]);
  });

  it('lets the earlier listing win a route when only the suffix differs', () => {
    expect(
      mergeListings([[file('albedo.mdx')], [file('albedo.sheet.mdx')]], 'monsters'),
    ).toEqual([file('albedo.mdx')]);
  });

  it('treats a folder-named index and main as the same route', () => {
    expect(
      mergeListings([[file('monsters.mdx')], [file('main.mdx')]], 'monsters'),
    ).toEqual([file('monsters.mdx')]);
  });

  it('keeps a folder and a file that share a name', () => {
    expect(mergeListings([[dir('paladin')], [file('paladin.mdx')]], '')).toEqual([
      dir('paladin'),
      file('paladin.mdx'),
    ]);
  });

  it('leaves the entries of a single listing alone', () => {
    const listing = [file('dragon.mdx'), file('dragon.sheet.mdx')];
    expect(mergeListings([listing], 'monsters')).toEqual(listing);
  });
});

describe('mountDirectorySource', () => {
  it('returns the source itself when nothing is mounted', () => {
    expect(mountDirectorySource(source, [])).toBe(source);
  });

  it('spreads mirrored folders over their live counterparts', async () => {
    const mounted = mountDirectorySource(source, ['quarantine']);

    expect(await mounted.listEntries('en', '')).toEqual([
      dir('items'),
      dir('spells'),
      dir('monsters'),
    ]);
    expect(await mounted.listEntries('en', 'items')).toEqual([
      dir('trinkets'),
      dir('heirlooms'),
    ]);
  });

  it('gives a walk one tree with live routes and no mirror folder', async () => {
    const tree = await shallowWalk(
      mountDirectorySource(source, ['quarantine']),
      'en',
      '',
      '',
      3,
    );

    expect(tree.map((node) => node.path)).toEqual([
      'items',
      'monsters',
      'spells',
    ]);
    expect(tree[0].children?.map((node) => node.path)).toEqual([
      'items/heirlooms',
      'items/trinkets',
    ]);
    expect(tree[0].children?.[0].children?.map((node) => node.path)).toEqual([
      'items/heirlooms/blackbone',
    ]);
    expect(tree[1].children?.map((node) => node.path)).toEqual([
      'monsters/albedo',
    ]);
  });
});
