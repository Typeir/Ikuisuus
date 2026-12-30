/**
 * @fileoverview Sample templates for each content kind.
 *
 * @module modules/mdx-editor/domain/sampleTemplates
 * @version 1.0.0
 * @author Typeir
 * @since 2026-08-15
 */

/**
 * Insertable sample template.
 *
 * @property {string} key - Stable identifier
 * @property {string} content - Full MDX source including frontmatter
 */
export interface SampleTemplate {
  key: string;
  content: string;
}

const LOREM = 'Lorem ipsum dolor sit amet, adipiscing consectetur elit.';

const CREATURE = `---
source: Ikuisuus
contentType: monsters
---

# Sample Creature

<Monster
  size="Medium"
  type="Beast"
  alignment="Neutral"
  defence="10 (natural)"
  hitPoints="10 ([% 2d8 +1 %])"
  speed="[= 6 stride =]"
  str="0"
  dex="0"
  con="0"
  wis="0"
  cha="0"
  senses="passive Descry 10"
  lethality="1"
  xp="200"
  tierBonus="+2">

## Traits

<Trait>

#### Lorem Ipsum

${LOREM}

</Trait>

## Attacks

<Attack accuracy="+2" range="[= 1 stride =]">

#### Lorem Strike

On a hit, 3 ([% 1d4 +1 bludgeoning %]).

</Attack>

</Monster>
`;

const HEIRLOOM = `---
source: Ikuisuus
contentType: heirlooms
---

# Sample Heirloom

<Heirloom
  rarity="common"
  attunement="required"
  base="Longsword"
  damage="[% 1d8 slashing %]"
  versatile="[% 1d10 %]"
  burden="[= 2 burden =]">

${LOREM}

<Feature>

#### Lorem Feature

${LOREM}

</Feature>

</Heirloom>
`;

const SPELL = `---
source: Ikuisuus
contentType: spells
aspects:
  - school:evocation
---

# Sample Spell

${LOREM}

---

<Spell
  level="1"
  cost="1 Major Action"
  components="V, S"
  duration="Instantaneous"
  range="[= 6 stride =]"
  targets="one creature">

${LOREM}

<Overcast per="+1">the spell gains [% 1d8 %] damage.</Overcast>

</Spell>

<SpellLists members={["wizard"]} />
`;

const TRINKET = `---
source: Ikuisuus
contentType: trinkets
---

# Sample Trinket

<Trinket category="Adventuring Gear" burden="[= 1 burden =]">

${LOREM}

</Trinket>
`;

const RULE = `---
contentType: rules
source: Ikuisuus
---

# Sample Rule

${LOREM}

## Lorem Section

${LOREM}
`;

const WORLD = `---
source: Ikuisuus
contentType: world
---

# Sample World Page

${LOREM}

## Lorem Section

${LOREM}
`;

/**
 * The insertable samples, in menu order.
 */
export const SAMPLE_TEMPLATES: readonly SampleTemplate[] = [
  { key: 'creature', content: CREATURE },
  { key: 'heirloom', content: HEIRLOOM },
  { key: 'spell', content: SPELL },
  { key: 'trinket', content: TRINKET },
  { key: 'rule', content: RULE },
  { key: 'world', content: WORLD },
];
