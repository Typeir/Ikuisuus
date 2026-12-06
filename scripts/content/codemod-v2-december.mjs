/**
 * @fileoverview Carries David's rulings of 1 Dec 2026 into the content.
 * @description Dry run by default; `--apply` writes, `--out <file>` saves the
 * report.
 * @remarks Vulnerability is negative damage reduction, and the toppling strike
 * deals Posture Damage one for one.
 * @remarks Help removes a condition and no longer gives advantage.
 * @remarks Dead levels 4, 8, 12 and 16 print a STUB, and Sleight of Hand is
 * Legerdemain.
 * @remarks Not idempotent; a second run throws on the exact edits.
 */

import { globSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { emit, parseFlags, readText } from './codemod-io.mjs';
import { run as runExact } from './codemod-v2-rules.mjs';

/** Content root. */
const EN = 'src/content/en';

/** Content glob. */
export const CONTENT_GLOB = `${EN}/**/*.mdx`;

/** Vocation pages. */
const VOCATION = /\/vocations\/[^/]+\/[^/]+\.vocation\.mdx$/;

/** Damage page. */
const DAMAGE = `${EN}/rules/steel-and-strife/damage.rule.mdx`;

/** Actions page. */
const ACTIONS = `${EN}/rules/steel-and-strife/actions-in-combat.rule.mdx`;

/** Attack alterations page. */
const ALTERATIONS = `${EN}/rules/steel-and-strife/attack-alterations.rule.mdx`;

/** Levels that carry no vocation progression and print a stub. */
export const DEAD_LEVELS = [4, 8, 12, 16];

/** The corpus stub line. */
export const STUB_LINE = '- STUB — rules text pending.';

/** Heading of a dead level's feature block. */
export const STUB_HEADING = '## [STUB]';

/** Old damage reduction bullet. */
const OLD_DR =
  '- **Damage reduction.** Subtracted from incoming damage of the stated scope, before resistance and vulnerability. Multiple sources of damage reduction add together. It cannot reduce damage below 0 unless the granting feature states a different minimum.';

/** Ladder damage reduction, ruled 23 Nov 2026. */
const NEW_DR =
  '- **Damage reduction.** A small number against a stated damage type. Each point steps the attack’s weapon dice down one rung of the [dice ladder](/rules/arms-armour-and-burden/weapons-and-dice-levels), then subtracts 1 from the total. A die stepped past the bottom of the ladder deals 1. Multiple sources of damage reduction add together. It cannot reduce damage below 0 unless the granting feature states a different minimum.';

/** Resistance section on the ladder, vulnerability as ruled 1 Dec 2026. */
const NEW_RESISTANCE = [
  '## Resistance and Vulnerability',
  '',
  'Resistance and damage reduction are one stat.',
  '',
  '- **Resistance** to a damage type is damage reduction against that type.',
  '- **Vulnerability** is negative damage reduction: each point steps the dice up one rung, then adds 1 to the total.',
  '- **Immunity** is high damage reduction.',
  '- If an effect deals multiple damage types, apply damage reduction separately to each type before summing.',
  '',
  '---',
  '',
  '## Healing',
].join('\n');

/** Toppling strike section. */
const TOPPLING = [
  '## Toppling Strike',
  '',
  'A toppling strike is made with whatever you are wielding.',
  '',
  '- It lands without an attack roll.',
  '- It deals no damage. What it would have dealt is dealt to the target’s [Poise](/rules/steel-and-strife/poise-and-stability) instead, point for point, as **Posture Damage**.',
  '',
  '---',
  '',
  '## Restrain',
].join('\n');

/** Old Help bullets. */
const OLD_HELP = [
  '- You can lend your aid to another creature in the completion of a task.',
  '- The creature you aid gains advantage on the next ability check it makes to perform the task you are helping with, provided that it makes that check before the end of your round.',
  '- Alternatively, you can aid a friendly creature attacking a creature within [= 1 stride =] of you. If you do so, the first attack roll made against that target before the end of your round is made with advantage.',
].join('\n');

/** Help as ruled 12 Nov and 1 Dec 2026. */
const NEW_HELP = [
  '- You remove one condition from a creature, whatever its source.',
  '- Against a condition with a count, you remove one point of it.',
].join('\n');

/**
 * Exact rule edits, except the resistance edit, which is built at run time from
 * the page.
 *
 * @type {ReadonlyArray<{ path: string, ruling: string, from: string, to: string, count: number }>}
 */
export const EDITS = [
  { path: DAMAGE, ruling: 'ladder damage reduction (23 Nov 2026)', from: OLD_DR, to: NEW_DR, count: 1 },
  { path: ALTERATIONS, ruling: 'toppling strike: Poise only, one for one, auto-lands', from: '## Restrain', to: TOPPLING, count: 1 },
  { path: ACTIONS, ruling: 'Help removes one condition and gives no advantage', from: OLD_HELP, to: NEW_HELP, count: 1 },
];

/**
 * Replaces the resistance section, heading to the Healing heading.
 *
 * @param {string} text - Damage page, `\n` line endings.
 * @returns {string} Page with the section on the ladder.
 */
export function rewriteResistance(text) {
  const section = /## Resistance and Vulnerability\n[\s\S]*?\n## Healing/;
  if (!section.test(text)) {
    throw new Error('resistance section not found');
  }
  return text.replace(section, () => NEW_RESISTANCE);
}

/**
 * Rewrites the Help row of the actions table, keeping the cell width.
 *
 * @param {string} text - Actions page.
 * @returns {string} Page with the new summary.
 */
export function rewriteHelpRow(text) {
  const from = 'An ally gains advantage on the task you aid.';
  const to = 'You remove one condition from a creature.';
  if (text.split(from).length !== 2) {
    throw new Error('Help row not found');
  }
  return text.replace(from, () => to.padEnd(from.length));
}

/**
 * Renames the skill in a text and leaves lower-case plain English alone.
 *
 * @param {string} text - Page text.
 * @returns {{ text: string, count: number }} Rewritten text and replacements made.
 */
export function renameSkill(text) {
  let count = 0;
  const next = text
    .replace(/\| Sleight of Hand \|/g, () => {
      count += 1;
      return '| Legerdemain     |';
    })
    .replace(/Sleight of Hand/g, () => {
      count += 1;
      return 'Legerdemain';
    })
    .replace(/a sleight of hand check/g, () => {
      count += 1;
      return 'a Legerdemain check';
    });
  return { text: next, count };
}

/**
 * Removes the dead levels from a level list.
 *
 * @param {string} list - Levels as written, such as `4, 6, 8, 12, 14, 16`.
 * @returns {number[]} Levels that still give a feat.
 */
export function liveLevels(list) {
  return list
    .split(',')
    .map((item) => Number(item.trim()))
    .filter((level) => Number.isInteger(level) && level > 0 && !DEAD_LEVELS.includes(level));
}

/**
 * Builds a feature block.
 *
 * @param {number} level - Level of the block.
 * @param {string[]} body - Body lines.
 * @returns {string} Block text.
 */
export function featureBlock(level, body) {
  return [`<Feature collapsible level="${level}">`, '', ...body, '', '</Feature>'].join('\n');
}

/**
 * Stubs a vocation's dead levels and keeps its other feat levels.
 *
 * @param {string} text - Vocation page, `\n` line endings.
 * @returns {{ text: string, stubs: number, kept: number[] }} Rewritten page, stub blocks written and feat levels kept.
 */
export function stubDeadLevels(text) {
  let kept = [];
  let next = text.replace(/(<Progression\b[^>]*?) feats="([^"]*)"/, (_, head, list) => {
    kept = liveLevels(list);
    return kept.length ? `${head} feats="${kept.join(', ')}"` : head;
  });
  let stubs = 0;
  const block = /<Feature collapsible level="(4|8|12|16)">\n\n## Feat\n\n[\s\S]*?\n\n<\/Feature>/g;
  next = next.replace(block, (_, level) => {
    stubs += 1;
    const others = DEAD_LEVELS.filter((dead) => dead !== Number(level));
    const single = [...text.matchAll(block)].length > 1;
    const repeat = single ? [] : ['', `Repeat at levels **${others.slice(0, -1).join(', ')} and ${others.at(-1)}**.`];
    return featureBlock(Number(level), [STUB_HEADING, '', STUB_LINE, ...repeat]);
  });
  const blockLevels = [...text.matchAll(block)].map((match) => Number(match[1]));
  const extra = kept.filter((level) => blockLevels.length > 0 && level < 19);
  if (extra.length) {
    const again = extra.length > 1 ? ['', `You gain this feature again at level **${extra.slice(1).join(', ')}**.`] : [];
    const feat = featureBlock(extra[0], ['## Feat', '', 'You gain a **[feat of your choice](/character-creation/feats)**.', ...again]);
    const later = [...next.matchAll(/<Feature collapsible level="(\d+)">/g)].find((match) => Number(match[1]) > extra[0]);
    if (!later) {
      throw new Error('no place for the kept feat block');
    }
    next = `${next.slice(0, later.index)}${feat}\n\n${next.slice(later.index)}`;
  }
  return { text: next, stubs, kept };
}

