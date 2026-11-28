/**
 * @fileoverview Tests for the mirrored image path resolver.
 *
 * @module tests/unit/src/lib/seo/og/mirrorImage.test
 */
import { BACKGROUND_LABEL, mirrorImagePath } from '@/lib/seo/og/mirrorImage';
import { describe, expect, it } from 'vitest';

describe('mirrorImagePath', () => {
  it('mirrors a full content file path', () => {
    expect(mirrorImagePath('src/content/en/monsters/albedo.sheet.mdx')).toBe(
      '/library/images/monsters/albedo.sheet.webp',
    );
  });

  it('mirrors a nested path and keeps the suffix', () => {
    expect(
      mirrorImagePath(
        'src/content/en/character-creation/vocations/bard/bard.vocation.mdx',
      ),
    ).toBe('/library/images/character-creation/vocations/bard/bard.vocation.webp');
  });

  it('appends a label before the extension', () => {
    expect(
      mirrorImagePath(
        'src/content/en/items/heirlooms/deep-dredge.heirloom.mdx',
        BACKGROUND_LABEL,
      ),
    ).toBe('/library/images/items/heirlooms/deep-dredge.heirloom.background.webp');
  });

  it('accepts a locale-relative path', () => {
    expect(mirrorImagePath('en/spells/bane.spell.mdx')).toBe(
      '/library/images/spells/bane.spell.webp',
    );
  });

  it('accepts a path without locale', () => {
    expect(mirrorImagePath('monsters/albedo.sheet.mdx')).toBe(
      '/library/images/monsters/albedo.sheet.webp',
    );
  });

  it('accepts an absolute path', () => {
    expect(
      mirrorImagePath('/repo/src/content/en/world/ages/age-of-creation.lore.mdx'),
    ).toBe('/library/images/world/ages/age-of-creation.lore.webp');
  });

  it('accepts an absolute Windows path', () => {
    expect(
      mirrorImagePath('C:\\site\\src\\content\\en\\rules\\combat.rule.mdx'),
    ).toBe('/library/images/rules/combat.rule.webp');
  });

  it('normalises backslashes', () => {
    expect(mirrorImagePath('src\\content\\en\\spells\\bane.spell.mdx')).toBe(
      '/library/images/spells/bane.spell.webp',
    );
  });

  it('handles a suffix-less file', () => {
    expect(mirrorImagePath('src/content/en/rules/main.mdx')).toBe(
      '/library/images/rules/main.webp',
    );
  });

  it('returns an empty string for an empty file', () => {
    expect(mirrorImagePath('')).toBe('');
  });
});
