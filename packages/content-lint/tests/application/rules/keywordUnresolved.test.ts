/**
 * @fileoverview Tests the rule rejecting keyword references that resolve to nothing.
 * @module tests/application/rules/keywordUnresolved.test
 */
import { describe, expect, it } from 'vitest';

import { applyFixes } from '../../../src/application/applyFixes.ts';
import { keywordUnresolved } from '../../../src/application/rules/keywordUnresolved.ts';
import type { Rule } from '../../../src/domain/rule.ts';
import { lintBody } from '../../helpers/fixture.ts';

/**
 * Lints a body with one rule and applies every fix.
 *
 * @param {string} body - Text of the file
 * @param {Rule} rule - Rule to run
 * @returns {string} Text after the fixes
 */
function fixed(body: string, rule: Rule): string {
  return applyFixes(body, lintBody(body, rule)).text;
}

describe('keywordUnresolved', () => {
  it('accepts references that resolve, with casing and display override', () => {
    expect(lintBody('[# kw:condition:Blinded #] [# kw:condition:banishment;banished #] [# kw:Difficult Terrain #]', keywordUnresolved)).toEqual([]);
  });

  it('rejects a value nothing defines, with no fix', () => {
    const [diagnostic] = lintBody('It is [# kw:condition:dazed #].', keywordUnresolved);
    expect(diagnostic?.message).toContain('condition:dazed');
    expect(diagnostic?.fix).toBeUndefined();
  });

  it('adds the namespace when the value lives in exactly one', () => {
    expect(fixed('It is [# kw:stunned #] now.', keywordUnresolved)).toBe('It is [# kw:condition:stunned #] now.');
  });

  it('keeps the display override when it adds the namespace', () => {
    expect(fixed('[# kw:banishment;banished #]', keywordUnresolved)).toBe('[# kw:condition:banishment;banished #]');
  });

  it('references the display text when only that is a keyword', () => {
    expect(fixed('[# kw:terrain;difficult terrain #]', keywordUnresolved)).toBe('[# kw:difficult terrain #]');
  });
});
