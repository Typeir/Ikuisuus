/**
 * @fileoverview Turns each vocation's saving throw line into its three stat proficiencies.
 * @description Dry run by default; `--apply` writes, `--out <file>` saves the
 * report.
 * @remarks Saves add TB by default, so the line lists scores, Proficient in the
 * first and Familiar in the other two.
 * @remarks The picks are Claude's, made on David's word of 1 Dec 2026 and
 * waiting on his review.
 * @remarks Not idempotent on the rules page; a second run throws there.
 */

import { pathToFileURL } from 'node:url';
import { emit, parseFlags, readText } from './codemod-io.mjs';

/** Vocations folder. */
const ROOT = 'src/content/en/character-creation/vocations';

/** Abilities page, home of the Stat Proficiency section. */
export const ABILITIES = 'src/content/en/rules/the-measure-of-the-self/abilities-and-skills.rule.mdx';

/** Line the vocation rule goes after. */
export const ANCHOR = '- Expert needs a feat and a score of 20.\n';

/** The rule that reads a vocation's list. */
export const RULE = '- A vocation lists three abilities. Its characters are Proficient in the first and Familiar in the other two.\n';

/**
 * Stat proficiencies per vocation, Proficient first.
 *
 * @type {Readonly<Record<string, readonly [string, string, string]>>}
 */
export const PICKS = {
  bard: ['Charisma', 'Dexterity', 'Wisdom'],
  berserker: ['Strength', 'Constitution', 'Charisma'],
  druid: ['Wisdom', 'Strength', 'Dexterity'],
  esper: ['Wisdom', 'Charisma', 'Constitution'],
  monk: ['Dexterity', 'Strength', 'Charisma'],
  paladin: ['Strength', 'Charisma', 'Wisdom'],
  pilgrim: ['Wisdom', 'Charisma', 'Strength'],
  revenant: ['Strength', 'Wisdom', 'Constitution'],
  rogue: ['Dexterity', 'Wisdom', 'Charisma'],
  scion: ['Charisma', 'Constitution', 'Wisdom'],
  shaman: ['Wisdom', 'Constitution', 'Charisma'],
  strider: ['Dexterity', 'Wisdom', 'Strength'],
  tinker: ['Wisdom', 'Dexterity', 'Strength'],
  villein: ['Charisma', 'Wisdom', 'Dexterity'],
  warrior: ['Strength', 'Dexterity', 'Constitution'],
  wizard: ['Wisdom', 'Charisma', 'Dexterity'],
};

/**
 * Path of a vocation's page.
 *
 * @param {string} slug - Vocation slug.
 * @returns {string} Content path.
 */
export function vocationPath(slug) {
  return `${ROOT}/${slug}/${slug}.vocation.mdx`;
}

/**
 * Rewrites the `saves` prop of a vocation page, keeping any bold wrapper.
 *
 * @param {string} text - Vocation page.
 * @param {readonly [string, string, string]} picks - Abilities, Proficient first.
 * @returns {string} Page with the three abilities listed.
 */
export function rewriteSaves(text, picks) {
  const line = /^(\s*saves=")(\*\*)?[^"]*?(\*\*)?(")[ \t]*$/m;
  if (!line.test(text)) {
    throw new Error('no saves prop');
  }
  const list = `${picks[0]}, ${picks[1]} and ${picks[2]}`;
  return text.replace(line, (_, head, open, close, tail) => `${head}${open ?? ''}${list}${close ?? ''}${tail}`);
}

/**
 * Runs the codemod.
 *
 * @param {(path: string) => string} read - File reader.
 * @returns {{ edits: Array<{ path: string, before: string, after: string }> }} File rewrites.
 */
export function run(read) {
  const edits = Object.entries(PICKS).map(([slug, picks]) => {
    const path = vocationPath(slug);
    const before = read(path);
    return { path, before, after: rewriteSaves(before, picks) };
  });
  const before = read(ABILITIES);
  if (before.split(ANCHOR).length !== 2 || before.includes(RULE)) {
    throw new Error(`${ABILITIES}: anchor missing or rule already present`);
  }
  edits.push({ path: ABILITIES, before, after: before.replace(ANCHOR, () => `${ANCHOR}${RULE}`) });
  return { edits };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const result = run(readText);
  emit('codemod-v2-vocation-stats', result.edits, parseFlags(process.argv.slice(2)), [
    '## Picks, Proficient first',
    ...Object.entries(PICKS).map(([slug, picks]) => `- ${slug}: ${picks.join(', ')}`),
  ]);
}
