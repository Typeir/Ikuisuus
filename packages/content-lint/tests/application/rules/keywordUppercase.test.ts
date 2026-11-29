/**
 * @fileoverview Tests the rule rejecting capitalised keywords in lowercase namespaces.
 * @module tests/application/rules/keywordUppercase.test
 */
import { describe, expect, it } from 'vitest';

import { applyFixes } from '../../../src/application/applyFixes.ts';
import { keywordUppercase } from '../../../src/application/rules/keywordUppercase.ts';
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

describe('keywordUppercase', () => {
  it('lowercases the value and leaves the display override alone', () => {
    expect(fixed('[# kw:condition:Blinded #] [# kw:condition:Banishment;Banished #]', keywordUppercase)).toBe('[# kw:condition:blinded #] [# kw:condition:banishment;Banished #]');
  });

  it('ignores namespaces that are not lowercase-only', () => {
    expect(lintBody('[# kw:Difficult Terrain #]', keywordUppercase)).toEqual([]);
  });
});
