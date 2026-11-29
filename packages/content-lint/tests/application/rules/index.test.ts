/**
 * @fileoverview Tests the rule set as a whole: identifiers, order and summaries.
 * @module tests/application/rules/index.test
 */
import { describe, expect, it } from 'vitest';

import { RULES } from '../../../src/application/rules/index.ts';

describe('RULES', () => {
  it('gives every rule a unique family/name identifier', () => {
    const ids = RULES.map((rule) => rule.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z]+\/[a-z-]+$/);
  });

  it('gives every rule a one-sentence summary', () => {
    for (const rule of RULES) expect(rule.summary).toMatch(/^[A-Z][^.]*\.$|^[A-Z].*[^.]\.$/);
  });

  it('runs the structural rules before the suggestions', () => {
    const ids = RULES.map((rule) => rule.id);
    expect(ids.indexOf('token/unterminated')).toBeLessThan(ids.indexOf('keyword/bare-term'));
  });
});
