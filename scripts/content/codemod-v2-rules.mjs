/**
 * @fileoverview Writes the ruled Damocles 2.0 changes into the rules pages.
 * @description Dry run by default. Pass `--apply` to write, `--out <file>` to save the report.
 * Every edit is an exact string with the number of times it must match. A miss throws.
 * Each edit names the ruling it carries. Nothing here is unruled.
 */

import { pathToFileURL } from 'node:url';
import { emit, parseFlags, readText } from './codemod-io.mjs';

/** Rules folder. */
const RULES = 'src/content/en/rules';

/** Attack page. */
const ATTACK = `${RULES}/steel-and-strife/making-an-attack.rule.mdx`;

/** Defence page. */
const DEFENCE = `${RULES}/steel-and-strife/defence-dodge-and-deflect.rule.mdx`;

/** Conditions page. */
const CONDITIONS = `${RULES}/steel-and-strife/conditions.rule.mdx`;

/** Deeds page. */
const DEEDS = `${RULES}/steel-and-strife/deeds-grit-and-misdeeds.rule.mdx`;

/** Poise page. */
const POISE = `${RULES}/steel-and-strife/poise-and-stability.rule.mdx`;

/** Checks page. */
const CHECKS = `${RULES}/the-measure-of-the-self/checks-and-rolls.rule.mdx`;

/** Abilities page. */
const ABILITIES = `${RULES}/the-measure-of-the-self/abilities-and-skills.rule.mdx`;

/** Progression page. */
const PROGRESSION = `${RULES}/the-measure-of-the-self/character-progression.rule.mdx`;

/** Weapon properties page. */
const PROPERTIES = `${RULES}/arms-armour-and-burden/weapon-properties.rule.mdx`;

/** Character creation page. */
const CREATION = 'src/content/en/character-creation/main.mdx';

/** Old modifier table, score 0 to 30. */
const OLD_MODIFIER_TABLE = [
  '| Score | Modifier |',
  '| ----: | :------: |',
  '|   0–1 |    −5    |',
  '|   2–3 |    −4    |',
  '|   4–5 |    −3    |',
  '|   6–7 |    −2    |',
  '|   8–9 |    −1    |',
  '| 10–11 |    +0    |',
  '| 12–13 |    +1    |',
  '| 14–15 |    +2    |',
  '| 16–17 |    +3    |',
  '| 18–19 |    +4    |',
  '| 20–21 |    +5    |',
  '| 22–23 |    +6    |',
  '| 24–25 |    +7    |',
  '| 26–27 |    +8    |',
  '| 28–29 |    +9    |',
  '|    30 |   +10    |',
].join('\n');

/**
 * Builds the modifier table on the 0-based scale, the same span shifted by 10.
 *
 * @returns {string} Markdown table, score −10 to 20.
 */
export function modifierTable() {
  const sign = (value) => (value < 0 ? `−${-value}` : `${value}`);
  const rows = [];
  for (let low = -10; low <= 18; low += 2) {
    const modifier = Math.floor(low / 2);
    const label = `${sign(low)}–${sign(low + 1)}`;
    const shown = modifier < 0 ? `−${-modifier}` : `+${modifier}`;
    rows.push(`| ${label.padStart(7)} | ${shown.padStart(5).padEnd(8)} |`);
  }
  rows.push(`| ${'20'.padStart(7)} | ${'+10'.padStart(5).padEnd(8)} |`);
  return ['|   Score | Modifier |', '| ------: | :------: |', ...rows].join(
    '\n',
  );
}

/**
 * Stat proficiency section, from the rulings of 11 to 13 Nov 2026.
 *
 * @type {ReadonlyArray<string>}
 */
export const STAT_PROFICIENCY = [
  '### Stat Proficiency',
  '',
  'A creature can be Familiar, Proficient, Expert or Savant in an ability. The rank adds to the score itself.',
  '',
  '| Rank       | Added to the score    |',
  '| ---------- | --------------------- |',
  '| Familiar   | Half TB, rounded down |',
  '| Proficient | TB                    |',
  '| Expert     | 2 × TB                |',
  '| Savant     | 3 × TB                |',
  '',
  '- Expert needs a feat and a score of 20.',
  '- Savant needs a score of 50. Only a feature that names it grants it.',
  '',
  '---',
  '',
];

/**
 * Exact edits, each with its ruling and the number of times `from` must match.
 *
 * @type {ReadonlyArray<{ path: string, ruling: string, from: string, to: string, count: number }>}
 */
