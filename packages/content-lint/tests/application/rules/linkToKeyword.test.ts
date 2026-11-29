/**
 * @fileoverview Tests the rule suggesting keywords for links to keyword sections.
 * @module tests/application/rules/linkToKeyword.test
 */
import { describe, expect, it } from 'vitest';

import { applyFixes } from '../../../src/application/applyFixes.ts';
import { linkToKeyword } from '../../../src/application/rules/linkToKeyword.ts';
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

describe('linkToKeyword', () => {
  it('converts a link to a condition section, keeping emphasis outside the block', () => {
    expect(fixed('Is [_Blinded_](/rules/conditions#blinded).', linkToKeyword)).toBe('Is _[# kw:condition:blinded #]_.');
  });

  it('keeps differing link text as the display override', () => {
    expect(fixed('It [cannot see](/rules/conditions#blinded).', linkToKeyword)).toBe('It [# kw:condition:blinded;cannot see #].');
  });

  it('converts a link to a bare-term section with the written casing', () => {
    expect(fixed('[Difficult Terrain](/rules/movement#difficult-terrain)', linkToKeyword)).toBe('[# kw:Difficult Terrain #]');
  });

  it('ignores links to a page, to a title and to a section no keyword names', () => {
    expect(lintBody('[a](/rules/conditions) [b](/rules/conditions#conditions) [c](/rules/movement#movement)', linkToKeyword)).toEqual([]);
  });
});
