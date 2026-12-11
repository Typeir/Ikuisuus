/**
 * @fileoverview Golden and defective spell files for the Overcast rules.
 * @module tests/helpers/spells
 */

/**
 * Writes a spell file around an Overcast section.
 *
 * @param {string} tail - Text placed after the spell prose, inside `<Spell>`
 * @param {string} [level] - Level attribute of the spell
 * @returns {string} File text
 */
export function spell(tail: string, level = '4'): string {
  return ['# Probe', '', '---', '', `<Spell`, `  level="${level}"`, '  cost="1 Major Action">', '', 'Targets save CON, halving [% 8d8 fire %].', '', tail, '', '</Spell>', ''].join('\n');
}

/** Step clause on the inline form. */
export const STEP = '<Overcast per="+1">the spell gains [% 1d8 %] damage.</Overcast>';

/** Named mode behind a slot level gate, on the block form. */
export const MODE = [
  '<Overcast at="6th+">',
  '',
  '<Feature targets="creatures within a [= 8 stride;ADJ =]-radius sphere">',
  '',
  '#### Hollowing',
  '',
  'Targets save CON, halving [% 8d8 fire %].',
  'The corpses are hollowed out.',
  '',
  '</Feature>',
  '',
  '</Overcast>',
].join('\n');

/** Table behind a slot level gate, on the block form. */
export const TABLE = ['<Overcast at="5th+">', '', '| Slot Level | Duration |', '| ---------- | -------- |', '| 5th+       | 8 hours  |', '| 9th        | Forever  |', '', '</Overcast>'].join('\n');

/** Golden spells: every one passes every Overcast rule. */
export const GOLDEN: Readonly<Record<string, string>> = {
  none: spell('The spell ends early when dispelled.'),
  step: spell(STEP),
  stepAndMode: spell(`${STEP}\n\n${MODE}`),
  bothGates: spell('<Overcast at="5th+" per="+2">the aura gains [% 1d6 %] healing.</Overcast>'),
  closedGate: spell('<Overcast at="9th">the effect becomes indefinite.</Overcast>'),
  namedInline: spell('<Overcast per="+1">**Agony.** the threshold gains [= 20 hit points =].</Overcast>\n\n<Overcast at="9th+">**Rigor.** the threshold gains [= 20 hit points =].</Overcast>'),
  table: spell(TABLE),
  twoLines: spell('<Overcast per="+1">\n\nwake one additional creature.\nThe agate is consumed regardless.\n\n</Overcast>'),
  cantrip: spell('<Scaling>\n\n**(5th/11th/17th):** the damage increases by [% 1d6 %] at each step.\n\n</Scaling>', 'cantrip'),
};

/** The form the tree was found in: gates as bold text and heading spans. */
export const AS_FOUND = spell(
  [
    '<Overcast>',
    '',
    '**(per +1):** the spell gains [% 1d8 %] damage.',
    '',
    '<Feature targets="creatures within a sphere">',
    '',
    '#### Hollowing <span>6th+</span>',
    '',
    'Targets save CON.',
    '',
    '</Feature>',
    '',
    '<Feature targets="creatures within a cube">',
    '',
    '#### Finality <span>8th+</span>',
    '',
    'Targets save CON.',
    '',
    '</Feature>',
    '</Overcast>',
  ].join('\n'),
);
