/**
 * @fileoverview Tests for the slot-form shim the metadata generators read through.
 * @description Round trips
 *
 * @module tests/unit/scripts/metadata/slotForms.test
 * @version 0.1.0
 * @author Typeir
 * @since 2026-09-06
 */

import { parseMonsterSource } from '@scripts/metadata/generateMonsterMetadata';
import { parseSpellSource } from '@scripts/metadata/generateSpellMetadata';
import { parseTrinketSource } from '@scripts/metadata/generateTrinketMetadata';
import { loadSharedData } from '@scripts/metadata/sharedData';
import {
  featRepeatable,
  ordinal,
  readHostTag,
  unslotBloodline,
  unslotFeat,
  unslotMonster,
  unslotSpell,
  unslotTrinket,
} from '@scripts/metadata/slotForms';
import { beforeAll, describe, expect, it } from 'vitest';

let sharedData: Awaited<ReturnType<typeof loadSharedData>>;

beforeAll(async () => {
  sharedData = await loadSharedData();
});

const SPELL = `---
source: Ikuisuus
contentType: spells
aspects:
  - school:evocation
---

# Cone of Cold

A frigid blast erupts in a widening cone.

---

> **Cone of Cold**
> _5th-level Spell (Ritual)_
> **Casting Time**: 1 Major Action
> **Components**: V, S, M (a small crystal)
> **Duration**: Concentration, up to 1 minute
> **Range**: Self ([= 12 stride;ADJ =] cone)
> **Targets**: Creatures within the cone
>
> A blast of cold air erupts from your hands. Targets save Constitution, halving [% 8d8 frost %].
>
> **Overcast:** the spell gains [% 1d8 %] damage.

#### Spell Lists

- [_Wizard Spell List_](/en/library/character-creation/vocations/wizard/spells)
`;

const SHEET = `---
source: Ikuisuus
contentType: monsters
---

# Rotworm

_Small monstrosity, Unaligned_

| **Defence** | **Hit Points** | **Speed** |
| --------------- | -------------- | --------- |
| 12 (natural) | 18 ([% 4d6 +4 %]) | [= 4 stride =], burrow [= 2 stride =] |

| STR     | DEX     | CON     | WIS     | CHA    |
| ------- | ------- | ------- | ------- | ------ |
| 12 (+1) | 10 (+0) | 13 (+1) | 10 (+0) | 5 (−3) |

- **Lethality**: 2 (450 XP)
- **Tier Bonus**: +1
- **Saving Throws**: Con +2
- **Skills**: Stealth +4
- **Damage Resistances**: Dark
- **Damage Vulnerabilities**: Fire
- **Condition Immunities**: [# kw:condition:Terrified #]
- **Senses**: Blindsight [= 2 stride =], passive Perception 10
- **Languages**: —

---

## Traits

#### Rot-Fed Husk

The rotworm does not require air, food, drink, or sleep.

## Actions

#### Gnawing Bite

Accuracy +2, reach [= 1 stride =], one creature. On a hit, 7 ([% 1d8 +1 dark %]).
`;

const TRINKET = `---
source: Ikuisuus
contentType: trinkets
---

# Bola
Adventuring Gear

A set of weighted cords designed to entangle.

**Damage**: —
**Properties**: Thrown, Special (restrain, trip)
**Range**: 30/60
**Weight**: [= 1 burden =].
`;

const FEAT = `---
source: Ikuisuus
contentType: feats
---

# Sharpshooter

_Prerequisite: **Archery** Fighting Style_

You can make shots that others find impossible.

---

Increase your Strength or Dexterity score by 1.

- **Bypass Cover.** Your ranged weapon attacks ignore half cover.
`;

const SPELL_SLOTTED = `---
source: Ikuisuus
contentType: spells
aspects:
  - school:evocation
---

# Cone of Cold

A frigid blast erupts in a widening cone.

---

<Spell
  level="5"
  ritual
  cost="1 Major Action"
  components="V, S, M (a small crystal)"
  duration="Concentration, up to 1 minute"
  range="Self ([= 12 stride;ADJ =] cone)"
  targets="Creatures within the cone">

A blast of cold air erupts from your hands. Targets save Constitution, halving [% 8d8 frost %].

**Overcast:** the spell gains [% 1d8 %] damage.

</Spell>

#### Spell Lists

- [_Wizard Spell List_](/en/library/character-creation/vocations/wizard/spells)
`;

