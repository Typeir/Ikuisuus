/**
 * @fileoverview Writes test sentences with typed values.
 *
 * @module tests/unit/src/lib/rules-grammar/proseFixture
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import {
  readProse,
  type ClauseBody,
  type GrammarVocabulary,
  type ProseAtom,
  type ProseUnit,
} from '@/lib/rules-grammar';

/** Terms the tests read with. */
export const VOCABULARY: GrammarVocabulary = {
  stats: {
    str: 'str',
    dex: 'dex',
    con: 'con',
    wis: 'wis',
    cha: 'cha',
    strength: 'str',
    constitution: 'con',
    wisdom: 'wis',
  },
  damageTypes: ['fire', 'frost', 'dark', 'poison', 'psychic', 'bludgeoning'],
  conditions: ['blinded', 'charmed', 'frightened', 'grappled', 'prone'],
};

/** Typed value in the notation of the content. */
const SHORTCODE = /\[([%=#]) (.+?) [%=#]\]/g;

/**
 * Reads one shortcode as an atom.
 *
 * @param {string} mark - Mark after the bracket
 * @param {string} inner - Text between the marks
 * @param {number} start - Offset in the clean text
 * @returns {{ text: string; atom: ProseAtom }} Placeholder and atom
 */
function atomOf(
  mark: string,
  inner: string,
  start: number,
): { text: string; atom: ProseAtom } {
  const words = inner.split(' ');
  if (mark === '%') {
    const text = '‹DICE›';
    const damageType = words.slice(1).join(' ') || undefined;
    return {
      text,
      atom: {
        kind: 'dice',
        dice: { dice: words[0], damageType },
        start,
        end: start + text.length,
      },
    };
  }
  if (mark === '=') {
    const text = '‹UNIT›';
    return {
      text,
      atom: {
        kind: 'unit',
        unit: { value: Number(words[0]), unit: words[1] },
        start,
        end: start + text.length,
      },
    };
  }
  const text = '‹KEYWORD›';
  const path = inner.replace(/^kw:/, '').split(':');
  const value = path[path.length - 1].toLowerCase();
  return {
    text,
    atom: {
      kind: 'keyword',
      keyword: {
        value,
        display: value,
        ...(path.length > 1 ? { namespace: path[0] } : {}),
      },
      start,
      end: start + text.length,
    },
  };
}

/**
 * Reads a sentence with content shortcodes into a prose unit.
 *
 * @param {string} source - Sentence as the corpus writes it, without markdown
 * @returns {ProseUnit} Clean text with its atoms
 */
export function prose(source: string): ProseUnit {
  const atoms: ProseAtom[] = [];
  let text = '';
  let cursor = 0;
  for (const match of source.matchAll(SHORTCODE)) {
    text += source.slice(cursor, match.index);
    const read = atomOf(match[1], match[2], text.length);
    atoms.push(read.atom);
    text += read.text;
    cursor = match.index + match[0].length;
  }
  return { text: text + source.slice(cursor), atoms };
}

/**
 * Reads the clause of one sentence.
 *
 * @param {string} source - Sentence
 * @returns {ClauseBody | null} Clause, or null when no template covers it
 */
export function clauseOf(source: string): ClauseBody | null {
  return readProse(prose(source), VOCABULARY)[0].clause;
}
