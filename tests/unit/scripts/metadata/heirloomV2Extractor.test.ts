/**
 * @fileoverview Reads whole heirloom pages through the golden record.
 *
 * @module tests/unit/scripts/metadata/heirloomV2Extractor.test
 * @version 0.3.0
 * @author Typeir
 * @since 2026-09-03
 */

import { readFileSync } from 'fs';
import path from 'path';
import { beforeAll, describe, expect, it } from 'vitest';
import { projectHeirloom } from '@scripts/metadata/generateHeirloomMetadata';
import { compileGolden } from '@scripts/metadata/golden/compileGolden';
import type { GoldenRecord } from '@scripts/metadata/golden/types';
import { readCard } from '@scripts/metadata/heirloom/card';
import { loadSharedData, type SharedData } from '@scripts/metadata/sharedData';

/**
 * Fixture directory.
 */
const FIXTURES = path.resolve(process.cwd(), 'tests/fixtures/slots');

/**
 * Fixture file.
 */
const FIXTURE = path.join(FIXTURES, 'alfanjon.mdx');

/**
 * Shared game data, loaded once.
 */
let sharedData: SharedData;

beforeAll(async () => {
  sharedData = await loadSharedData();
});

/**
 * Reads the golden shape.
 *
 * @returns {object} Golden JSON
 */
function golden(): object {
  return JSON.parse(
    readFileSync(path.join(FIXTURES, 'alfanjon.golden.json'), 'utf8'),
  ) as object;
}

/**
 * Golden record of a page.
 *
 * @param {string} source - MDX source
 * @returns {GoldenRecord} Record
 */
function compiled(source: string): GoldenRecord {
  return compileGolden(source, FIXTURE, sharedData, { kind: 'heirloom' }).record;
}

/**
 * Projects a page.
 *
 * @param {string} source - MDX source
 * @returns {Record<string, unknown>} Heirloom metadata
 */
function read(source: string): Record<string, unknown> {
  return projectHeirloom(compiled(source), FIXTURE, sharedData);
}

/**
 * Card of a page in the shape of the golden file.
 *
 * @param {string} source - MDX source
 * @returns {object} Header, mastery and features
 */
function card(source: string): object {
  const { header, mastery, entries } = readCard(compiled(source));
  return {
    ...header,
    ...(mastery.length > 0 ? { mastery } : {}),
    features: entries,
  };
}

describe('projectHeirloom with a built base', () => {
  it('reads pattern, chassis, finish, art, attributes and catalyst', () => {
    const source = [
      '---',
      'source: Ikuisuus',
      'contentType: heirlooms',
      '---',
      '',
      '# Probe',
      '',
      '<Heirloom',
      '  rarity="legendary"',
      '  attunement="required"',
      '  pattern="rifle"',
      '  base="Hammered, Pointed, Hammering"',
      '  attributes="Unwieldy, Two-handed, Catalyst (Key, Fold)"',
      '  enchantment="+2 accuracy and damage"',
      '  damage="[% 1d12 holy %] + [% 1d12 poison %]"',
      '  mastery="Slow"',
      '  burden="[= 5 burden =]">',
      '',
      'Prose.',
      '',
      '</Heirloom>',
    ].join('\n');
    const meta = read(source);
    expect(meta.itemType).toBe('weapon');
    expect(meta.weaponType).toBe('rifle');
    expect(meta.chassis).toBe('hammered');
    expect(meta.finish).toBe('pointed');
    expect(meta.art).toBe('hammering');
    expect(meta.weaponProperties).toEqual(['catalyst', 'two-handed', 'unwieldy']);
    expect(meta.catalyst).toEqual(['key', 'fold']);
    expect(meta.mastery).toEqual(['slow']);
    expect(meta.weaponDamage).toBe('1d12');
    expect(meta.weaponDamageType).toBe('holy');
    expect(meta.hitModifier).toBe(2);
  });
});

describe('readCard and projectHeirloom', () => {
  it('extracts the golden shape from the attribute spelling', () => {
    expect(card(readFileSync(FIXTURE, 'utf8'))).toEqual(golden());
  });

  it('reads header and feature slots in the element spelling', () => {
    const source = [
      '<Heirloom>',
      '',
      '<Rarity>Very rare</Rarity>',
      '<Attunement>required</Attunement>',
      '<Mastery>Slow; Quick</Mastery>',
      '',
      '<Feature>',
      '',
      '#### ◆ Probe <span>Tag</span>',
      '',
      '<Cost>1 Minor Action</Cost>',
      '<Targets>you</Targets>',
      '',
      'Prose.',
      '',
      '</Feature>',
      '',
      '</Heirloom>',
      '',
    ].join('\n');
    expect(card(source)).toEqual({
      rarity: 'very rare',
      attunement: 'required',
      mastery: ['slow', 'quick'],
      features: [
        {
          name: 'Probe',
          kind: 'feature',
          tag: 'Tag',
          cost: '1 Minor Action',
          targets: 'you',
        },
      ],
    });
  });

  it('returns an empty shape when no Heirloom element is present', () => {
    expect(card('# Plain article\n\nProse only.\n')).toEqual({ features: [] });
  });

  it('reads subtype and weapon properties from the base slot', () => {
    const parsed = read(
      readFileSync(FIXTURE, 'utf8'),
    ) as {
      weaponType?: string;
      weaponProperties?: string[];
      tags: string[];
    };

    expect(parsed.weaponType).toBe('curved longsword');
    expect(parsed.weaponProperties).toEqual(['finesse', 'versatile']);
    expect(parsed.tags).toEqual(
      expect.arrayContaining(['property:finesse', 'property:versatile']),
    );
  });

  it('takes the subtype from the parenthetical of a base category', () => {
    const parsed = read(
      '# Robe\n\n<Heirloom rarity="rare" base="Clothing (Robes, Unarmored)">\n\nProse.\n\n</Heirloom>\n',
    ) as { itemType?: string; weaponType?: string };

    expect(parsed.itemType).toBe('clothing');
    expect(parsed.weaponType).toBe('robes');
  });

  it('reads the subtype of a comma-spelled base', () => {
    const parsed = read(
      '# Helm\n\n<Heirloom rarity="rare" base="Armor, Helmet">\n\nProse.\n\n</Heirloom>\n',
    ) as { itemType?: string; weaponType?: string };

    expect(parsed.itemType).toBe('armor');
    expect(parsed.weaponType).toBe('helmet');
  });

  it('keeps a qualified property out of the unique tags', () => {
    const parsed = read(
      '# Rifle\n\n<Heirloom rarity="rare" base="Rifle (Unwieldy, Ranged 60/120, Reach ([= 6 stride =]), Special)">\n\nProse.\n\n</Heirloom>\n',
    ) as { weaponProperties?: string[]; tags: string[] };

    expect(parsed.weaponProperties).toEqual([
      'ranged',
      'reach',
      'special',
      'unwieldy',
    ]);
    expect(parsed.tags.filter((tag) => tag.startsWith('unique:'))).toEqual([]);
  });

  it('gives every entry an anchor and the record its weight', () => {
    const parsed = read(readFileSync(FIXTURE, 'utf8')) as {
      weight?: string;
      features: Array<{ anchor?: string }>;
    };

    expect(parsed.weight).toBe('2 burden');
    expect(parsed.features.every(({ anchor }) => Boolean(anchor))).toBe(true);
  });
});
