/**
 * @fileoverview Sentence templates of the Damocles rules prose.
 *
 * @module lib/rules-grammar/parser
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { type TokenType } from 'chevrotain';
import { effectOf } from './effects';
import { SaveParser } from './saveParser';
import * as T from './tokens';
import type { ProseToken } from './tokens';
import type { ClauseBody } from './types';

/**
 * Parser of one sentence.
 */
class SentenceParser extends SaveParser {
  /**
   * Builds the parser tables.
   */
  constructor() {
    super();
    this.performSelfAnalysis();
  }

  /** `They can [# kw:resist #] {Stat} [at advantage] [when …]`. */
  public resist = this.RULE('resist', (): ClauseBody => {
    const lead = this.SUBRULE(this.lead);
    const who = this.SUBRULE(this.subject, { ARGS: [[T.Can]] });
    this.CONSUME(T.Can);
    this.CONSUME(T.Resist);
    const stat = this.OPTION1(() => this.CONSUME(T.Stat) as ProseToken);
    let advantage = false;
    this.OPTION2(() => {
      this.CONSUME(T.At);
      this.CONSUME(T.Advantage);
      advantage = true;
    });
    const when = this.OPTION3(() => {
      this.CONSUME(T.When);
      return this.SUBRULE(this.rest);
    });
    this.CONSUME(T.Stop);
    return { rule: 'resist', ...who, stat: stat?.term, advantage, lead, when };
  });

  /** `{Targets} gain a bonus {dice} to {rolls}`. */
  public adjustment = this.RULE('adjustment', (): ClauseBody => {
    const lead = this.SUBRULE(this.lead);
    const who = this.SUBRULE(this.subject, { ARGS: [[T.Gain]] });
    this.CONSUME(T.Gain);
    this.CONSUME(T.Determiner);
    const sign = this.CONSUME(T.Adjust);
    const dice = this.CONSUME(T.Dice) as ProseToken;
    this.CONSUME(T.To);
    const rolls = this.SUBRULE(this.rest);
    this.CONSUME(T.Stop);
    return {
      rule: 'adjustment',
      sign: sign.image.toLowerCase() === 'penalty' ? 'penalty' : 'bonus',
      dice: dice.dice ?? '',
      ...who,
      lead,
      rolls,
    };
  });

  /** `When targets {outcome} on {roll}, you can sway or chance {…}`. */
  public sway = this.RULE('sway', (): ClauseBody => {
    this.CONSUME(T.When);
    const tokens: ProseToken[] = [];
    this.AT_LEAST_ONE({
      GATE: () => this.at() < this.cut - 1,
      DEF: () => tokens.push(this.CONSUME(T.Any) as ProseToken),
    });
    this.CONSUME(T.Comma);
    this.CONSUME(T.You);
    this.CONSUME(T.Can);
    this.MANY({
      GATE: () => !this.sees(T.Sway, T.Separator, T.Negation),
      DEF: () => this.CONSUME1(T.Any),
    });
    const verb = this.CONSUME(T.Sway);
    const effect = this.SUBRULE(this.rest);
    this.CONSUME(T.Stop);
    return this.ACTION(() => ({
      rule: 'sway' as const,
      verb:
        verb.image.toLowerCase() === 'sway'
          ? ('sway' as const)
          : ('chance' as const),
      when: effectOf(this.text, tokens),
      effect,
    }));
  });

  /** `{effect} briefly`. */
  public briefly = this.RULE('briefly', (): ClauseBody => {
    const tokens: ProseToken[] = [];
    this.AT_LEAST_ONE({
      GATE: () => !this.sees(T.Briefly),
      DEF: () => tokens.push(this.CONSUME(T.Any) as ProseToken),
    });
    tokens.push(this.CONSUME(T.Briefly) as ProseToken);
    this.CONSUME(T.Stop);
    return this.ACTION(() => ({
      rule: 'briefly' as const,
      effect: effectOf(this.text, tokens),
    }));
  });

  /** `{Something} gains {…}` and `{…} increases by {…}` in an Overcast. */
  public growth = this.RULE('growth', (): ClauseBody => {
    this.CONSUME(T.Determiner);
    this.AT_LEAST_ONE({
      GATE: () => !this.sees(T.Gain, T.Increase, T.Comma, T.Negation),
      DEF: () => this.CONSUME(T.Any),
    });
    const form = this.OR([
      {
        ALT: () => {
          this.CONSUME(T.Gain);
          return 'gain' as const;
        },
      },
      {
        ALT: () => {
          this.CONSUME(T.Increase);
          return 'increase' as const;
        },
      },
    ]);
    const effect = this.SUBRULE(this.rest);
    this.CONSUME(T.Stop);
    return { rule: 'overcast', form, effect };
  });

  /** `target one additional creature` in an Overcast. */
  public addition = this.RULE('addition', (): ClauseBody => {
    const tokens: ProseToken[] = [];
    this.AT_LEAST_ONE({
      GATE: () =>
        !this.sees(T.NumberWord, T.Separator, T.Negation, T.When, T.Unless),
      DEF: () => this.CONSUME1(T.Any),
    });
    tokens.push(this.CONSUME(T.NumberWord) as ProseToken);
    tokens.push(this.CONSUME(T.Additional) as ProseToken);
    this.AT_LEAST_ONE1(() => tokens.push(this.CONSUME2(T.Any) as ProseToken));
    this.CONSUME(T.Stop);
    return this.ACTION(() => ({
      rule: 'overcast' as const,
      form: 'additional' as const,
      effect: effectOf(this.text, tokens),
    }));
  });
}

/** The one parser instance; its tables are built once. */
let parser: SentenceParser | null = null;

/**
 * Parses one sentence with the first template that covers all of it.
 *
 * @param {string} text - Text of the unit
 * @param {ProseToken[]} tokens - Tokens of the sentence
 * @param {boolean} overcast - Whether the sentence stands in an `<Overcast>`
 * @returns {ClauseBody | null} The clause, or null when no template covers the sentence
 */
export function parseTokens(
  text: string,
  tokens: ProseToken[],
  overcast: boolean,
): ClauseBody | null {
  parser ??= new SentenceParser();
  const active = parser;
  const attempts: Array<[TokenType | null, () => ClauseBody]> = [
    [T.Save, () => active.save()],
    [T.Failing, () => active.verdict()],
    [T.Saving, () => active.verdict()],
    [T.Resist, () => active.resist()],
    [T.Adjust, () => active.adjustment()],
    [T.Sway, () => active.sway()],
    [T.Briefly, () => active.briefly()],
    ...(overcast
      ? ([
          [null, () => active.growth()],
          [null, () => active.addition()],
        ] as Array<[null, () => ClauseBody]>)
      : []),
  ];
  for (const [pivot, attempt] of attempts) {
    if (!active.load(text, tokens, pivot)) continue;
    const clause = attempt();
    if (active.errors.length === 0) return clause;
  }
  return null;
}
