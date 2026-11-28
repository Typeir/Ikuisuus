/**
 * @fileoverview Tests for the rules metadata generator's link derivation.
 *
 * @module tests/unit/scripts/metadata/generateRulesMetadata.test
 */
import { describe, expect, it } from 'vitest';
import { deriveRulesLink } from '../../../../scripts/metadata/generateRulesMetadata';

describe('deriveRulesLink', () => {
  it('links a rule under rules/ to its nested path', () => {
    expect(
      deriveRulesLink(
        '/repo/src/content/en/rules/steel-and-strife/actions-in-combat.rule.mdx',
        'actions-in-combat',
      ),
    ).toBe('/library/rules/steel-and-strife/actions-in-combat');
  });

  it('links a section hub to its folder', () => {
    expect(
      deriveRulesLink('/repo/src/content/en/rules/the-long-road/main.mdx', 'the-long-road'),
    ).toBe('/library/rules/the-long-road');
  });

  it('links a tool to its page under items/tools', () => {
    expect(
      deriveRulesLink(
        '/repo/src/content/en/items/tools/alchemy.tool.mdx',
        'alchemy',
      ),
    ).toBe('/library/items/tools/alchemy');
  });

  it('links a boon to its page under bloodlines', () => {
    expect(
      deriveRulesLink(
        '/repo/src/content/en/character-creation/bloodlines/shared-boons/selenic-boons.boon.mdx',
        'selenic-boons',
      ),
    ).toBe('/library/character-creation/bloodlines/shared-boons/selenic-boons');
  });

  it('links a vocation rule to its page under the vocation', () => {
    expect(
      deriveRulesLink(
        'C:\\repo\\src\\content\\en\\character-creation\\vocations\\tinker\\gadgets.rule.mdx',
        'gadgets',
      ),
    ).toBe('/library/character-creation/vocations/tinker/gadgets');
  });

  it('falls back to the rules folder when the path has no content root', () => {
    expect(deriveRulesLink('/tmp/rules/combat.rule.mdx', 'combat')).toBe(
      '/library/rules/combat',
    );
  });

  it('falls back to the slug when the path has neither root', () => {
    expect(deriveRulesLink('/tmp/loose.rule.mdx', 'loose')).toBe(
      '/library/rules/loose',
    );
  });
});
