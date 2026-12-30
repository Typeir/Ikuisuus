/**
 * @fileoverview Finds the term a misspelled word is closest to.
 *
 * @module scripts/metadata/consistency/closestTerm
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { levenshteinDistance } from '@/modules/library/application/use-cases/findNearestRoute.levenshtein';

/** Shortest word that can be a misspelled term. */
const SHORTEST = 4;

/** Shortest term that allows two edits. */
const LONG = 8;

/**
 * Counts the edits between two words; two letters that changed places are one edit.
 *
 * @param {string} word - Word
 * @param {string} term - Term
 * @returns {number} Edits
 */
function editsBetween(word: string, term: string): number {
  if (word.length === term.length) {
    const at = [...word].findIndex((letter, index) => letter !== term[index]);
    const swapped = `${word.slice(0, at)}${word[at + 1]}${word[at]}${word.slice(at + 2)}`;
    if (swapped === term) return 1;
  }
  return levenshteinDistance(word, term);
}

/**
 * Finds the term nearest to a word that is not a term.
 *
 * @param {string} word - Lower-case word
 * @param {Iterable<string>} terms - Known terms
 * @returns {string | null} Term one edit away, two for a long term; null when none is
 */
export function closestTerm(
  word: string,
  terms: Iterable<string>,
): string | null {
  if (word.length < SHORTEST) return null;
  let best: { term: string; distance: number } | null = null;
  for (const term of terms) {
    if (term === word) return null;
    const allowed = term.length >= LONG ? 2 : 1;
    if (Math.abs(term.length - word.length) > allowed) continue;
    const distance = editsBetween(word, term);
    if (distance <= allowed && (!best || distance < best.distance)) {
      best = { term, distance };
    }
  }
  return best?.term ?? null;
}
