/**
 * @fileoverview Spell Source Reader Unit Tests
 * @description Tests the fields read off a spell, and the metadata made of them.
 *
 * @module tests/unit/scripts/metadata/spellSource.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-15
 *
 * @requires vitest Testing framework
 */

import { projectSpell } from '@scripts/metadata/generateSpellMetadata';
import { compileGolden } from '@scripts/metadata/golden/compileGolden';
import {
  readSpellSource,
  type SpellSource,
} from '@scripts/metadata/spellSource';
import { describe, expect, it } from 'vitest';
import { golden, SHARED_DATA } from './golden/goldenFixture';

/**
 * Reads the fields of a source.
 *
 * @param {string} source - Spell source
 * @returns {SpellSource} Fields
 */
const read = (source: string): SpellSource =>
  readSpellSource(golden(source), SHARED_DATA);

const BODY = `# Cone of Cold

A frigid blast erupts in a widening cone.

---

<Spell
  level="5"
  rarity="legendary"
  ritual
  cost="1 Major Action"
  components="V, S, M (a small crystal)"
  duration="Concentration, up to 1 minute"
  range="Self ([= 12 stride;ADJ =] cone)"
  targets="creatures within the cone">

Targets save CON, halving [% 8d8 frost %].

<Overcast per="+1">the spell gains [% 1d8 %] damage.</Overcast>

<Overcast at="6th+">

<Feature targets="creatures within a [= 4 stride;ADJ =]-radius sphere">

#### Hailfall

Targets save CON or are [# kw:condition:stunned #].

</Feature>

</Overcast>

</Spell>

<SpellLists members={["wizard", "berserker/want-of-knowledge"]} />
`;

const FILE = `---
source: Ikuisuus
contentType: spells
aspects:
  - school:evocation
---

${BODY}`;

const PATH = 'src/content/en/spells/cone-of-cold.spell.mdx';

/**
 * Metadata of a spell file.
 *
 * @param {string} source - Spell source
 * @returns {Record<string, unknown>} Metadata
 */
function project(source: string): Record<string, unknown> {
  const { record } = compileGolden(source, PATH, SHARED_DATA, { kind: 'spell' });
  return { ...projectSpell(record, PATH, SHARED_DATA) };
}

/**
 * Tags of a spell file.
 *
 * @param {string} source - Spell source
 * @returns {unknown} Tags
 */
const tagsOf = (source: string): unknown =>
  project(source).tags;

describe('readSpellSource', () => {
  it('should read the level and the rarity above common', () => {
    expect(read(BODY).header).toEqual({
      level: 5,
      quality: 'Legendary',
    });
  });

  it('should read a cantrip as level 0 with no rarity', () => {
    const cantrip =
      '<Spell level="cantrip" rarity="legendary">\n\nProse.\n\n</Spell>';
    expect(read(cantrip).header).toEqual({ level: 0 });
  });

  it('should read no rarity for a common spell', () => {
    const common = '<Spell level="2" rarity="common">\n\nProse.\n\n</Spell>';
    expect(read(common).header).toEqual({
      level: 2,
      quality: undefined,
    });
  });

  it('should read the casting time, the range and the duration', () => {
    expect(read(BODY).properties).toEqual({
      castingTimeRaw: '1 Major Action',
      castingTime: ['action'],
      range: expect.stringContaining('Self'),
      duration: 'up to 1 minute',
      concentration: true,
    });
  });

  it('should read the components and the material', () => {
    expect(read(BODY).components).toEqual({
      verbal: true,
      somatic: true,
      material: true,
      materialDescription: 'a small crystal',
    });
  });

  it('should read the ritual flag', () => {
    expect(read(BODY).ritual).toBe(true);
    expect(
      read('<Spell level="1"></Spell>').ritual,
    ).toBe(false);
  });

  it('should read the spell lists with their specialization', () => {
    const lists = read(BODY).spellLists;
    expect(lists).toHaveLength(2);
    expect(lists[1]).toMatchObject({ specialization: 'want-of-knowledge' });
  });

  it('should tag the reach of the range slot', () => {
    expect(tagsOf(FILE)).toEqual(
      expect.arrayContaining(['range:self', 'delivery:self', 'delivery:cone']),
    );
  });

  it('should tag the save and the damage of the prose', () => {
    expect(tagsOf(FILE)).toEqual(
      expect.arrayContaining(['save:con', 'damage:frost']),
    );
  });

  it('should tag the area a named part targets', () => {
    const slots = FILE.replace(' cone)"', ')"').replace(
      'targets="creatures within the cone"',
      'targets="one creature"',
    );
    expect(tagsOf(slots)).toContain('delivery:area');
  });

  it('should read nothing off a file with no spell element', () => {
    expect(read('# Fly\n\nProse.\n')).toEqual({
      header: {},
      properties: {},
      components: {},
      ritual: false,
      spellLists: [],
    });
  });
});

describe('projectSpell', () => {
  it('should build the metadata from the element and not from its prose form', () => {
    const metadata = project(FILE);
    expect(metadata).toMatchObject({
      slug: 'cone-of-cold',
      title: 'Cone of Cold',
      level: 5,
      quality: 'Legendary',
      concentration: true,
      description: 'A frigid blast erupts in a widening cone.',
    });
  });

  it('should tag the ritual flag, the area of a named part and its condition', () => {
    const { tags } = project(FILE) as {
      tags: string[];
    };
    expect(tags).toEqual(
      expect.arrayContaining([
        'level:5',
        'tempo:ritual',
        'delivery:area',
        'condition:stunned',
        'school:evocation',
      ]),
    );
  });
});
