/**
 * @fileoverview Tests that condition words count only outside a keyword.
 *
 * @module tests/unit/scripts/content/stale-prose/conditionPatterns.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { describe, expect, it } from 'vitest';
import { CONDITION_PATTERNS } from '../../../../../scripts/content/stale-prose/conditionPatterns.mjs';

describe('CONDITION_PATTERNS', () => {
  it.each([
    ['or become poisoned until cured', ['bare-condition']],
    ['pulled by two burning horses', ['ambiguous-condition']],
    ['or become [# kw:condition:poisoned #] until cured', []],
    ['it is [# kw:condition:burning #]', []],
  ])('reads %s', (line, ids) => {
    expect(
      CONDITION_PATTERNS.filter(({ regex }) => regex.test(line)).map(({ id }) => id),
    ).toEqual(ids);
  });
});
