/**
 * @fileoverview Moves printed ability scores to the 0-based scale, per the ruling of 12 Nov 2026.
 * @description Dry run by default; `--apply` writes, `--out <file>` saves the
 * report.
 * @remarks Old 10 is new 0, so every absolute score loses 10.
 * @remarks Modifiers, bonuses and penalties to a score stay.
 * @remarks Sheet props convert by pattern and prose by an explicit site list; a
 * miss throws.
 * @remarks Sites that read a score as a quantity or wait on a rework are listed
 * and left alone.
 * @remarks Not idempotent, run once; a second run shifts props again and throws
 * on the prose sites.
 */

import { globSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { emit, mapLines, parseFlags, readText } from './codemod-io.mjs';

/** Content root. */
const EN = 'src/content/en';

/** Content glob for sheet props. */
export const CONTENT_GLOB = `${EN}/**/*.mdx`;

/** Carrying capacity page. */
export const CARRY_FILE = `${EN}/rules/arms-armour-and-burden/encumbrance-and-carrying-capacity.rule.mdx`;

/** Points the scale moves down. */
export const SHIFT = 10;

/** Score prop on a `<Monster>` or `<Statlet>` tag. */
const PROP = /^(\s*(?:str|dex|con|wis|cha)=")(-?\d+)(".*)$/;

/**
 * Writes a number with the corpus minus sign.
 *
 * @param {number} value - Number.
 * @returns {string} Text, U+2212 for negatives.
 */
export function minus(value) {
  return value < 0 ? `−${-value}` : `${value}`;
}

/**
 * Shifts a sheet score prop down by SHIFT.
 *
 * @param {string} line - Source line.
 * @returns {string} Line with the prop value shifted, or the line unchanged.
 */
export function shiftProp(line) {
  const match = PROP.exec(line);
  if (!match) {
    return line;
  }
  return `${match[1]}${Number(match[2]) - SHIFT}${match[3]}`;
}

/**
 * Prose sites holding an absolute score; `count` is how many times `from` must
 * match in the file.
 *
 * @type {ReadonlyArray<{ path: string, from: string, to: string, count: number }>}
 */
export const SITES = [
  { path: 'character-creation/feats/arc-of-obliteration.feat.mdx', from: '**Strength Score 17** or **Dexterity Score 17**', to: '**Strength Score 7** or **Dexterity Score 7**', count: 1 },
  { path: 'character-creation/feats/colossal-weaponmaster.feat.mdx', from: '**Strength Score 17**', to: '**Strength Score 7**', count: 1 },
  { path: 'character-creation/feats/defensive-duelist.feat.mdx', from: '**Dexterity Score 13**', to: '**Dexterity Score 3**', count: 1 },
  { path: 'character-creation/feats/dreadful-discourse.feat.mdx', from: '**Charisma Score 16**', to: '**Charisma Score 6**', count: 1 },
  { path: 'character-creation/feats/fighters-spirit.feat.mdx', from: '**Strength Score 13** or **Dexterity Score 13**', to: '**Strength Score 3** or **Dexterity Score 3**', count: 1 },
  { path: 'character-creation/feats/fighting-styles/great-weapon-fighting.feat.mdx', from: '**Strength Score 15**', to: '**Strength Score 5**', count: 1 },
  { path: 'character-creation/feats/grappler.feat.mdx', from: '**Strength Score 13 (or higher)**', to: '**Strength Score 3 (or higher)**', count: 1 },
  { path: 'character-creation/feats/healer.feat.mdx', from: '**Wisdom Score** 13 or higher', to: '**Wisdom Score** 3 or higher', count: 1 },
  { path: 'character-creation/feats/ire-of-the-revenant.feat.mdx', from: '**Dexterity Score** 19.', to: '**Dexterity Score** 9.', count: 1 },
  { path: 'character-creation/feats/ironeye.feat.mdx', from: '**Dexterity Score** 17,', to: '**Dexterity Score** 7,', count: 1 },
  { path: 'character-creation/feats/natural-warrior.feat.mdx', from: '**Strength Score 13** or **Dexterity Score 13**', to: '**Strength Score 3** or **Dexterity Score 3**', count: 1 },
  { path: 'character-creation/feats/power-attacker.feat.mdx', from: '**Strength Score 18** or **Dexterity Score 18**', to: '**Strength Score 8** or **Dexterity Score 8**', count: 1 },
  { path: 'character-creation/feats/swift-and-steady.feat.mdx', from: '**Dexterity Score 15**', to: '**Dexterity Score 5**', count: 1 },
  { path: 'character-creation/vocations/revenant/spells.list.mdx', from: '**Wisdom Score** of 16', to: '**Wisdom Score** of 6', count: 1 },
  { path: 'items/equipment/armour.rule.mdx', from: '**Strength Score** 13 ', to: '**Strength Score** 3  ', count: 1 },
  { path: 'items/equipment/armour.rule.mdx', from: '**Strength Score** 15 ', to: '**Strength Score** 5  ', count: 2 },
  { path: 'items/equipment/armour.rule.mdx', from: '**Strength Score** 17 ', to: '**Strength Score** 7  ', count: 1 },
  { path: 'items/heirlooms/blackbone-crusher.heirloom.mdx', from: '**Strength Score** 24 or higher', to: '**Strength Score** 14 or higher', count: 1 },
  { path: 'items/heirlooms/carranzas-great-epee.heirloom.mdx', from: '**Strength Score** 20 or higher', to: '**Strength Score** 10 or higher', count: 1 },
  { path: 'items/heirlooms/carranzas-great-epee.heirloom.mdx', from: '**Strength Score** is less than 20', to: '**Strength Score** is less than 10', count: 1 },
  { path: 'items/heirlooms/narvaezs-mighty-quiver.heirloom.mdx', from: 'requires 20 Strength to wield', to: 'requires 10 Strength to wield', count: 1 },
  { path: 'items/heirlooms/narvaezs-mighty-quiver.heirloom.mdx', from: '(**Strength Score** 20 no longer required)', to: '(**Strength Score** 10 no longer required)', count: 1 },
  { path: 'items/heirlooms/the-kalymnos.heirloom.mdx', from: '**Strength Score** 24 or higher', to: '**Strength Score** 14 or higher', count: 1 },
  { path: 'items/heirlooms/the-kalymnos.heirloom.mdx', from: 'must be **24 or higher**', to: 'must be **14 or higher**', count: 1 },
  { path: 'items/heirlooms/tombsteel-skeleton.heirloom.mdx', from: '**Strength Score 15 or higher**', to: '**Strength Score 5 or higher**', count: 1 },
  { path: 'items/heirlooms/tombsteel-skeleton.heirloom.mdx', from: '**Strength Score 14 or lower**', to: '**Strength Score 4 or lower**', count: 1 },
  { path: 'monsters/war-counselor-of-yskeia.sheet.mdx', from: '**Constitution Score** is **25**', to: '**Constitution Score** is **15**', count: 1 },
  { path: 'monsters/war-goddess-yskeia.sheet.mdx', from: 'at least one score equal to or greater than 20', to: 'at least one score equal to or greater than 10', count: 1 },
  { path: 'rules/arcana-and-the-fold/casting-and-the-aspects-of-magic.rule.mdx', from: '**Charisma Score** of 20 (CHA +5)', to: '**Charisma Score** of 10 (CHA +5)', count: 1 },
  { path: 'rules/arms-armour-and-burden/weapon-properties.rule.mdx', from: '**Strength Score** is below 15', to: '**Strength Score** is below 5', count: 1 },
  { path: 'rules/arms-armour-and-burden/weapons-and-dice-levels.rule.mdx', from: '**Strength Score** of 18 or higher', to: '**Strength Score** of 8 or higher', count: 1 },
  { path: 'rules/creatures-critters-and-characters/heroic-awakening/bloodthirsty.rule.mdx', from: '**Strength Score becomes at least 10 + its tier bonus**', to: '**Strength Score becomes at least its tier bonus**', count: 1 },
  { path: 'rules/creatures-critters-and-characters/heroic-awakening/crusading.rule.mdx', from: '**Charisma Score becomes at least 10 + its tier bonus**', to: '**Charisma Score becomes at least its tier bonus**', count: 1 },
  { path: 'rules/creatures-critters-and-characters/monster-stat-blocks.rule.mdx', from: '**Constitution Score** 12 (CON +1)', to: '**Constitution Score** 2 (CON +1)', count: 1 },
  { path: 'spells/agathoss-mirth.spell.mdx', from: '**Wisdom Score** of 4 or less', to: '**Wisdom Score** of −6 or less', count: 1 },
  { path: 'spells/animal-friendship.spell.mdx', from: '**Wisdom Score** is 4 or higher', to: '**Wisdom Score** is −6 or higher', count: 1 },
  { path: 'spells/awaken.spell.mdx', from: '**Wisdom Score** of 3 or less', to: '**Wisdom Score** of −7 or less', count: 1 },
  { path: 'spells/awaken.spell.mdx', from: '**Wisdom Score** of 10 and', to: '**Wisdom Score** of 0 and', count: 1 },
  { path: 'spells/beast-bond.spell.mdx', from: '**Wisdom Score** is 4 or higher', to: '**Wisdom Score** is −6 or higher', count: 1 },
  { path: 'spells/danse-macabre.spell.mdx', from: '**Wisdom Score** becomes 3,', to: '**Wisdom Score** becomes −7,', count: 1 },
  { path: 'spells/detect-thoughts.spell.mdx', from: '**Wisdom Score** of 3 or lower', to: '**Wisdom Score** of −7 or lower', count: 2 },
  { path: 'spells/find-steed.spell.mdx', from: '**Wisdom Score** is 6,', to: '**Wisdom Score** is −4,', count: 1 },
  { path: 'spells/find-steed.spell.mdx', from: '**Wisdom Score** becomes 10,', to: '**Wisdom Score** becomes 0,', count: 1 },
  { path: 'spells/golden-grasp.spell.mdx', from: '**Strength Score** of 26 (STR +8) and a **Dexterity Score** of 10 (DEX +0)', to: '**Strength Score** of 16 (STR +8) and a **Dexterity Score** of 0 (DEX +0)', count: 1 },
  { path: 'spells/mind-blast.spell.mdx', from: '**Wisdom Score** of 2 or lower', to: '**Wisdom Score** of −8 or lower', count: 1 },
  { path: 'spells/sending.spell.mdx', from: '**Wisdom Score** of at least 1 ', to: '**Wisdom Score** of at least −9 ', count: 1 },
  { path: 'spells/telepathy.spell.mdx', from: '**Wisdom Score** of at least 1 ', to: '**Wisdom Score** of at least −9 ', count: 1 },
  { path: 'spells/true-wish.spell.mdx', from: 'Your Strength drops to 3,', to: 'Your Strength drops to −7,', count: 1 },
];

/**
 * Sites left alone with the reason, printed in the report for David to rule on.
 *
 * @type {ReadonlyArray<{ path: string, text: string, reason: string }>}
 */
export const LEFT = [
  { path: 'spells/feeblemind.spell.mdx', text: 'Scores reduced to 1', reason: 'Feeblemind is marked for a rework (11 Nov 2026)' },
  { path: 'items/heirlooms/inverted-kratteous-core.heirloom.mdx', text: 'Constitution Score becomes 25; activates at 25 or higher', reason: 'the Core is marked for a rework (11 Nov 2026)' },
  { path: 'items/heirlooms/dreamcatcher.heirloom.mdx', text: 'roll 4d8, discarding the lowest; replace one ability score', reason: 'the 2.0 roll is 4d4 − 2d4, but whether it replaces or adds is unruled' },
  { path: 'monsters/forlorn-sludgeling.sheet.mdx', text: 'Dexterity Score reduced by 2 (minimum 1); at 0 the creature is petrified', reason: 'floors and a kill at 0 clash with negatives being normal; needs a ruling' },
  { path: 'monsters/war-goddess-yskeia.sheet.mdx', text: 'force damage equal to the sum of their ability scores', reason: 'reads scores as a quantity; the sum is 50 lower on the new scale' },
  { path: 'rules/steel-and-strife/movement-terrain-and-traversal.rule.mdx', text: 'clear a number of strides equal to your Strength Score', reason: 'reads the score as a quantity; 10 strides shorter on the new scale' },
  { path: 'character-creation/vocations/berserker/want-of-freedom.specialization.mdx', text: 'temporary hit points equal to your Constitution Score', reason: 'reads the score as a quantity; David keeps score-reading features on the new scale' },
  { path: 'character-creation/vocations/berserker/want-of-knowledge.specialization.mdx', text: '2d10 + Wisdom Score', reason: 'reads the score as a quantity' },
  { path: 'character-creation/vocations/revenant/rimelord.specialization.mdx', text: 'Revenant level x 2, + Constitution Score', reason: 'reads the score as a quantity' },
  { path: 'rules/steel-and-strife/poise-and-stability.rule.mdx', text: 'level plus Strength Score', reason: 'reads the score as a quantity; printed monster Poise values still assume old scores' },
  { path: 'character-creation/main.mdx', text: 'Standard Array +2', reason: 'a bonus, unchanged' },
];

/**
 * Shifts the band labels and the Strength column of the carrying capacity page
 * down by SHIFT.
 *
 * @param {string} text - Page text.
 * @returns {string} Page text on the new scale.
 */
export function shiftCarry(text) {
  const range = (from, to) => `Strength ${minus(from - SHIFT)}–${minus(to - SHIFT)}`;
  return mapLines(text, (line) => {
    const row = /^\| (\d+)( +)\|(.*)$/.exec(line);
    if (row) {
      const shifted = minus(Number(row[1]) - SHIFT);
      const width = row[1].length + row[2].length;
      return `| ${shifted.padEnd(width)}|${row[3]}`;
    }
    return line.replace(/Strength (\d+)–(\d+)/g, (_, from, to) => range(Number(from), Number(to)));
  });
}

/**
 * Runs the codemod.
 *
 * @param {string[]} paths - Content paths, forward slashes.
 * @param {(path: string) => string} read - File reader.
 * @returns {{ edits: Array<{ path: string, before: string, after: string }>, props: number, sites: number }} File rewrites and counts.
 */
export function run(paths, read) {
  const texts = new Map();
  const originals = new Map();
  const load = (path) => {
    if (!texts.has(path)) {
      const raw = read(path);
      originals.set(path, raw);
      texts.set(path, raw);
    }
    return texts.get(path);
  };
  let props = 0;
  for (const path of paths) {
    const before = read(path);
    if (!/^\s*(?:str|dex|con|wis|cha)="/m.test(before)) {
      continue;
    }
    originals.set(path, before);
    texts.set(
      path,
      mapLines(before, (line) => {
        const next = shiftProp(line);
        if (next !== line) {
          props += 1;
        }
        return next;
      }),
    );
  }
  let sites = 0;
  for (const site of SITES) {
    const path = `${EN}/${site.path}`;
    const text = load(path);
    const found = text.split(site.from).length - 1;
    if (found !== site.count) {
      throw new Error(`${path}: expected ${site.count} of ${JSON.stringify(site.from)}, found ${found}`);
    }
    texts.set(path, text.split(site.from).join(site.to));
    sites += found;
  }
  texts.set(CARRY_FILE, shiftCarry(load(CARRY_FILE)));
  const edits = [...texts].map(([path, after]) => ({ path, before: originals.get(path), after }));
  return { edits, props, sites };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const paths = globSync(CONTENT_GLOB).map((path) => path.replace(/\\/g, '/')).sort();
  const result = run(paths, readText);
  const notes = [
    `## Sheet props shifted: ${result.props}`,
    `## Prose sites shifted: ${result.sites}`,
    '',
    `## Left alone: ${LEFT.length}`,
    ...LEFT.map((item) => `- ${item.path}: ${item.text} (${item.reason})`),
  ];
  emit('codemod-v2-scores', result.edits, parseFlags(process.argv.slice(2)), notes);
}
