/**
 * @fileoverview Reads the terms a run of tokens states.
 *
 * @module lib/rules-grammar/effects
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { tokenMatcher } from 'chevrotain';
import * as T from './tokens';
import type { ProseToken } from './tokens';
import type { DamageTerm, EffectTerm } from './types';

/**
 * Text between the first and the last token.
 *
 * @param {string} text - Text of the unit
 * @param {readonly ProseToken[]} tokens - Tokens in order
 * @returns {string} The words as written, or an empty text
 */
export function wordsOf(text: string, tokens: readonly ProseToken[]): string {
  const last = tokens[tokens.length - 1];
  return last
    ? text
        .slice(tokens[0].startOffset, (last.endOffset ?? last.startOffset) + 1)
        .replace(/\s+/g, ' ')
    : '';
}

/**
 * Collects the damage, conditions and saves a run of tokens states.
 *
 * @description A negation covers the rest of its part of the sentence, and a condition after `already` is one the target has.
 *
 * @param {string} text - Text of the unit
 * @param {readonly ProseToken[]} tokens - Tokens in order
 * @returns {EffectTerm} The effect
 */
export function effectOf(
  text: string,
  tokens: readonly ProseToken[],
): EffectTerm {
  const damage: DamageTerm[] = [];
  const conditions = new Set<string>();
  const having = new Set<string>();
  const saves = new Set<string>();
  let negated = false;

  tokens.forEach((token, index) => {
    if (tokenMatcher(token, T.Separator)) negated = false;
    if (tokenMatcher(token, T.Negation)) negated = true;
    if (negated) return;
    if (token.damage) damage.push(token.damage);
    if (tokenMatcher(token, T.Condition) && token.term) {
      const present = /^already$/i.test(tokens[index - 1]?.image ?? '');
      (present ? having : conditions).add(token.term);
    }
    const stat = tokens[index + 1]?.term;
    if (tokenMatcher(token, T.Save) && stat) saves.add(stat);
  });

  return {
    text: wordsOf(text, tokens),
    damage,
    conditions: [...conditions],
    ...(having.size > 0 ? { having: [...having] } : {}),
    saves: [...saves],
    brief: tokens.some((token) => tokenMatcher(token, T.Briefly)),
  };
}
