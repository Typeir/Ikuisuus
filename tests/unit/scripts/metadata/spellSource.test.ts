/**
 * @fileoverview Spell Source Reader Unit Tests
 * @description Tests the fields and the prose read off a spell file, and the metadata made of them.
 *
 * @module tests/unit/scripts/metadata/spellSource.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-14
 *
 * @requires vitest Testing framework
 */

import { parseSpellSource } from '@scripts/metadata/generateSpellMetadata';
import { loadSharedData } from '@scripts/metadata/sharedData';
import { readSpellSource } from '@scripts/metadata/spellSource';
import { beforeAll, describe, expect, it } from 'vitest';

let sharedData: Awaited<ReturnType<typeof loadSharedData>>;

beforeAll(async () => {
  sharedData = await loadSharedData();
});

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

describe('readSpellSource', () => {
  it('should read the level and the rarity above common', () => {
    expect(readSpellSource(BODY, sharedData).header).toEqual({
      level: 5,
      quality: 'Legendary',
    });
  });

  it('should read a cantrip as level 0 with no rarity', () => {
    const cantrip =
      '<Spell level="cantrip" rarity="legendary">\n\nProse.\n\n</Spell>';
    expect(readSpellSource(cantrip, sharedData).header).toEqual({ level: 0 });
  });

  it('should read no rarity for a common spell', () => {
    const common = '<Spell level="2" rarity="common">\n\nProse.\n\n</Spell>';
    expect(readSpellSource(common, sharedData).header).toEqual({
      level: 2,
      quality: undefined,
    });
  });

  it('should read the casting time, the range and the duration', () => {
    expect(readSpellSource(BODY, sharedData).properties).toEqual({
      castingTimeRaw: '1 Major Action',
      castingTime: ['action'],
      range: expect.stringContaining('Self'),
      duration: 'up to 1 minute',
      concentration: true,
    });
  });

  it('should read the components and the material', () => {
    expect(readSpellSource(BODY, sharedData).components).toEqual({
      verbal: true,
      somatic: true,
      material: true,
      materialDescription: 'a small crystal',
    });
  });

  it('should read the ritual flag', () => {
    expect(readSpellSource(BODY, sharedData).ritual).toBe(true);
    expect(
      readSpellSource('<Spell level="1"></Spell>', sharedData).ritual,
    ).toBe(false);
  });

  it('should read the spell lists with their specialization', () => {
    const lists = readSpellSource(BODY, sharedData).spellLists;
    expect(lists).toHaveLength(2);
    expect(lists[1]).toMatchObject({ specialization: 'want-of-knowledge' });
  });

  it('should write the head as stat lines and keep no tag in the prose', () => {
    const { prose } = readSpellSource(BODY, sharedData);
    expect(prose).toContain('> **Casting Time**: 1 Major Action\n');
    expect(prose).toContain('> **Range**: Self ([= 12 stride;ADJ =] cone)\n');
    expect(prose).not.toMatch(/<\/?[A-Z]/);
  });

  it('should write each Overcast under the label its gates make', () => {
    const { prose } = readSpellSource(BODY, sharedData);
    expect(prose).toContain(
      '**Overcast (per +1):** the spell gains [% 1d8 %] damage.',
    );
    expect(prose).toContain('**Overcast (6th+):**\n');
  });

  it('should keep the targets of a named part in the prose', () => {
    expect(readSpellSource(BODY, sharedData).prose).toContain(
      '> creatures within a [= 4 stride;ADJ =]-radius sphere',
    );
  });

  it('should read nothing off a file with no spell element', () => {
    expect(readSpellSource('# Fly\n\nProse.\n', sharedData)).toEqual({
      header: {},
      properties: {},
      components: {},
      ritual: false,
      spellLists: [],
      prose: '# Fly\n\nProse.\n',
    });
  });
});

describe('parseSpellSource', () => {
  it('should build the metadata from the element and not from its prose form', () => {
    const metadata = parseSpellSource(FILE, PATH, sharedData) as Record<
      string,
      unknown
    >;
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
    const { tags } = parseSpellSource(FILE, PATH, sharedData) as {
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
