/**
 * @fileoverview Tests for the per-page OG card data resolver.
 *
 * @module tests/unit/src/lib/seo/og/pageCard.test
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

const { mockFetchContent, mockGetOgCardData } = vi.hoisted(() => ({
  mockFetchContent: vi.fn(),
  mockGetOgCardData: vi.fn(),
}));

vi.mock('@/modules/library/infrastructure/content/fetchContent', () => ({
  fetchContent: mockFetchContent,
}));

vi.mock('@/lib/seo/og/data', () => ({
  getOgCardData: mockGetOgCardData,
}));

vi.mock('@/lib/seo', () => ({
  buildPageMetadata: vi.fn(),
  extractDescriptionFromMdx: vi.fn(),
}));

import { fnv1a32 } from '@/lib/metadata/contentHash';
import { getPageCardData } from '@/lib/seo/og/pageCard';

const RULE =
  '# Actions In Combat\n\nOn your turn you take one Major Action and one Minor Action.\n\nMore text.';

/**
 * Makes the content source return one file.
 *
 * @param {string} resolvedPath - Path of the resolved content file
 * @param {string} content - Raw file text
 * @returns {void}
 */
function page(resolvedPath: string, content: string): void {
  mockFetchContent.mockResolvedValue({ resolvedPath, content });
}

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
});

describe('getPageCardData', () => {
  it('returns null for an empty slug', async () => {
    expect(await getPageCardData([])).toBeNull();
    expect(mockFetchContent).not.toHaveBeenCalled();
  });

  it('returns null when the page does not exist', async () => {
    mockFetchContent.mockResolvedValue(null);
    expect(await getPageCardData(['rules', 'nope'])).toBeNull();
  });

  it('fetches the page by its full slug path in English', async () => {
    page('en/rules/combat.rule.mdx', RULE);
    await getPageCardData(['rules', 'combat']);
    expect(mockFetchContent).toHaveBeenCalledWith('en', 'rules/combat');
  });

  it('uses the typed record when the suffix names a card type', async () => {
    page('en/spells/bane.spell.mdx', '# Bane');
    mockGetOgCardData.mockResolvedValue({
      slug: 'bane',
      title: 'Bane',
      level: 'Level 1',
      versionHash: 'aaaa1111',
    });

    expect(await getPageCardData(['spells', 'bane'])).toEqual({
      slug: 'bane',
      title: 'Bane',
      level: 'Level 1',
      versionHash: 'aaaa1111',
      file: 'en/spells/bane.spell.mdx',
    });
    expect(mockGetOgCardData).toHaveBeenCalledWith('spells', 'bane');
  });

  it('reads the type of a sheet from its frontmatter', async () => {
    page(
      'en/monsters/albedo.sheet.mdx',
      '---\ncontentType: monsters\n---\n\n# Albedo',
    );
    mockGetOgCardData.mockResolvedValue({ slug: 'albedo', title: 'Albedo' });

    await getPageCardData(['monsters', 'albedo']);

    expect(mockGetOgCardData).toHaveBeenCalledWith('monsters', 'albedo');
  });

  it('builds a default card for a type without typed cards', async () => {
    page('en/rules/steel-and-strife/actions-in-combat.rule.mdx', RULE);

    expect(
      await getPageCardData(['rules', 'steel-and-strife', 'actions-in-combat']),
    ).toEqual({
      slug: 'actions-in-combat',
      title: 'Actions In Combat',
      file: 'en/rules/steel-and-strife/actions-in-combat.rule.mdx',
      versionHash: fnv1a32(RULE),
      subLabel: 'rule',
      description: 'On your turn you take one Major Action and one Minor Action.',
    });
    expect(mockGetOgCardData).not.toHaveBeenCalled();
  });

  it('trusts the suffix over the frontmatter content type', async () => {
    page(
      'en/character-creation/vocations/bard/spells.list.mdx',
      '---\ncontentType: vocations\n---\n\n# Bard Spell List\n\nSpells for Bards.',
    );

    const card = await getPageCardData([
      'character-creation',
      'vocations',
      'bard',
      'spells',
    ]);

    expect(mockGetOgCardData).not.toHaveBeenCalled();
    expect(card).toMatchObject({ title: 'Bard Spell List', subLabel: 'list' });
  });

  it('falls back to the default card when the typed record is missing', async () => {
    page(
      'en/spells/new-spell.spell.mdx',
      '# New Spell\n\nA spell written after the last metadata sync ran.',
    );
    mockGetOgCardData.mockResolvedValue(null);

    expect(await getPageCardData(['spells', 'new-spell'])).toMatchObject({
      title: 'New Spell',
      subLabel: 'spell',
      description: 'A spell written after the last metadata sync ran.',
    });
  });

  it('rejects when the metadata lookup fails', async () => {
    page('en/spells/bane.spell.mdx', '# Bane');
    mockGetOgCardData.mockRejectedValue(new Error('db offline'));

    await expect(getPageCardData(['spells', 'bane'])).rejects.toThrow(
      'db offline',
    );
  });

  it('gives a typed folder index with no record its default card', async () => {
    page(
      'en/character-creation/bloodlines/main.mdx',
      '---\ncontentType: bloodlines\n---\n\n# Bloodlines\n\nBloodlines define ancestry in Damocles.',
    );
    mockGetOgCardData.mockResolvedValue(null);

    expect(
      await getPageCardData(['character-creation', 'bloodlines']),
    ).toMatchObject({ title: 'Bloodlines' });
  });

  it('leaves the description out when the page has no prose paragraph', async () => {
    page('en/rules/stub.rule.mdx', '# Stub\n\nShort.');

    const card = await getPageCardData(['rules', 'stub']);

    expect(card?.description).toBeUndefined();
  });

  it('builds a default card with no label for a suffix-less file', async () => {
    page('en/rules/main.mdx', '# Rules\n\nThe rules of the game.');

    const card = await getPageCardData(['rules']);

    expect(card).toMatchObject({ slug: 'rules', title: 'Rules' });
    expect(card?.subLabel).toBeUndefined();
  });

  it('prefers frontmatter title and description', async () => {
    page(
      'en/world/ages/age-of-creation.lore.mdx',
      '---\ntitle: The First Age\ndescription: How it began.\n---\n\n# Age Of Creation\n\nBody.',
    );

    expect(
      await getPageCardData(['world', 'ages', 'age-of-creation']),
    ).toMatchObject({
      title: 'The First Age',
      description: 'How it began.',
      subLabel: 'lore',
    });
  });

  it('titles the card from the slug when the file has no heading', async () => {
    page('en/items/tools/alchemy.tool.mdx', 'Just prose.');

    expect(await getPageCardData(['items', 'tools', 'alchemy'])).toMatchObject({
      title: 'Alchemy',
    });
  });

  it('changes the hash when the text changes', async () => {
    page('en/rules/combat.rule.mdx', '# Combat\n\nOne.');
    const first = await getPageCardData(['rules', 'combat']);
    page('en/rules/combat.rule.mdx', '# Combat\n\nTwo.');
    const second = await getPageCardData(['rules', 'combat']);

    expect(first?.versionHash).not.toBe(second?.versionHash);
  });
});