const SHEET_SLOTTED = `---
source: Ikuisuus
contentType: monsters
---

# Rotworm

<Monster
  size="Small"
  type="monstrosity"
  alignment="Unaligned"
  defence="12 (natural)"
  hitPoints="18 ([% 4d6 +4 %])"
  speed="[= 4 stride =], burrow [= 2 stride =]"
  str="12"
  dex="10"
  con="13"
  wis="10"
  cha="5"
  lethality="2"
  xp="450"
  saves="Con +2"
  skills="Stealth +4"
  resistances="Dark"
  vulnerabilities="Fire"
  conditionImmunities="[# kw:condition:Terrified #]"
  senses="Blindsight [= 2 stride =], passive Perception 10"
  languages="—">

---

## Traits

<Trait>

#### Rot-Fed Husk

The rotworm does not require air, food, drink, or sleep.

</Trait>

## Actions

<Action>

#### Gnawing Bite

Accuracy +2, reach [= 1 stride =], one creature. On a hit, 7 ([% 1d8 +1 dark %]).

</Action>

</Monster>
`;

const TRINKET_SLOTTED = `---
source: Ikuisuus
contentType: trinkets
---

# Bola

<Trinket
  category="Adventuring Gear"
  damage="—"
  range="30/60"
  properties="Thrown, Special (restrain, trip)"
  burden="[= 1 burden =]">

A set of weighted cords designed to entangle.

</Trinket>
`;

const FEAT_SLOTTED = `---
source: Ikuisuus
contentType: feats
---

# Sharpshooter

<Feat
  prerequisite="**Archery** Fighting Style"
  ability="Strength or Dexterity">

You can make shots that others find impossible.

---

- **Bypass Cover.** Your ranged weapon attacks ignore half cover.

</Feat>
`;

/**
 * Metadata fields a round trip must keep.
 *
 * @param {object} record - Generator output
 * @param {string[]} keys - Fields to keep
 * @returns {Record<string, unknown>} Subset
 */
const pick = (record: object, keys: string[]): Record<string, unknown> =>
  Object.fromEntries(keys.map((key) => [key, (record as Record<string, unknown>)[key]]));

describe('readHostTag', () => {
  it('reads a multi-line tag with quoted values and bare flags', () => {
    const lines = ['<Spell', '  level="3"', "  targets='a \"quoted\" word'", '  ritual', '  cost="1 Major Action">', 'Body'];
    expect(readHostTag(lines, 0)).toEqual({
      name: 'Spell',
      attrs: { level: '3', targets: 'a "quoted" word', ritual: true, cost: '1 Major Action' },
      start: 0,
      end: 4,
    });
    expect(readHostTag(['<Feat repeatable>'], 0)?.attrs).toEqual({ repeatable: true });
    expect(readHostTag(['plain text'], 0)).toBeNull();
  });
});

describe('ordinal', () => {
  it.each([
    [1, '1st'],
    [2, '2nd'],
    [3, '3rd'],
    [4, '4th'],
    [11, '11th'],
    [12, '12th'],
    [13, '13th'],
    [21, '21st'],
    [30, '30th'],
  ])('%i → %s', (value, text) => {
    expect(ordinal(value)).toBe(text);
  });
});

