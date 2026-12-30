/**
 * @fileoverview Sentence templates of the saves.
 *
 * @module lib/rules-grammar/saveParser
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { tokenMatcher } from 'chevrotain';
import { effectOf, wordsOf } from './effects';
import { PhraseParser } from './phraseParser';
import * as T from './tokens';
import type { ProseToken } from './tokens';
import type {
  ClauseBody,
  EffectTerm,
  SaveOutcomeKind,
  Subject,
} from './types';

/**
 * Templates that state a save or its result.
 */
export abstract class SaveParser extends PhraseParser {
  /** `against DC 15`, `against DC 10 + CON + TB`. */
  protected difficulty = this.RULE('difficulty', (): string => {
    const tokens: ProseToken[] = [];
    this.CONSUME(T.Against);
    this.OPTION({
      GATE: () => /^dc$/i.test(this.LA(1).image),
      DEF: () => this.CONSUME(T.Word),
    });
    tokens.push(this.CONSUME(T.NumberWord) as ProseToken);
    this.MANY({
      GATE: () => !this.sees(T.Comma, T.Or, T.To, T.When, T.Unless),
      DEF: () => tokens.push(this.CONSUME(T.Any) as ProseToken),
    });
    return this.ACTION(() => wordsOf(this.text, tokens));
  });

  /** `, with advantage if you are fighting them`. */
  protected condition = this.RULE('condition', (): EffectTerm => {
    const tokens: ProseToken[] = [];
    this.OR([
      { ALT: () => tokens.push(this.CONSUME(T.At) as ProseToken) },
      { ALT: () => tokens.push(this.CONSUME(T.Word) as ProseToken) },
    ]);
    tokens.push(this.CONSUME(T.Advantage) as ProseToken);
    this.MANY({
      GATE: () =>
        !this.sees(T.Comma) || !tokenMatcher(this.LA(2), T.Or),
      DEF: () => tokens.push(this.CONSUME(T.Any) as ProseToken),
    });
    return this.ACTION(() => effectOf(this.text, tokens));
  });

  /** What the save changes. */
  protected outcome = this.RULE(
    'outcome',
    (): { kind: SaveOutcomeKind; effect: EffectTerm } => {
      this.OPTION(() => this.CONSUME(T.Comma));
      return this.OR([
        {
          ALT: () => {
            this.CONSUME(T.Halving);
            return { kind: 'halving' as const, effect: this.SUBRULE1(this.rest) };
          },
        },
        {
          ALT: () => {
            this.CONSUME(T.Taking);
            return { kind: 'taking' as const, effect: this.SUBRULE2(this.rest) };
          },
        },
        {
          ALT: () => {
            this.CONSUME(T.Or);
            return { kind: 'or' as const, effect: this.SUBRULE(this.consequence) };
          },
        },
        {
          GATE: () => tokenMatcher(this.LA(0), T.Comma),
          ALT: () => {
            const first = this.CONSUME(T.Participle) as ProseToken;
            const effect = this.SUBRULE3(this.rest);
            return this.ACTION(() => ({
              kind: 'participle' as const,
              effect: { ...effect, text: `${first.image} ${effect.text}` },
            }));
          },
        },
      ]);
    },
  );

  /** `{Targets} save {STAT} [against {DC}] [, halving … | , taking … | or …]`. */
  public save = this.RULE('save', (): ClauseBody => {
    const lead = this.SUBRULE(this.lead);
    let who: Partial<Subject> | undefined;
    this.OPTION({
      GATE: () => !this.sees(T.Save),
      DEF: () =>
        this.OR1([
          {
            GATE: () => tokenMatcher(this.LA(2), T.Save),
            ALT: () => {
              this.CONSUME(T.And);
            },
          },
          {
            ALT: () => {
              who = this.SUBRULE(this.subject, { ARGS: [[T.Save]] });
            },
          },
        ]),
    });
    this.OPTION5(() => this.CONSUME(T.To));
    this.CONSUME(T.Save);
    const stat = this.CONSUME(T.Stat) as ProseToken;
    const dc = this.OPTION1(() => this.SUBRULE(this.difficulty));
    const condition = this.OPTION2({
      GATE: () =>
        tokenMatcher(this.LA(1), T.Comma)
          ? tokenMatcher(this.LA(3), T.Advantage)
          : tokenMatcher(this.LA(2), T.Advantage),
      DEF: () => {
        this.OPTION3(() => this.CONSUME(T.Comma));
        return this.SUBRULE(this.condition);
      },
    });
    const outcome = this.OPTION4(() => this.SUBRULE(this.outcome));
    this.CONSUME(T.Stop);
    return {
      rule: 'save',
      ...who,
      stat: stat.term ?? '',
      dc,
      condition,
      lead,
      outcome,
    };
  });

  /** `Failing targets {are X, verb}` and `Saving targets {…}`. */
  public verdict = this.RULE('verdict', (): ClauseBody => {
    const lead = this.SUBRULE(this.lead);
    const rule = this.OR([
      {
        ALT: () => {
          this.CONSUME(T.Failing);
          return 'failing' as const;
        },
      },
      {
        ALT: () => {
          this.CONSUME(T.Saving);
          return 'saving' as const;
        },
      },
    ]);
    this.CONSUME(T.Head);
    const effect = this.SUBRULE(this.predicate);
    this.CONSUME(T.Stop);
    return { rule, lead, effect };
  });
}
