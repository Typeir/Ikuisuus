/**
 * @fileoverview Turns one sentence into typed tokens.
 *
 * @module lib/rules-grammar/lexer
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import type { TokenType } from 'chevrotain';
import * as T from './tokens';
import type { ProseToken } from './tokens';
import type {
  GrammarVocabulary,
  ProseAtom,
  ProseUnit,
} from './types';

/** A word, a number, a dash or one mark. */
const PIECE = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*|[–—]|\S/gu;

/** Marks that end a part of a sentence. */
const SEPARATORS = new Set([':', ';', '–', '—']);

/** Words that join the damage types of one damage. */
const TYPE_JOINT = new Set([',', 'or', 'and']);

/** Dice in plain text. */
const PLAIN_DICE = /^\d+d\d+$/;

/** Words after a condition that name who has it, or the condition itself. */
const CONDITION_HOLDER = /^(?:condition|target|creature|enem|all|foe)/;

/** Form of a verb that opens a participle phrase. */
const PARTICIPLE = /^(?!\w*thing$|during$)[a-z]{3,}(?:ing|ed)$/;

/**
 * Word or atom before it gets its token type.
 *
 * @property {string} image - Text as written
 * @property {string} word - Lower-case text with plain apostrophes
 * @property {number} start - Offset in the unit
 * @property {number} end - Offset past the last character
 * @property {ProseAtom} [atom] - Typed part, when it is one
 */
interface Piece {
  image: string;
  word: string;
  start: number;
  end: number;
  atom?: ProseAtom;
}

/**
 * Cuts a sentence into words, marks and atoms.
 *
 * @param {ProseUnit} unit - Run of prose
 * @param {{ start: number; end: number }} span - Sentence
 * @returns {Piece[]} Pieces in order
 */
function cutPieces(
  unit: ProseUnit,
  span: { start: number; end: number },
): Piece[] {
  const pieces: Piece[] = [];
  const words = (from: number, to: number): void => {
    for (const match of unit.text.slice(from, to).matchAll(PIECE)) {
      const start = from + match.index;
      pieces.push({
        image: match[0],
        word: match[0].toLowerCase().replace(/’/g, "'"),
        start,
        end: start + match[0].length,
      });
    }
  };

  let cursor = span.start;
  for (const atom of unit.atoms) {
    if (atom.end <= span.start || atom.start >= span.end) continue;
    words(cursor, Math.max(cursor, atom.start));
    const image = unit.text.slice(atom.start, atom.end);
    pieces.push({
      image,
      word: '',
      start: atom.start,
      end: atom.end,
      atom,
    });
    cursor = Math.min(atom.end, span.end);
  }
  words(cursor, span.end);
  return pieces;
}

/**
 * Counts the pieces of a damage phrase such as `fire or dark damage` or `(fire) damage`.
 *
 * @param {Piece[]} pieces - Pieces of the sentence
 * @param {number} at - First piece
 * @param {ReadonlySet<string>} types - Damage types
 * @returns {{ length: number; types: string[] } | null} Phrase, or null when none starts here
 */
function damagePhrase(
  pieces: Piece[],
  at: number,
  types: ReadonlySet<string>,
): { length: number; types: string[] } | null {
  const found: string[] = [];
  let index = at;
  while (index < pieces.length) {
    const { word } = pieces[index];
    if (types.has(word)) found.push(word);
    else if (found.length === 0 || !TYPE_JOINT.has(word)) break;
    index += 1;
  }
  if (pieces[index]?.word === ')') index += 1;
  return found.length > 0 && pieces[index]?.word === 'damage'
    ? { length: index - at + 1, types: found }
    : null;
}

/**
 * Finds the untyped dice shortcode directly before a piece.
 *
 * @param {Piece | undefined} before - Piece before it
 * @returns {{ dice?: string }} Its dice, or nothing
 */
function diceOf(before: Piece | undefined): { dice?: string } {
  return before?.atom?.kind === 'dice' && !before.atom.dice.damageType
    ? { dice: before.atom.dice.dice }
    : {};
}

/**
 * Tells whether a condition word only describes a thing, as in `a poisoned weapon`.
 *
 * @param {Piece[]} pieces - Pieces of the sentence
 * @param {number} at - Condition word
 * @returns {boolean} Whether it does
 */
function describesThing(pieces: Piece[], at: number): boolean {
  const next = pieces[at + 1]?.word ?? '';
  return (
    /^an?$/.test(pieces[at - 1]?.word ?? '') &&
    wordType(next) === T.Word &&
    /^\p{L}/u.test(next) &&
    !CONDITION_HOLDER.test(next)
  );
}

/**
 * Tells whether dice such as `20 (4d8 + 3)` or an amount such as `+ WIS` stand directly before a piece.
 *
 * @param {Piece[]} pieces - Pieces of the sentence
 * @param {number} at - Piece
 * @param {GrammarVocabulary['stats']} stats - Attributes
 * @returns {boolean} Whether they do
 */
