/**
 * @fileoverview Tests the terms read from tokens.
 *
 * @module tests/unit/src/lib/rules-grammar/effects.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { effectOf, wordsOf } from '@/lib/rules-grammar/effects';
import { lexSentence } from '@/lib/rules-grammar/lexer';
import type { EffectTerm } from '@/lib/rules-grammar';
import { describe, expect, it } from 'vitest';
import { prose, VOCABULARY } from './proseFixture';

/**
 * Reads the effect a sentence states.
 *
 * @param {string} source - Sentence
 * @returns {EffectTerm} Effect
 */
function effect(source: string): EffectTerm {
  const unit = prose(source);
  const tokens = lexSentence(
    unit,
    { start: 0, end: unit.text.length },
    VOCABULARY,
  );
  return effectOf(unit.text, tokens.slice(0, -1));
}

describe('effectOf', () => {
  it('collects damage, conditions and nested saves', () => {
    expect(
      effect('take fire damage, are [# kw:condition:prone #] and save CON'),
    ).toMatchObject({
      damage: [{ types: ['fire'] }],
      conditions: ['prone'],
      saves: ['con'],
    });
  });

  it('leaves out what a negation covers', () => {
    expect(effect('are not blinded, but are prone').conditions).toEqual([
      'prone',
    ]);
  });
});

describe('wordsOf', () => {
  it('gives an empty text for no tokens', () => {
    expect(wordsOf('text', [])).toBe('');
  });
});
