/**
 * @fileoverview Tests completion of keywords, damage types, units, routes and anchors.
 * @module tests/application/completions.test
 */
import { describe, expect, it } from 'vitest';

import { completionsAt } from '../../src/application/completions.ts';
import { fixture } from '../helpers/fixture.ts';

/**
 * Lists completion labels at the end of a text.
 *
 * @param {string} text - File text ending at the cursor
 * @returns {string[]} Labels proposed
 */
function labels(text: string): string[] {
  return completionsAt(text, text.length, 'en', fixture().registry).map((suggestion) => suggestion.label);
}

describe('completionsAt', () => {
  it('proposes namespaces and bare terms after kw:', () => {
    expect(labels('It is [# kw:')).toEqual(['condition:', 'difficult terrain']);
  });

  it('proposes section values of a namespace, not its page title', () => {
    expect(labels('It is [# kw:condition:').sort()).toEqual(['banishment', 'blinded', 'stunned']);
  });

  it('replaces only what was typed after the last separator', () => {
    const text = 'It is [# kw:condition:bli';
    const [first] = completionsAt(text, text.length, 'en', fixture().registry);
    expect(text.slice(first?.replace.start, first?.replace.end)).toBe('bli');
  });

  it('proposes damage types after a dice expression and units after a quantity', () => {
    expect(labels('Deals [% 2d6 +1 ').sort()).toEqual(['fire', 'holy', 'piercing']);
    expect(labels('Within [= 6 ')).toEqual(['stride', 'league', 'burden', 'volume']);
  });

  it('proposes routes in a link, then the anchors of the typed page', () => {
    expect(labels('See [x](/')).toContain('/spells/fly');
    expect(labels('See [x](/rules/conditions#').sort()).toEqual(['banishment', 'blinded', 'conditions', 'stunned']);
  });

  it('proposes nothing in plain prose or after a display cut', () => {
    expect(labels('It is ')).toEqual([]);
    expect(labels('[# kw:condition:blinded;')).toEqual([]);
  });
});