/**
 * Runs the codemod.
 *
 * @param {string[]} paths - Content paths, forward slashes.
 * @param {(path: string) => string} read - File reader.
 * @returns {{ edits: Array<{ path: string, before: string, after: string }>, renamed: number, stubs: number, kept: string[] }} File rewrites and counts.
 */
export function run(paths, read) {
  const exact = new Map(runExact(EDITS, read).edits.map((edit) => [edit.path, edit.after]));
  exact.set(DAMAGE, rewriteResistance(exact.get(DAMAGE)));
  exact.set(ACTIONS, rewriteHelpRow(exact.get(ACTIONS)));
  const edits = [];
  let renamed = 0;
  let stubs = 0;
  const kept = [];
  for (const path of paths) {
    const before = read(path);
    let text = exact.get(path) ?? before;
    const skill = renameSkill(text);
    text = skill.text;
    renamed += skill.count;
    if (VOCATION.test(path)) {
      const dead = stubDeadLevels(text);
      text = dead.text;
      stubs += dead.stubs;
      if (dead.kept.length) {
        kept.push(`${path.split('/').at(-2)}: ${dead.kept.join(', ')}`);
      }
    }
    edits.push({ path, before, after: text });
  }
  return { edits, renamed, stubs, kept };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const paths = globSync(CONTENT_GLOB).map((path) => path.replace(/\\/g, '/')).sort();
  const result = run(paths, readText);
  emit('codemod-v2-december', result.edits, parseFlags(process.argv.slice(2)), [
    `## Skill renames: ${result.renamed}`,
    `## Stub blocks written: ${result.stubs}`,
    '## Feat levels kept',
    ...result.kept.map((item) => `- ${item}`),
  ]);
}