export const EDITS = [
  {
    path: ATTACK,
    ruling: 'an attack must exceed Defence, a tie misses',
    from: "If the total equals or exceeds the target's Defence, the attack hits.",
    to: "If the total exceeds the target's Defence, the attack hits. A tie misses.",
    count: 1,
  },
  {
    path: DEFENCE,
    ruling: 'a tie misses; Defence = 10 + TB + Deflect + Dodge (12 Nov 2026)',
    from: 'Defence is the number an attack roll must equal or exceed to hit. Defence is the sum of a base of 10, Deflect and Dodge.',
    to: 'Defence is the number an attack roll must exceed to hit. Defence is the sum of a base of 10, the tier bonus, Deflect and Dodge.',
    count: 1,
  },
  {
    path: DEFENCE,
    ruling:
      'Defence = 10 + TB + Deflect + Dodge; Defence is a reflex (12 Nov 2026)',
    from: 'Defence = 10 + Deflect + Dodge.\n\n- 10 is the base. Every creature and object has it.',
    to: 'Defence = 10 + TB + Deflect + Dodge.\n\n- 10 is the base. Every creature and object has it.\n- TB is the tier bonus.\n- Defence is a reflex.',
    count: 1,
  },
  {
    path: DEFENCE,
    ruling: 'example recomputed for 10 + TB + Deflect + Dodge',
    from: 'Deflect 0 and Dodge −2 give Defence 8.',
    to: 'TB 1, Deflect 0 and Dodge −2 give Defence 9.',
    count: 1,
  },
  {
    path: DEFENCE,
    ruling: 'unconscious keeps Deflect and TB, loses Dodge (12 Nov 2026)',
    from: '- [# kw:condition:incapacitated #]: Dodge is 0.\n',
    to: '- [# kw:condition:incapacitated #]: Dodge is 0.\n- [# kw:condition:unconscious #]: Dodge is 0. Deflect and TB stay.\n',
    count: 1,
  },
  {
    path: DEFENCE,
    ruling: 'a tie misses',
    from: '- Attack roll equal to or above Defence: hit.',
    to: '- Attack roll above Defence: hit. A tie misses.',
    count: 1,
  },
  {
    path: DEFENCE,
    ruling: 'derived from 10 + TB + Deflect + Dodge with one part off',
    from: '- Unavoidable attack: resolved against 10 + Deflect.\n- Unblockable attack: resolved against 10 + Dodge.\n- Unavoidable and unblockable attack: resolved against 10.',
    to: '- Unavoidable attack: resolved against 10 + TB + Deflect.\n- Unblockable attack: resolved against 10 + TB + Dodge.\n- Unavoidable and unblockable attack: resolved against 10 + TB.',
    count: 1,
  },
  {
    path: CONDITIONS,
    ruling:
      'staggered removes the reaction and limits movement to 1 stride (23 Nov 2026)',
    from: '## Staggered\n\n- Sufferers **can’t take reactions**.\n',
    to: '## Staggered\n\n- Sufferers **can’t take reactions**.\n- Sufferers’ **movement is limited to [= 1 stride =]**.\n',
    count: 1,
  },
  {
    path: DEEDS,
    ruling:
      'Grit once per round; misdeed-bought effects cannot be gritted (11 and 12 Nov 2026)',
    from: '- Grit must be declared **before** the roll. Once the die stops, the moment has passed.\n',
    to: '- Grit must be declared **before** the roll. Once the die stops, the moment has passed.\n- A creature can declare Grit **once per round**.\n- Anything bought with a **Misdeed** cannot be gritted. The Game Director can spend a Misdeed to make any part of a creature’s kit a Misdeed.\n',
    count: 1,
  },
  {
    path: POISE,
    ruling: 'Poise is never below the creature’s level (12 Nov 2026)',
    from: 'Poise may be further enhanced by other features.\n',
    to: 'Poise may be further enhanced by other features.\nPoise is never lower than the creature’s level (or lethality).\n',
    count: 1,
  },
  {
    path: CHECKS,
    ruling: 'five stats (shipped Sep 2026)',
    from: 'For a complete list of the six ability scores',
    to: 'For a complete list of the five ability scores',
    count: 1,
  },
  {
    path: CHECKS,
    ruling:
      'saves add TB by default; a save tying the DC fails (12 and 24 Nov 2026)',
    from: '3. Add your tier bonus if you are proficient in that saving throw.\n4. Compare the total to the DC set by the effect.\n\nEach vocation grants proficiency in at least two saving throws. Monster stat blocks list any saving throw proficiencies the creature has.\n',
    to: '3. Add your tier bonus.\n4. Compare the total to the DC set by the effect. The total must exceed the DC; a tie fails.\n',
    count: 1,
  },
  {
    path: ABILITIES,
    ruling: 'five stats (shipped Sep 2026)',
    from: 'Every creature in Damocles has six ability scores',
    to: 'Every creature in Damocles has five ability scores',
    count: 1,
  },
  {
    path: ABILITIES,
    ruling: 'five stats (shipped Sep 2026)',
    from: '## The Six Ability Scores',
    to: '## The Five Ability Scores',
    count: 1,
  },
  {
    path: ABILITIES,
    ruling:
      'scores start at 0, modifier is the score halved, rounded down; stat drain never kills (12 Nov 2026)',
    from: 'The ability **modifier** is what you actually add to rolls. To derive it without a table: subtract 10 from the score, then divide by 2 rounding down.\n\n$$\\text{Modifier} = \\left\\lfloor \\frac{\\text{Score} - 10}{2} \\right\\rfloor$$\n',
    to: 'The ability **modifier** is what you actually add to rolls. To derive it without a table: halve the score, rounding down.\n\n$$\\text{Modifier} = \\left\\lfloor \\frac{\\text{Score}}{2} \\right\\rfloor$$\n\nA score of 0 is the baseline. A score can fall below 0, and losing score never kills a creature.\n',
    count: 1,
  },
  {
    path: ABILITIES,
    ruling: 'modifier table shifted to the 0-based scale',
    from: OLD_MODIFIER_TABLE,
    to: modifierTable(),
    count: 1,
  },
  {
    path: ABILITIES,
    ruling:
      'stat ranks: half TB, TB, 2 TB, 3 TB on the score; Expert at 20, Savant at 50; saves add TB',
    from: '### Strength\n\n',
    to: `${STAT_PROFICIENCY.join('\n')}### Strength\n\n`,
    count: 1,
    first: true,
  },
  {
    path: PROGRESSION,
    ruling:
      '+1 to a score every level, feats give no scores (confirmed 1 Dec 2026)',
    from: '- On leveling up, characters increase their **vocation level**, gaining new features, spells, hit points, and abilities according to their chosen vocation.\n',
    to: '- On leveling up, characters increase their **vocation level**, gaining new features, spells, hit points, and abilities according to their chosen vocation.\n- On leveling up, characters add **+1 to one ability score** of their choice. Feats never increase ability scores.\n',
    count: 1,
  },
  {
    path: PROPERTIES,
    ruling: 'Hammered weapons shoot off DEX (24 Nov 2026)',
    from: 'A ranged weapon without Finesse uses STR. |',
    to: 'A ranged weapon without Finesse uses STR; a Hammered weapon uses DEX. |',
    count: 1,
  },
  {
    path: PROPERTIES,
    ruling: 'Tackling drops from 4 strides to 3 (14 Sep 2026)',
    from: 'The target is displaced [= 4 stride =] away from you.',
    to: 'The target is displaced [= 3 stride =] away from you.',
    count: 1,
  },
  {
    path: CREATION,
    ruling:
      'five stats; standard array 5, 4, 3, 1, −1; rolling 3d4 minus 2d4 (12 Nov 2026)',
    from: 'Determine your six ability scores.',
    to: 'Determine your five ability scores.',
    count: 1,
  },
  {
    path: CREATION,
    ruling: 'standard array 5, 4, 3, 1, −1 (12 Nov 2026)',
    from: '**15, 14, 13, 12, 10, 8**',
    to: '**5, 4, 3, 1, −1**',
    count: 1,
  },
  {
    path: CREATION,
    ruling: 'rolling 3d4 minus 2d4 per stat (12 Nov 2026)',
    from: 'Roll **[% 4d6 %]**, drop the lowest die, six times.',
    to: 'Roll **[% 3d4 %]** and subtract **[% 2d4 %]**, five times.',
    count: 1,
  },
];

