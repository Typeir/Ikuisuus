/**
 * @fileoverview Tests the rule suggesting shorthand library links.
 * @module tests/application/rules/linkLongForm.test
 */
import { describe, expect, it } from 'vitest';

import { applyFixes } from '../../../src/application/applyFixes.ts';
import { linkLongForm } from '../../../src/application/rules/linkLongForm.ts';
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

describe('linkLongForm', () => {
  it('shortens a link of the same locale and keeps the fragment', () => {
    expect(fixed('[a](/en/library/rules/conditions#blinded)', linkLongForm)).toBe('[a](/rules/conditions#blinded)');
  });

  it('leaves shorthand links alone', () => {
    expect(lintBody('[a](/rules/conditions)', linkLongForm)).toEqual([]);
  });
});
