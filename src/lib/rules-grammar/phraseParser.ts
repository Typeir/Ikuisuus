/**
 * @fileoverview Parts the sentence templates share.
 *
 * @module lib/rules-grammar/phraseParser
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import {
  EmbeddedActionsParser,
  tokenMatcher,
  type TokenType,
} from 'chevrotain';
import { effectOf } from './effects';
import * as T from './tokens';
import type { ProseToken } from './tokens';
import type { EffectTerm, Subject } from './types';

/** Verb that makes others save, as in `causes targets to save`. */
const CAUSE = /^(?:caus|forc)(?:es?|ing)$/i;

/**
 * Finds where the lead of a sentence ends and the part that holds a token begins.
 *
 * @param {readonly ProseToken[]} tokens - Tokens of the sentence
 * @param {number} pivot - Index of the token the main part is built on
 * @returns {number} Index of the first token of the main part
 */
function leadLength(tokens: readonly ProseToken[], pivot: number): number {
  if (tokenMatcher(tokens[pivot - 1] ?? tokens[pivot], T.To)) {
    const cause = tokens
      .slice(0, pivot)
      .findLastIndex(({ image }) => CAUSE.test(image));
    if (cause > 0) return cause + 1;
  }
  let at = pivot;
  while (at > 0 && !tokenMatcher(tokens[at - 1], T.Separator)) {
    if (at < pivot && tokenMatcher(tokens[at], T.And) && at + 1 === pivot) break;
    at -= 1;
  }
  if (tokenMatcher(tokens[pivot - 1] ?? tokens[pivot], T.And)) return pivot - 1;
  return at;
}

/**
 * Parts the sentence templates share.
 */
export abstract class PhraseParser extends EmbeddedActionsParser {
  /** Text the tokens were read from. */
  protected text = '';

  /** Index of the first token after the lead. */
  protected cut = 0;

  /**
   * Builds the parser.
   */
  constructor() {
    super(T.TOKEN_TYPES, { maxLookahead: 2, skipValidations: false });
  }

  /**
   * Hands the parser one sentence.
   *
   * @param {string} text - Text of the unit
   * @param {ProseToken[]} tokens - Tokens of the sentence
   * @param {TokenType | null} pivot - Token the main part is built on
   * @returns {boolean} False when the sentence has no such token
   */
  public load(
    text: string,
    tokens: ProseToken[],
    pivot: TokenType | null,
  ): boolean {
    this.text = text;
    this.input = tokens;
    if (!pivot) {
      this.cut = 0;
      return true;
    }
    const at = tokens.findIndex((token) => tokenMatcher(token, pivot));
    if (at === -1) return false;
    this.cut = leadLength(tokens, at);
    return true;
  }

  /** Index of the next token. */
  protected at(): number {
    return (this.LA(1) as ProseToken).index;
  }

  /**
   * Whether the next token has one of the types.
   *
   * @param {...TokenType} types - Token types
   * @returns {boolean} True on a match
   */
  protected sees(...types: TokenType[]): boolean {
    return types.some((type) => tokenMatcher(this.LA(1), type));
  }

  /** Words before the main part. */
  protected lead = this.RULE('lead', (): EffectTerm | undefined => {
    const tokens: ProseToken[] = [];
    this.MANY({
      GATE: () => this.at() < this.cut,
      DEF: () => tokens.push(this.CONSUME(T.Any) as ProseToken),
    });
    return this.ACTION(() =>
      tokens.length > 0
        ? effectOf(
            this.text,
            tokenMatcher(tokens[tokens.length - 1], T.Separator)
              ? tokens.slice(0, -1)
              : tokens,
          )
        : undefined,
    );
  });

  /** Words up to the end of the sentence. */
  protected rest = this.RULE('rest', (): EffectTerm => {
    const tokens: ProseToken[] = [];
    this.AT_LEAST_ONE(() => tokens.push(this.CONSUME(T.Any) as ProseToken));
    return this.ACTION(() => effectOf(this.text, tokens));
  });

  /** A verb and the words after it. */
  protected predicate = this.RULE('predicate', (): EffectTerm => {
    const tokens: ProseToken[] = [];
    this.OPTION(() => tokens.push(this.CONSUME(T.And) as ProseToken));
    this.OR([
      { ALT: () => tokens.push(this.CONSUME(T.VerbStart) as ProseToken) },
      { ALT: () => tokens.push(this.CONSUME(T.Keyword) as ProseToken) },
      { ALT: () => tokens.push(this.CONSUME(T.Condition) as ProseToken) },
      { ALT: () => tokens.push(this.CONSUME(T.Negation) as ProseToken) },
    ]);
    this.MANY(() => tokens.push(this.CONSUME(T.Any) as ProseToken));
    return this.ACTION(() => effectOf(this.text, tokens));
  });

  /** A verb phrase, or a new subject with its verb. */
  protected consequence = this.RULE('consequence', (): EffectTerm => {
    return this.OR([
      { ALT: () => this.SUBRULE(this.predicate) },
      {
        ALT: () => {
          const tokens = [
            this.OR1([
              { ALT: () => this.CONSUME(T.Determiner) },
              { ALT: () => this.CONSUME(T.Head) },
            ]) as ProseToken,
          ];
          this.AT_LEAST_ONE(() =>
            tokens.push(this.CONSUME(T.Any) as ProseToken),
          );
          return this.ACTION(() => effectOf(this.text, tokens));
        },
      },
    ]);
  });

  /** Who a template acts on, such as `Creatures in the sphere`. */
  protected subject = this.RULE('subject', (stops: TokenType[]): Subject => {
    const tokens: ProseToken[] = [];
    this.OPTION(() => tokens.push(this.CONSUME(T.And) as ProseToken));
    this.MANY1(() => tokens.push(this.CONSUME(T.Determiner) as ProseToken));
    this.OR([
      { ALT: () => tokens.push(this.CONSUME(T.Head) as ProseToken) },
      { ALT: () => tokens.push(this.CONSUME(T.Word) as ProseToken) },
      { ALT: () => tokens.push(this.CONSUME(T.Condition) as ProseToken) },
    ]);
    this.MANY2({
      GATE: () =>
        !this.sees(...stops, T.Negation, T.Unless) &&
        !(this.sees(T.To) && tokenMatcher(this.LA(2), T.Save)),
      DEF: () => tokens.push(this.CONSUME(T.Any) as ProseToken),
    });
    return this.ACTION(() => {
      const { text, conditions } = effectOf(
        this.text,
        tokenMatcher(tokens[0], T.And) ? tokens.slice(1) : tokens,
      );
      return {
        targets: text,
        ...(conditions.length > 0 ? { having: conditions } : {}),
      };
    });
  });
}