describe('unslotSpell', () => {
  it('lets the generator read a converted spell as it read the blockquote', () => {
    const converted = SPELL_SLOTTED;
    expect(converted).toContain('<Spell');
    const before = parseSpellSource(SPELL, 'src/content/en/spells/cone-of-cold.spell.mdx', sharedData);
    const after = parseSpellSource(converted, 'src/content/en/spells/cone-of-cold.spell.mdx', sharedData);
    const keys = ['level', 'school', 'quality', 'castingTime', 'castingTimeRaw', 'range', 'duration', 'concentration', 'components', 'description', 'spellLists', 'tags'];
    expect(pick(after, keys)).toEqual(pick(before, keys));
    expect(pick(after, ['level', 'concentration'])).toEqual({ level: 5, concentration: true });
  });

  it('writes the rarity and the tiers back as the generator reads them', () => {
    const source = '<Spell\n  level="10"\n  rarity="legendary"\n  cost="1 Major Action">\n\nProse.\n\n<Overcast>more.</Overcast>\n\n<Overcast at="6th+">\n\n**Hailfall.**\n\n</Overcast>\n\n</Spell>\n';
    const text = unslotSpell(source);
    expect(text.split('\n').length).toBe(source.split('\n').length);
    expect(text).toContain('> _10th-Level Legendary Spell_\n> **Casting Time**: 1 Major Action\n');
    expect(text).toContain('\nProse.\n\n**Overcast:** more.\n\n**Overcast (6th+):**\n\n**Hailfall.**\n');
    expect(text).not.toMatch(/<\/?(Spell|Overcast)/);
    expect(unslotSpell('<Spell level="cantrip" overcast="one more">\n\nProse.\n\n</Spell>\n')).toBe('> _Cantrip_\n\nProse.\n\n**Overcast:** one more\n');
    expect(unslotSpell('No tag here.')).toBe('No tag here.');
  });

  it('writes the step and the slot level of an Overcast into its lead', () => {
    const source = '<Spell level="3">\n\nProse.\n\n<Overcast per="+1">more.</Overcast>\n\n<Overcast at="5th+" per="+2">\n\nMore still.\nAnd more.\n\n</Overcast>\n\n</Spell>\n';
    const text = unslotSpell(source);
    expect(text.split('\n').length).toBe(source.split('\n').length);
    expect(text).toContain('\n**Overcast (per +1):** more.\n\n**Overcast (5th+) (per +2):**\n\nMore still.\n');
    expect(text).not.toMatch(/<\/?Overcast/);
  });
});

describe('unslotMonster', () => {
  it('lets the generator read a converted sheet as it read the tables', () => {
    const converted = SHEET_SLOTTED;
    expect(converted).toContain('<Monster');
    const path = 'src/content/en/monsters/rotworm.sheet.mdx';
    const [before] = parseMonsterSource(SHEET, path, sharedData) as Record<string, unknown>[];
    const [after] = parseMonsterSource(converted, path, sharedData) as Record<string, unknown>[];
    expect(after).toBeDefined();
    const keys = ['title', 'size', 'creatureType', 'alignment', 'defence', 'hp', 'speed', 'scores', 'saves', 'skills', 'damageResistances', 'damageVulnerabilities', 'conditionImmunities', 'senses', 'languages', 'cr', 'tierBonus', 'tags'];
    expect(pick(after, keys)).toEqual(pick(before, keys));
    expect((after.features as Array<{ name: string }>).map((f) => f.name)).toEqual(
      (before.features as Array<{ name: string }>).map((f) => f.name),
    );
    expect(after.cr).toBe('2');
    expect(after.tierBonus).toBe(1);
  });

  it('restores a tier bonus the converter dropped as derived', () => {
    const text = unslotMonster('<Monster\n  size="Large"\n  type="Beast"\n  alignment="Unaligned"\n  lethality="7"\n  xp="2,900">\n\n<Trait>\n\n#### Bite\n\n</Trait>\n\n</Monster>\n');
    expect(text).toContain('- **Lethality**: 7 (2,900 XP)\n- **Tier Bonus**: +3');
    expect(text).toContain('_Large Beast, Unaligned_');
    expect(text).not.toMatch(/<\/?(Trait|Monster)/);
  });
});

