/**
 * @fileoverview Tests the templates of the saves.
 *
 * @module tests/unit/src/lib/rules-grammar/saveParser.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { describe, expect, it } from 'vitest';
import { clauseOf } from './proseFixture';

describe('save templates', () => {
  it('reads the difficulty up to the outcome', () => {
    expect(clauseOf('Targets save STR against DC 15, halving.')).toBeNull();
    expect(
      clauseOf('Targets save STR against DC 15, halving the damage.'),
    ).toMatchObject({ stat: 'str', dc: '15', outcome: { kind: 'halving' } });
  });

  it('keeps advantage apart from the outcome', () => {
    expect(
      clauseOf(
        'Targets save WIS, with advantage if you fight them, or are [# kw:condition:charmed #].',
      ),
    ).toMatchObject({
      condition: { text: 'with advantage if you fight them' },
      outcome: { kind: 'or', effect: { conditions: ['charmed'] } },
    });
  });

  it('reads what failing and saving targets get', () => {
    expect(clauseOf('Failing targets are [# kw:condition:prone #].')).toMatchObject(
      { rule: 'failing', effect: { conditions: ['prone'] } },
    );
    expect(clauseOf('Saving targets take half damage.')).toMatchObject({
      rule: 'saving',
    });
  });
});
