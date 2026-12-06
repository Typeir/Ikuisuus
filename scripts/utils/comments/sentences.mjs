/**
 * @fileoverview Finds where the first sentence of a comment ends.
 *
 * @module scripts/utils/comments/sentences
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

/**
 * Limits of one sentence.
 *
 * @typedef {object} SentenceOptions
 * @property {number} [words] - Words before the next comma ends the sentence, 12 when absent
 * @property {number} [from] - Offset the prose starts at, 0 when absent
 */

/**
 * Words a first sentence may run before the next comma ends it.
 */
export const WORD_BUDGET = 12;

const TERMINATORS = '.!?';
const HARD_BREAK = ':';
const CLOSERS = ')"\']';
const LIST_MARKER = /^[ \t]*(?:\d+\.|[-*+])[ \t]/;
const ABBREVIATION = /(?:^|[\s([])(?:e\.g|i\.e|cf|vs|viz|approx|et al)$/i;

/**
 * Finds the first terminator or spaced colon, and the commas before it.
 *
 * @param {string} text - Prose, possibly multi-line
 * @returns {{ end: number, keep: boolean, commas: number[] }} Cut index, or -1, and whether the break character stays
 */
function scan(text) {
  /** @type {number[]} */
  const commas = [];
  const nothing = { end: -1, keep: true, commas: [] };
  let i = 0;
  let depth = 0;
  let lineStart = true;
  while (i < text.length) {
    if (lineStart) {
      lineStart = false;
      const marker = LIST_MARKER.exec(text.slice(i));
      if (marker) {
        i += marker[0].length;
        continue;
      }
    }
    const c = text[i];
    if (c === '\n') {
      lineStart = true;
      i += 1;
      continue;
    }
    if (c === '`') {
      let run = 0;
      while (text[i + run] === '`') run += 1;
      const close = text.indexOf('`'.repeat(run), i + run);
      if (close === -1) return nothing;
      i = close + run;
      continue;
    }
    if (c === '{' || c === '[') {
      depth += 1;
      i += 1;
      continue;
    }
    if (c === '}' || c === ']') {
      depth = Math.max(0, depth - 1);
      i += 1;
      continue;
    }
    const spaced = /\s/.test(text[i + 1] ?? ' ');
    if (depth === 0 && spaced && c === HARD_BREAK) return { end: i, keep: false, commas };
    if (depth === 0 && spaced && c === ',') commas.push(i);
    if (depth === 0 && TERMINATORS.includes(c)) {
      let j = i;
      while (j < text.length && TERMINATORS.includes(text[j])) j += 1;
      const single = c === '.' && j - i === 1;
      while (j < text.length && CLOSERS.includes(text[j])) j += 1;
      const next = text[j];
      const ends = next === undefined || /\s/.test(next);
      if (ends && !(single && ABBREVIATION.test(text.slice(0, i)))) {
        return { end: j, keep: true, commas };
      }
      i = j;
      continue;
    }
    i += 1;
  }
  return { end: -1, keep: true, commas };
}

/**
 * Finds the first comma past the word budget.
 *
 * @param {string} text - Prose
 * @param {number[]} commas - Offsets of its commas
 * @param {number} words - Word budget
 * @param {number} from - Offset the prose starts at
 * @returns {number} Cut index, or -1
 */
function budgetEnd(text, commas, words, from) {
  if (!words) return -1;
  for (const at of commas) {
    if (at > from && (text.slice(from, at).match(/\S+/g) ?? []).length >= words) return at;
  }
  return -1;
}

/**
 * Index just past the first sentence terminator, or -1 without one.
 *
 * @param {string} text - Prose, possibly multi-line
 * @returns {number} Cut index
 */
export function firstSentenceEnd(text) {
  return scan(text).end;
}

/**
 * Index of the first break, and whether the break character itself is kept.
 *
 * @param {string} text - Prose, possibly multi-line
 * @param {SentenceOptions} [options] - Word budget and prose start
 * @returns {{ end: number, keep: boolean }} Cut index and break handling
 */
export function firstBreakEnd(text, options = {}) {
  const { words = WORD_BUDGET, from = 0 } = options;
  const { end, keep, commas } = scan(text);
  const budget = budgetEnd(text, commas, words, from);
  if (end === -1 && budget === -1) return { end: -1, keep: true };
  const best =
    end !== -1 && (budget === -1 || end < budget) ? { end, keep } : { end: budget, keep: false };
  if (best.end >= text.length) return best;
  const earlier = firstBreakEnd(text.slice(0, best.end).trimEnd(), options);
  return earlier.end === -1 ? best : earlier;
}

/**
 * Text up to and including its first sentence terminator.
 *
 * @param {string} text - Prose
 * @param {SentenceOptions} [options] - Word budget and prose start
 * @returns {string} First sentence, or the text when it has no break
 */
export function firstSentence(text, options = {}) {
  const { end, keep } = firstBreakEnd(text, options);
  if (end === -1) return text;
  return keep ? text.slice(0, end) : text.slice(0, end).trimEnd();
}
