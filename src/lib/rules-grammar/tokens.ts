/**
 * @fileoverview Token types of the rules prose grammar.
 *
 * @module lib/rules-grammar/tokens
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { createToken, Lexer, type IToken, type TokenType } from 'chevrotain';
import type { DamageTerm } from './types';

/**
 * Token with the meaning the lexer found.
 *
 * @property {number} index - Position in the sentence
 * @property {DamageTerm} [damage] - Damage the token states
 * @property {string} [dice] - Dice notation
 * @property {string} [term] - Stat key or condition name
 */
export interface ProseToken extends IToken {
  index: number;
  damage?: DamageTerm;
  dice?: string;
  term?: string;
}

/** Category every token of a sentence belongs to, the final stop left out. */
export const Any = createToken({ name: 'Any', pattern: Lexer.NA });

/** Category of the tokens a verb phrase may start with. */
export const VerbStart = createToken({
  name: 'VerbStart',
  pattern: Lexer.NA,
  categories: [Any],
});

/**
 * Creates a token type the lexer assigns itself.
 *
 * @param {string} name - Token name
 * @param {TokenType} [category] - Category, `Any` by default
 * @returns {TokenType} Token type
 */
function term(name: string, category: TokenType = Any): TokenType {
  return createToken({ name, pattern: Lexer.NA, categories: [category] });
}

/** End of a sentence. */
export const Stop = createToken({ name: 'Stop', pattern: Lexer.NA });

/** Word no template names. */
export const Word = term('Word', VerbStart);
/** Form of a verb in `-ing` or `-ed`. */
export const Participle = term('Participle', VerbStart);
/** Number, in digits or spelled out. */
export const NumberWord = term('NumberWord');
/** Mark that does not end a part of a sentence. */
export const Punctuation = term('Punctuation');
/** Mark that ends a part of a sentence. */
export const Separator = term('Separator');
/** Comma. */
export const Comma = term('Comma', Separator);
/** Dice expression. */
export const Dice = term('Dice');
/** Measure. */
export const Unit = term('Unit');
/** Keyword reference. */
export const Keyword = term('Keyword');
/** The keyword `resist`. */
export const Resist = term('Resist', Keyword);
/** The keyword `briefly`. */
export const Briefly = term('Briefly', Keyword);
/** Condition. */
export const Condition = term('Condition');
/** Damage with its types. */
export const Damage = term('Damage');
/** `save` or `saves` before an attribute. */
export const Save = term('Save');
/** Attribute. */
export const Stat = term('Stat');
/** Word that opens a noun phrase. */
export const Determiner = term('Determiner');
/** Noun a template acts on. */
export const Head = term('Head');
/** `or`. */
export const Or = term('Or');
/** `and`, `then` or `also`. */
export const And = term('And');
/** `against`. */
export const Against = term('Against');
/** `halving`. */
export const Halving = term('Halving');
/** `taking`. */
export const Taking = term('Taking');
/** `take`. */
export const Take = term('Take', VerbStart);
/** Form of `be` or `become`. */
export const Are = term('Are', VerbStart);
/** `failing`. */
export const Failing = term('Failing');
/** `saving`. */
export const Saving = term('Saving');
/** `can` or `may`. */
export const Can = term('Can', VerbStart);
/** `gain`. */
export const Gain = term('Gain', VerbStart);
/** `increase`. */
export const Increase = term('Increase', VerbStart);
/** `bonus` or `penalty`. */
export const Adjust = term('Adjust');
/** `to`. */
export const To = term('To');
/** `at`. */
export const At = term('At');
/** `advantage`. */
export const Advantage = term('Advantage');
/** `sway` or `chance`. */
export const Sway = term('Sway');
/** `when` or `whenever`. */
export const When = term('When');
/** `you`. */
export const You = term('You', Head);
/** `additional` or `more`. */
export const Additional = term('Additional');
/** Word that denies what follows. */
export const Negation = term('Negation');
/** `unless`, `if` or `until`. */
export const Unless = term('Unless');
/** `half`. */
export const Half = term('Half');

/** Every token type, for the parser. */
export const TOKEN_TYPES: TokenType[] = [
  Any, VerbStart, Stop, Word, Participle, NumberWord, Punctuation, Separator,
  Comma, Dice, Unit, Keyword, Resist, Briefly, Condition, Damage, Save, Stat,
  Determiner, Head, Or, And, Against, Halving, Taking, Take, Are, Failing,
  Saving, Can, Gain, Increase, Adjust, To, At, Advantage, Sway, When, You,
  Additional, Negation, Unless, Half,
];

/** Token type of each word the templates name. */
export const WORD_TYPES: ReadonlyMap<string, TokenType> = new Map(
  (
    [
      [Or, 'or'],
      [And, 'and then also'],
      [Against, 'against'],
      [Halving, 'halving'],
      [Taking, 'taking'],
      [Take, 'take takes'],
      [Are, 'are is become becomes'],
      [Failing, 'failing'],
      [Saving, 'saving'],
      [Can, 'can may'],
      [Gain, 'gain gains'],
      [Increase, 'increase increases'],
      [Adjust, 'bonus penalty'],
      [To, 'to'],
      [At, 'at'],
      [Advantage, 'advantage'],
      [Sway, 'sway chance'],
      [When, 'when whenever'],
      [You, 'you'],
      [Additional, 'additional more'],
      [Negation, "not cannot can't don't doesn't isn't aren't never without"],
      [Unless, 'unless if until'],
      [Half, 'half'],
      [Determiner, 'the a an each every any that this these those its their your willing unwilling affected'],
      [Head, 'target targets creature creatures everything it they'],
      [NumberWord, 'one two three four five six seven eight nine ten'],
    ] as Array<[TokenType, string]>
  ).flatMap(([type, words]) =>
    words.split(' ').map((word): [string, TokenType] => [word, type]),
  ),
);
