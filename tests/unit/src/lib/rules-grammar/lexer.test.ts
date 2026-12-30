/**
 * @fileoverview Tests the prose lexer.
 *
 * @module tests/unit/src/lib/rules-grammar/lexer.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { lexSentence } from '@/lib/rules-grammar/lexer';
import type { ProseToken } from '@/lib/rules-grammar/tokens';
import { describe, expect, it } from 'vitest';
import { prose, VOCABULARY } from './proseFixture';

/**
 * Reads the tokens of a sentence.
 *
 * @param {string} source - Sentence
 * @returns {ProseToken[]} Tokens
 */
function lex(source: string): ProseToken[] {
  const unit = prose(source);
  return lexSentence(unit, { start: 0, end: unit.text.length }, VOCABULARY);
}

/**
 * Names of the token types of a sentence.
 *
 * @param {string} source - Sentence
 * @returns {string[]} Type names
 */
function types(source: string): string[] {
  return lex(source).map(({ tokenType }) => tokenType.name);
}

describe('lexSentence', () => {
  it('reads a save only before a stat', () => {
    expect(types('Targets save DEX.')).toEqual(['Head', 'Save', 'Stat', 'Stop']);
    expect(types('Targets save you.')).toEqual(['Head', 'Word', 'You', 'Stop']);
  });

  it('reads damage types before the word damage as one token', () => {
    const [damage] = lex('fire, frost or dark damage');
    expect(damage.tokenType.name).toBe('Damage');
    expect(damage.damage).toEqual({ types: ['fire', 'frost', 'dark'] });
  });

  it('reads types in brackets as one damage', () => {
    const [damage] = lex('fire or frost) damage');
    expect(damage.damage).toEqual({ types: ['fire', 'frost'] });
  });

  it('reads a type after plain dice as damage', () => {
    const damages = lex('20 (4d8 + 3) dark and 4d8 frost damage').flatMap(
      ({ damage }) => damage?.types ?? [],
    );
    expect(damages).toEqual(['dark', 'frost']);
  });

  it('reads a type word alone as a word', () => {
    expect(types('a fire burns')).toEqual(['Determiner', 'Word', 'Word', 'Stop']);
  });

  it('keeps typed dice, units and keywords', () => {
    const [dice, unit, keyword] = lex(
      '[% 2d6 fire %] [= 2 stride =] [# kw:condition:prone #]',
    );
    expect(dice.damage).toEqual({ dice: '2d6', types: ['fire'] });
    expect(unit.tokenType.name).toBe('Unit');
    expect(keyword.term).toBe('prone');
  });

  it('gives each token its place in the source', () => {
    const [, save] = lex('Targets save DEX.');
    expect([save.startOffset, save.endOffset]).toEqual([8, 11]);
  });

  it('does not read a noun in -thing as a participle', () => {
    expect(types('something burning')).toEqual(['Word', 'Participle', 'Stop']);
  });
});