function followsDice(
  pieces: Piece[],
  at: number,
  stats: GrammarVocabulary['stats'],
): boolean {
  if (diceOf(pieces[at - 1]).dice) return true;
  if (stats[pieces[at - 1]?.word ?? ''] && pieces[at - 2]?.word === '+') {
    return true;
  }
  let index = at - 1;
  if (pieces[index]?.word === ')') {
    while (index > 0 && pieces[index].word !== '(') index -= 1;
    index += 1;
  }
  return PLAIN_DICE.test(pieces[index]?.word ?? '');
}

/**
 * Finds the token type of a keyword reference.
 *
 * @param {{ namespace?: string; value: string }} keyword - Reference
 * @param {ReadonlySet<string>} conditions - Conditions
 * @returns {{ type: TokenType; term?: string }} Type and term
 */
function keywordType(
  keyword: { namespace?: string; value: string },
  conditions: ReadonlySet<string>,
): { type: TokenType; term?: string } {
  if (keyword.namespace === 'condition' || conditions.has(keyword.value)) {
    return conditions.has(keyword.value)
      ? { type: T.Condition, term: keyword.value }
      : { type: T.Keyword };
  }
  if (keyword.value === 'resist') return { type: T.Resist };
  if (keyword.value === 'briefly') return { type: T.Briefly };
  return { type: T.Keyword };
}

/**
 * Finds the token type of a plain word or mark.
 *
 * @param {string} word - Lower-case word
 * @returns {TokenType} Token type
 */
function wordType(word: string): TokenType {
  const known = T.WORD_TYPES.get(word);
  if (known) return known;
  if (word === ',') return T.Comma;
  if (SEPARATORS.has(word)) return T.Separator;
  if (/^\d/.test(word)) return T.NumberWord;
  if (!/[\p{L}\p{N}]/u.test(word)) return T.Punctuation;
  return PARTICIPLE.test(word) ? T.Participle : T.Word;
}

/**
 * Reads the tokens of one sentence.
 *
 * @param {ProseUnit} unit - Run of prose
 * @param {{ start: number; end: number }} span - Sentence
 * @param {GrammarVocabulary} vocabulary - Terms
 * @returns {ProseToken[]} Tokens, closed by one stop
 */
export function lexSentence(
  unit: ProseUnit,
  span: { start: number; end: number },
  vocabulary: GrammarVocabulary,
): ProseToken[] {
  const types = new Set(vocabulary.damageTypes);
  const conditions = new Set(vocabulary.conditions);
  const pieces = cutPieces(unit, span);
  while (/^[.!?"'”’]$/.test(pieces[pieces.length - 1]?.image ?? '')) {
    pieces.pop();
  }

  const tokens: ProseToken[] = [];
  const push = (
    tokenType: TokenType,
    first: Piece,
    last: Piece,
    extra: Partial<ProseToken> = {},
  ): void => {
    tokens.push({
      image: unit.text.slice(first.start, last.end),
      startOffset: first.start,
      endOffset: last.end - 1,
      tokenType,
      tokenTypeIdx: tokenType.tokenTypeIdx ?? 0,
      index: tokens.length,
      ...extra,
    } as ProseToken);
  };

  for (let at = 0; at < pieces.length; at += 1) {
    const piece = pieces[at];
    const { atom, word } = piece;
    if (atom?.kind === 'dice') {
      const typed = (atom.dice.damageType ?? '')
        .toLowerCase()
        .split(/[^a-z]+/)
        .filter((name) => types.has(name));
      push(T.Dice, piece, piece, {
        dice: `${atom.dice.dice}${atom.dice.modifier ?? ''}`,
        damage:
          typed.length > 0
            ? { dice: atom.dice.dice, types: typed }
            : undefined,
      });
      continue;
    }
    if (atom?.kind === 'unit') {
      push(T.Unit, piece, piece);
      continue;
    }
    if (atom?.kind === 'citation') {
      push(T.Word, piece, piece);
      continue;
    }
    if (atom?.kind === 'keyword') {
      const { type, term } = keywordType(atom.keyword, conditions);
      push(type, piece, piece, { term });
      continue;
    }

    const next = pieces[at + 1];
    const stat = next ? vocabulary.stats[next.word] : undefined;
    if ((word === 'save' || word === 'saves') && stat) {
      push(T.Save, piece, piece);
      continue;
    }
    const phrase = damagePhrase(pieces, at, types);
    if (phrase) {
      push(T.Damage, piece, pieces[at + phrase.length - 1], {
        damage: { ...diceOf(pieces[at - 1]), types: phrase.types },
      });
      at += phrase.length - 1;
      continue;
    }
    if (types.has(word) && followsDice(pieces, at, vocabulary.stats)) {
      push(T.Damage, piece, piece, {
        damage: { ...diceOf(pieces[at - 1]), types: [word] },
      });
      continue;
    }
    if (vocabulary.stats[word]) {
      push(T.Stat, piece, piece, { term: vocabulary.stats[word] });
      continue;
    }
    if (conditions.has(word) && !describesThing(pieces, at)) {
      push(T.Condition, piece, piece, { term: word });
      continue;
    }
    push(wordType(word), piece, piece);
  }

  const end = pieces[pieces.length - 1]?.end ?? span.end;
  push(T.Stop, { image: '', word: '', start: end, end }, {
    image: '',
    word: '',
    start: end,
    end,
  });
  return tokens;
}
