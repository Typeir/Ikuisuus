/**
 * @fileoverview Input and output types of the rules prose grammar.
 *
 * @module lib/rules-grammar/types
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

/**
 * Words the grammar reads as terms, supplied by the caller.
 *
 * @property {Readonly<Record<string, string>>} stats - Lower-case stat word to its short key
 * @property {readonly string[]} damageTypes - Damage types
 * @property {readonly string[]} conditions - Conditions
 */
export interface GrammarVocabulary {
  stats: Readonly<Record<string, string>>;
  damageTypes: readonly string[];
  conditions: readonly string[];
}

/**
 * Dice as the tree holds them.
 *
 * @property {string} dice - Dice notation
 * @property {string[]} [specials] - Special roll types
 * @property {string} [modifier] - Signed modifier
 * @property {string} [damageType] - Damage type text
 */
export interface DiceValue {
  dice: string;
  specials?: string[];
  modifier?: string;
  damageType?: string;
}

/**
 * Measure as the tree holds it.
 *
 * @property {number} value - Numerator
 * @property {number} [denominator] - Denominator, absent for a whole quantity
 * @property {string} unit - Unit name
 * @property {string[]} [flags] - Flag shortcodes
 */
export interface UnitValue {
  value: number;
  denominator?: number;
  unit: string;
  flags?: string[];
}

/**
 * Keyword reference as the author wrote it.
 *
 * @property {string} [namespace] - Namespace of the reference
 * @property {string} value - Normalised lookup value
 * @property {string} display - Text the page prints
 */
export interface KeywordValue {
  namespace?: string;
  value: string;
  display: string;
}

/**
 * Part of a text that is not plain words, at its offsets.
 */
export type ProseAtom = { start: number; end: number } & (
  | { kind: 'dice'; dice: DiceValue }
  | { kind: 'unit'; unit: UnitValue }
  | { kind: 'keyword'; keyword: KeywordValue }
  | { kind: 'citation'; url: string }
);

/**
 * Prose of one paragraph, list item or table cell.
 *
 * @property {string} text - Clean text with placeholders
 * @property {readonly ProseAtom[]} atoms - Typed values and cited names, in order
 */
export interface ProseUnit {
  text: string;
  atoms: readonly ProseAtom[];
}

/**
 * Damage a clause states.
 *
 * @property {string} [dice] - Dice notation, when the damage is rolled
 * @property {string[]} types - Damage types named
 */
export interface DamageTerm {
  dice?: string;
  types: string[];
}

/**
 * What a part of a sentence does.
 *
 * @property {string} text - The words, as written
 * @property {DamageTerm[]} damage - Damage stated
 * @property {string[]} conditions - Conditions stated, negated ones left out
 * @property {string[]} [having] - Conditions named as already there
 * @property {string[]} saves - Stats of saves nested in the words
 * @property {boolean} brief - Whether the `briefly` keyword limits it
 */
export interface EffectTerm {
  text: string;
  damage: DamageTerm[];
  conditions: string[];
  having?: string[];
  saves: string[];
  brief: boolean;
}

/**
 * How a save changes the effect.
 */
export type SaveOutcomeKind = 'halving' | 'taking' | 'or' | 'participle';

/**
 * Who a clause acts on.
 *
 * @property {string} targets - The words, as written
 * @property {string[]} [having] - Conditions the targets already have
 */
export interface Subject {
  targets: string;
  having?: string[];
}

/**
 * Clause the grammar read, without its place in the text.
 */
export type ClauseBody =
  | (Partial<Subject> & {
      rule: 'save';
      stat: string;
      dc?: string;
      condition?: EffectTerm;
      lead?: EffectTerm;
      outcome?: { kind: SaveOutcomeKind; effect: EffectTerm };
    })
  | { rule: 'failing' | 'saving'; lead?: EffectTerm; effect: EffectTerm }
  | (Subject & {
      rule: 'resist';
      stat?: string;
      advantage: boolean;
      lead?: EffectTerm;
      when?: EffectTerm;
    })
  | (Subject & {
      rule: 'adjustment';
      sign: 'bonus' | 'penalty';
      dice: string;
      lead?: EffectTerm;
      rolls: EffectTerm;
    })
  | {
      rule: 'sway';
      verb: 'sway' | 'chance';
      when: EffectTerm;
      effect: EffectTerm;
    }
  | { rule: 'briefly'; effect: EffectTerm }
  | {
      rule: 'overcast';
      form: 'gain' | 'additional' | 'increase';
      effect: EffectTerm;
    };

/**
 * Name of a grammar rule.
 */
export type RuleName = ClauseBody['rule'];

/**
 * One sentence of a unit and what the grammar made of it.
 *
 * @property {number} start - Offset of the first character in the unit
 * @property {number} end - Offset past the last character
 * @property {ClauseBody | null} clause - Clause, or null for an unparsed sentence
 */
export interface ReadSentence {
  start: number;
  end: number;
  clause: ClauseBody | null;
}
