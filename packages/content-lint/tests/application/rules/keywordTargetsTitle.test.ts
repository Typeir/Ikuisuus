/**
 * @fileoverview Tests the rule rejecting keywords that point at an index page title.
 * @module tests/application/rules/keywordTargetsTitle.test
 */
import { describe, expect, it } from 'vitest';

import { applyFixes } from '../../../src/application/applyFixes.ts';
import { keywordTargetsTitle } from '../../../src/application/rules/keywordTargetsTitle.ts';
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

describe('keywordTargetsTitle', () => {
  it('turns a keyword on an index page title into a link', () => {
    expect(fixed('See [# kw:condition:conditions #].', keywordTargetsTitle)).toBe('See [conditions](/rules/conditions).');
  });

  it('accepts a section keyword', () => {
    expect(lintBody('[# kw:condition:blinded #]', keywordTargetsTitle)).toEqual([]);
  });
});
