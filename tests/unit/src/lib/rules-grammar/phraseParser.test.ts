/**
 * @fileoverview Tests the parts the templates share.
 *
 * @module tests/unit/src/lib/rules-grammar/phraseParser.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { describe, expect, it } from 'vitest';
import { clauseOf } from './proseFixture';

describe('phrase parts', () => {
  it('keeps the words before the main part as the lead', () => {
    expect(
      clauseOf('The ground splits: targets save DEX or fall [# kw:condition:prone #].'),
    ).toMatchObject({
      lead: { text: 'The ground splits' },
      targets: 'targets',
      stat: 'dex',
    });
  });

  it('reads the conditions the targets already have', () => {
    expect(clauseOf('[# kw:condition:frightened #] targets save WIS.')).toMatchObject(
      { having: ['frightened'] },
    );
  });

  it('reads a consequence with a subject of its own', () => {
    expect(clauseOf('Targets save CON, or the poison takes hold.')).toMatchObject({
      outcome: { kind: 'or', effect: { text: 'the poison takes hold' } },
    });
  });
});