/**
 * Counts non-overlapping occurrences of a string.
 *
 * @param {string} text - Haystack.
 * @param {string} needle - Needle.
 * @returns {number} Occurrences.
 */
export function countOf(text, needle) {
  return text.split(needle).length - 1;
}

/**
 * Applies the edits to a set of files.
 *
 * @param {ReadonlyArray<typeof EDITS[number]>} edits - Edits to apply.
 * @param {(path: string) => string} read - File reader.
 * @returns {{ edits: Array<{ path: string, before: string, after: string }>, applied: Array<{ path: string, ruling: string }> }} File rewrites and the rulings applied.
 */
export function run(edits, read) {
  const texts = new Map();
  const originals = new Map();
  const applied = [];
  for (const edit of edits) {
    if (!texts.has(edit.path)) {
      const raw = read(edit.path);
      originals.set(edit.path, raw);
      texts.set(edit.path, raw.replace(/\r\n/g, '\n'));
    }
    const text = texts.get(edit.path);
    const found = countOf(text, edit.from);
    if (edit.first ? found < 1 : found !== edit.count) {
      throw new Error(
        `${edit.path}: expected ${edit.count} of ${JSON.stringify(edit.from.slice(0, 60))}, found ${found}`,
      );
    }
    texts.set(
      edit.path,
      edit.first
        ? text.replace(edit.from, () => edit.to)
        : text.split(edit.from).join(edit.to),
    );
    applied.push({ path: edit.path, ruling: edit.ruling });
  }
  const rewrites = [...texts].map(([path, after]) => {
    const before = originals.get(path);
    return {
      path,
      before,
      after: before.includes('\r\n') ? after.replace(/\n/g, '\r\n') : after,
    };
  });
  return { edits: rewrites, applied };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const result = run(EDITS, readText);
  const notes = [
    '## Rulings applied',
    ...result.applied.map((item) => `- ${item.path}: ${item.ruling}`),
  ];
  emit(
    'codemod-v2-rules',
    result.edits,
    parseFlags(process.argv.slice(2)),
    notes,
  );
}