describe('unslotTrinket', () => {
  it('lets the generator read a converted trinket as it read the stat lines', () => {
    const converted = TRINKET_SLOTTED;
    expect(converted).toContain('<Trinket');
    const path = 'src/content/en/items/trinkets/bolas.trinket.mdx';
    const before = parseTrinketSource(TRINKET, path, sharedData) as Record<string, unknown>;
    const after = parseTrinketSource(converted, path, sharedData) as Record<string, unknown>;
    const keys = ['title', 'itemType', 'description', 'damage', 'properties', 'range', 'burden', 'tags'];
    expect(pick(after, keys)).toEqual(pick(before, keys));
    expect(after.itemType).toBe('Adventuring Gear');
    expect(before.weight).toBe('1 burden.');
    expect(after.weight).toBe('1 burden');
  });
});

describe('unslotFeat', () => {
  it('restores the prerequisite line in place and the ability sentence at the end, keeping line count', () => {
    const converted = FEAT_SLOTTED;
    const text = unslotFeat(converted);
    expect(text.split('\n').length).toBe(converted.split('\n').length);
    expect(text).toContain('# Sharpshooter\n\n_Prerequisite: **Archery** Fighting Style_\n');
    expect(text.trimEnd().endsWith('Increase your Strength or Dexterity score by 1.')).toBe(true);
    expect(text).not.toMatch(/<\/?Feat/);
  });
});

describe('featRepeatable', () => {
  it('reads the bare flag and a quoted true, and is false without a tag or flag', () => {
    expect(featRepeatable('# X\n\n<Feat repeatable>\n\nBody.\n\n</Feat>\n')).toBe(true);
    expect(featRepeatable('# X\n\n<Feat\n  category="origin"\n  repeatable="true">\n\n</Feat>\n')).toBe(true);
    expect(featRepeatable('# X\n\n<Feat category="origin">\n\n</Feat>\n')).toBe(false);
    expect(featRepeatable('# X\n\nNo tag.\n')).toBe(false);
  });
});

describe('unslotBloodline', () => {
  it('returns each boon to a collapsible and blanks the rest, keeping line count', () => {
    const source =
      '# Empyrean\n\n<Bloodline>\n\n## Core Features\n\n<Senses>Darkvision</Senses>\n\n<Feature>\n\n### Languages\n\nCommon.\n\n</Feature>\n\n<Boons>\n\n## Boons\n\n<Feature collapsible>\n\n###### Extended Reach <span>6 BP</span>\n\nLonger limbs.\n\n</Feature>\n\n<Feature collapsible open>\n\n###### First Step <span>5 BP</span>\n\nYou move first.\n\n</Feature>\n\n</Boons>\n\n</Bloodline>\n';
    const text = unslotBloodline(source);
    expect(text.split('\n').length).toBe(source.split('\n').length);
    expect(text).toContain('<Collapsible>\n\n###### Extended Reach <span>6 BP</span>');
    expect(text).toContain('<Collapsible open>\n\n###### First Step <span>5 BP</span>');
    expect(text).toContain('</Collapsible>');
    expect(text).not.toMatch(/<\/?(?:Bloodline|Boons|Feature)\b/);
    // a plain core feature wrapper is blanked, not turned into a collapsible
    expect(text).toContain('### Languages');
    // the slot elements stay, since the generator reads the values off them
    expect(text).toContain('<Senses>Darkvision</Senses>');
    expect(unslotBloodline('No tag here.')).toBe('No tag here.');
  });
});

describe('unslotMonster attacks and spell lists', () => {
  it('writes each attack back as its accuracy sentence and blanks the spell list, keeping line count', () => {
    const source =
      '<Monster\n  size="Large"\n  type="Beast"\n  alignment="Unaligned">\n\n<Action>\n\n#### Multiattack\n\n<Attack accuracy="+7" reach="[= 3 stride =]">\n\n##### Lash\n\nOn a hit, 13.\n\n</Attack>\n\n<Attack accuracy="+9" reach="[= 2 stride =]" range="[= 12 stride =]" targets="up to two targets">\n\nOn a hit, 8.\n\n</Attack>\n\n<SpellList spells="omen, chill">\n  <Column label="Cost" values="At Will, 1" />\n</SpellList>\n\n</Action>\n\n</Monster>\n';
    const text = unslotMonster(source);
    expect(text.split('\n').length).toBe(source.split('\n').length);
    expect(text).toContain('\nAccuracy +7, reach [= 3 stride =], one creature.\n');
    expect(text).toContain('\nAccuracy +9, reach [= 2 stride =] or range [= 12 stride =], up to two targets.\n');
    expect(text).toContain('\n##### Lash\n');
    expect(text).not.toMatch(/<\/?(Attack|SpellList|Column|Monster|Action)/);
  });

  it('writes Poise and Stability into the stat table', () => {
    const text = unslotMonster(
      '<Monster\n  size="Large"\n  type="Beast"\n  alignment="Unaligned"\n  defence="14"\n  hitPoints="30"\n  poise="21"\n  stability="×2"\n  speed="[= 6 stride =]">\n\n</Monster>\n',
    );
    expect(text).toContain(
      '| **Defence** | **Deflect** | **Dodge** | **Hit Points** | **Poise** | **Stability** | **Speed** |',
    );
    expect(text).toContain('| 14 |  |  | 30 | 21 | ×2 | [= 6 stride =] |');
  });
});

