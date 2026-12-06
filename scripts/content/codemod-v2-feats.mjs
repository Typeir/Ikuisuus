/**
 * @fileoverview Strips ability score gains from feats, per the ruling confirmed on 1 Dec 2026.
 * @description Dry run by default; `--apply` writes, `--out <file>` saves the
 * report.
 * @remarks Scores grow by +1 a level and no feat gives any, so the `ability`
 * prop and the prose gains go.
 * @remarks The Ability Score Improvement feat is deleted and every vocation
 * line that offered it offers a feat.
 */

import { globSync, rmSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { emit, parseFlags, readText } from './codemod-io.mjs';

/** Character creation folder. */
const ROOT = 'src/content/en/character-creation';

/** Files the codemod scans. */
export const CONTENT_GLOB = `${ROOT}/**/*.mdx`;

/** The feat that only gave scores. */
export const DELETED_FEAT = `${ROOT}/feats/ability-score-improvement.feat.mdx`;

/** A vocation's offer of the deleted feat, in every wording the corpus uses. */
const OFFER = /(?:the|an) \*{0,2}(?:\[Ability Score Improvement feat\]\([^)]*\)|Ability Score Improvement feat)\*{0,2} or another /g;

/** The clause that kept a granted Fighting Style from giving a score. */
const NO_GAIN = / ?When you gain a Fighting Style this way, you do not increase an ability score\./g;

/**
 * Exact edits on the feat index pages, each matching once; an empty `to`
 * deletes the text.
 *
 * @type {ReadonlyArray<{ path: string, from: string, to: string }>}
 */
export const EXACT = [
  {
    path: `${ROOT}/feats/main.mdx`,
    from: 'you choose from the available feats, including the repeatable Ability Score Improvement feat.',
    to: 'you choose from the available feats.',
  },
  {
    path: `${ROOT}/feats/main.mdx`,
    from: 'These include combat abilities, skill enhancements, and the repeatable **Ability Score Improvement** feat that increases your ability scores.',
    to: 'These include combat abilities and skill enhancements.',
  },
  {
    path: `${ROOT}/feats/main.mdx`,
    from: 'Some feats (such as **Ability Score Improvement**) explicitly allow multiple selections',
    to: 'Some feats explicitly allow multiple selections',
  },
  {
    path: `${ROOT}/feats/main.mdx`,
    from: 'Feats marked **Repeatable** — such as **Ability Score Improvement** — may be selected',
    to: 'Feats marked **Repeatable** may be selected',
  },
  { path: `${ROOT}/feats/lucky.feat.mdx`, from: 'Increase **Any ability score** by 1.\n\n', to: '' },
  { path: `${ROOT}/feats/anima-warrior.feat.mdx`, from: 'Increase **any** of your scores by 1.\n\n', to: '' },
  {
    path: `${ROOT}/feats/refusal-of-fate.feat.mdx`,
    from: 'When you select this feat, increase your **Any ability score** by 1.\n\n',
    to: '',
  },
];

/**
 * Starts of whole paragraphs deleted with the blank line after them.
 *
 * @type {ReadonlyArray<{ path: string, starts: string }>}
 */
export const PARAGRAPHS = [
  { path: `${ROOT}/feats/main.mdx`, starts: '**Half-Feats**:' },
  { path: `${ROOT}/feats/fighting-styles/main.mdx`, starts: '**Vocations that grant a Fighting Style**' },
  { path: `${ROOT}/feats/fighting-styles/main.mdx`, starts: 'When you select a Fighting Style as a standalone feat' },
];

/**
 * Removes the `ability` prop from every `<Feat>` tag in a text.
 *
 * @param {string} text - Feat page, `\n` line endings.
 * @returns {{ text: string, removed: number }} Rewritten text and props removed.
 */
export function dropAbilityProp(text) {
  const lines = text.split('\n');
  const out = [];
  let removed = 0;
  for (const line of lines) {
    const own = /^\s+ability="[^"]*"(>?)\s*$/.exec(line);
    if (own) {
      removed += 1;
      if (own[1]) {
        out[out.length - 1] = `${out[out.length - 1]}>`;
      }
      continue;
    }
    const inline = line.replace(/(<Feat\b[^>]*?) ability="[^"]*"/, '$1');
    if (inline !== line) {
      removed += 1;
    }
    out.push(inline);
  }
  return { text: out.join('\n'), removed };
}

/**
 * Deletes a paragraph and the blank line after it.
 *
 * @param {string} text - Page text, `\n` line endings.
 * @param {string} starts - Start of the paragraph's line.
 * @returns {string} Text without the paragraph.
 */
export function dropParagraph(text, starts) {
  const lines = text.split('\n');
  const index = lines.findIndex((line) => line.startsWith(starts));
  if (index < 0) {
    throw new Error(`missing paragraph: ${starts}`);
  }
  const count = lines[index + 1]?.trim() === '' ? 2 : 1;
  lines.splice(index, count);
  return lines.join('\n');
}

/**
 * Runs the codemod.
 *
 * @param {string[]} paths - Content paths, forward slashes.
 * @param {(path: string) => string} read - File reader.
 * @returns {{ edits: Array<{ path: string, before: string, after: string }>, props: number, offers: number, clauses: number }} File rewrites and counts.
 */
export function run(paths, read) {
  const edits = [];
  let props = 0;
  let offers = 0;
  let clauses = 0;
  for (const path of paths) {
    if (path === DELETED_FEAT) {
      continue;
    }
    const before = read(path);
    let text = before.replace(/\r\n/g, '\n');
    const dropped = dropAbilityProp(text);
    text = dropped.text;
    props += dropped.removed;
    text = text.replace(OFFER, () => {
      offers += 1;
      return 'a ';
    });
    text = text
      .split('\n')
      .filter((line) => {
        const rest = line.replace(NO_GAIN, '');
        if (rest !== line) {
          clauses += 1;
        }
        return !(rest !== line && rest.trim() === '');
      })
      .map((line) => line.replace(NO_GAIN, ''))
      .join('\n');
    for (const edit of EXACT.filter((item) => item.path === path)) {
      if (text.split(edit.from).length !== 2) {
        throw new Error(`${path}: expected 1 of ${JSON.stringify(edit.from.slice(0, 50))}`);
      }
      text = text.replace(edit.from, () => edit.to);
    }
    for (const item of PARAGRAPHS.filter((entry) => entry.path === path)) {
      text = dropParagraph(text, item.starts);
    }
    const after = before.includes('\r\n') ? text.replace(/\n/g, '\r\n') : text;
    edits.push({ path, before, after });
  }
  return { edits, props, offers, clauses };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const flags = parseFlags(process.argv.slice(2));
  const paths = globSync(CONTENT_GLOB).map((path) => path.replace(/\\/g, '/')).sort();
  const result = run(paths, readText);
  emit('codemod-v2-feats', result.edits, flags, [
    `## Feat ability props removed: ${result.props}`,
    `## Vocation offers of the deleted feat rewritten: ${result.offers}`,
    `## Fighting Style no-gain clauses removed: ${result.clauses}`,
    `## Deleted file: ${DELETED_FEAT}`,
  ]);
  if (flags.apply) {
    rmSync(DELETED_FEAT, { force: true });
  }
}
