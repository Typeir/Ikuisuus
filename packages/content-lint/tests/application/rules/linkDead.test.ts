/**
 * @fileoverview Tests the rule rejecting library links that reach no page.
 * @module tests/application/rules/linkDead.test
 */
import { describe, expect, it } from 'vitest';

import { applyFixes } from '../../../src/application/applyFixes.ts';
import { linkDead } from '../../../src/application/rules/linkDead.ts';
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

describe('linkDead', () => {
  it('accepts shorthand, long form, typed stem, external and image targets', () => {
    const body = '[a](/spells/fly) [b](/en/library/spells/fly) [c](/spells/fly.spell) [d](https://example.com/x) ![e](/library/images/x.webp) [f](#top)';
    expect(lintBody(body, linkDead)).toEqual([]);
  });

  it('rejects a route no file answers', () => {
    expect(lintBody('[a](/spells/plant-growth)', linkDead)[0]?.message).toContain('/spells/plant-growth');
  });

  it('drops a locale prefix that skips the library segment', () => {
    expect(fixed('[a](/en/spells/fly#top)', linkDead)).toBe('[a](/spells/fly#top)');
  });
});