describe('unslotMonster statlets', () => {
  const STATLETS = [
    '<Statlet',
    '  kind="creature"',
    '  size="Small"',
    '  type="Aberration"',
    '  defence="13"',
    '  deflect="1"',
    '  dodge="2"',
    '  hitPoints="20"',
    '  str="8"',
    '  dex="16"',
    '  con="12"',
    '  wis="10"',
    '  cha="4"',
    '  resistances="Poison">',
    '',
    '##### Drone',
    '',
    '<Trait>',
    '',
    '###### Deathburst',
    '',
    'When reduced to 0 HP, creatures within [= 1 stride =] take [% 1d6 chemical %].',
    '',
    'The burst leaves a stain.',
    '',
    '</Trait>',
    '',
    '<Attack accuracy="+5" reach="[= 1 stride =]" cost="1 Reaction">',
    '',
    '###### Sting',
    '',
    'On a hit, **5 ([% 1d4 +3 poison %])**.',
    '',
    '</Attack>',
    '',
    '</Statlet>',
    '',
    '<Statlet',
    '  kind="object"',
    '  defence="12"',
    '  hitPoints="60"',
    '  damageThreshold="10"',
    '  material="Wax">',
    '',
    '###### Wax Comb',
    '',
    '<Trait>',
    '',
    '###### Sticky',
    '',
    'A creature that touches the comb is restrained.',
    '',
    '</Trait>',
    '',
    '</Statlet>',
    '',
  ].join('\n');

  it('quotes each statlet in place, keeping line count', () => {
    const text = unslotMonster(STATLETS);
    const lines = text.split('\n');
    expect(lines.length).toBe(STATLETS.split('\n').length);
    expect(lines[0]).toBe('> #### Drone');
    expect(lines[2]).toBe('> _Small Aberration_');
    expect(text).not.toMatch(/<\/?(Statlet|Trait|Attack)/);
  });

  it('writes one bullet per feature on its heading line, prefixed by section', () => {
    const lines = unslotMonster(STATLETS).split('\n');
    const source = STATLETS.split('\n');
    expect(lines[source.indexOf('###### Deathburst')]).toBe(
      '> - **Deathburst.** When reduced to 0 HP, creatures within [= 1 stride =] take [% 1d6 chemical %]. The burst leaves a stain.',
    );
    expect(lines[source.indexOf('###### Sting')]).toBe(
      '> - **Reactions — Sting.** Accuracy +5, reach [= 1 stride =], one creature. On a hit, **5 ([% 1d4 +3 poison %])**.',
    );
  });

  it('gives an object the damage threshold table and its material', () => {
    const text = unslotMonster(STATLETS);
    expect(text).toContain('> #### Wax Comb');
    expect(text).toContain(
      '> | **Defence** | **Deflect** | **Dodge** | **Hit Points** | **Damage Threshold** |',
    );
    expect(text).toContain('> - **Material**: Wax');
    expect(text.match(/\| STR \|/g)).toHaveLength(1);
  });

  it('leaves a file without monster or statlet tags untouched', () => {
    expect(unslotMonster('# Plain\n\nText.')).toBe('# Plain\n\nText.');
  });
});
