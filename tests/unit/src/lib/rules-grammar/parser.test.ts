/**
 * @fileoverview Tests the choice of a template.
 *
 * @module tests/unit/src/lib/rules-grammar/parser.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { lexSentence } from '@/lib/rules-grammar/lexer';
import { parseTokens } from '@/lib/rules-grammar/parser';
import type { ClauseBody } from '@/lib/rules-grammar';
import { describe, expect, it } from 'vitest';
import { prose, VOCABULARY } from './proseFixture';

/**
 * Parses one sentence.
 *
 * @param {string} source - Sentence
 * @returns {ClauseBody | null} Clause
 */
function parse(source: string): ClauseBody | null {
  const unit = prose(source);
  const span = { start: 0, end: unit.text.length };
  return parseTokens(
    unit.text,
    lexSentence(unit, span, VOCABULARY),
    false,
  );
}

describe('parseTokens', () => {
  it('prefers the save to the brief effect', () => {
    expect(
      parse('Targets save WIS or are [# kw:condition:charmed #] [# kw:briefly #].'),
    ).toMatchObject({ rule: 'save', outcome: { effect: { brief: true } } });
  });

  it('gives no clause for a partial match', () => {
    expect(parse('Targets save WIS while the moon is up.')).toBeNull();
  });

  it('parses again after a failure', () => {
    expect(parse('Targets save WIS while the moon is up.')).toBeNull();
    expect(parse('Targets save WIS.')).toMatchObject({ rule: 'save' });
  });
});
