/**
 * @fileoverview Tests the rule suggesting keywords for plain-word terms.
 * @module tests/application/rules/keywordBareTerm.test
 */
import { describe, expect, it } from 'vitest';

import { applyFixes } from '../../../src/application/applyFixes.ts';
import { keywordBareTerm } from '../../../src/application/rules/keywordBareTerm.ts';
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

describe('keywordBareTerm', () => {
  it('suggests a condition written in plain words, louder after a rule verb', () => {
    const [loud, quiet] = lintBody('The target is stunned.\n\nStunned minds drift.', keywordBareTerm);
    expect(loud?.severity).toBe('information');
    expect(quiet?.severity).toBe('hint');
  });

  it('writes a lowercase condition block', () => {
    expect(fixed('The target is Stunned.', keywordBareTerm)).toBe('The target is [# kw:condition:stunned #].');
  });

  it('writes an alias with the written word as display', () => {
    expect(fixed('It is banished.', keywordBareTerm)).toBe('It is [# kw:condition:banishment;banished #].');
  });

  it('suggests a multi-word bare term as a hint and keeps its casing', () => {
    const body = 'The area is Difficult terrain.';
    expect(lintBody(body, keywordBareTerm)[0]?.severity).toBe('hint');
    expect(fixed(body, keywordBareTerm)).toBe('The area is [# kw:Difficult terrain #].');
  });

  it('skips names, links, headings, existing blocks, code and hyphenated words', () => {
    const body = ['## Stunned Things', '', 'Cast Stunned Strike or [stunned](/spells/fly) or [# kw:condition:stunned #].', '', '`stunned` and stunned-bolt.', '', '<Spell title="x" />'].join('\n');
    expect(lintBody(body, keywordBareTerm)).toEqual([]);
  });

  it('suggests inside a quoted attribute as information', () => {
    expect(lintBody('<Monster conditionImmunities="stunned, blinded" />', keywordBareTerm).map((diagnostic) => diagnostic.severity)).toEqual(['information', 'information']);
  });

  it('skips terms named in ignoreTerms and the title of an index page', () => {
    expect(lintBody('It is stunned by conditions.', keywordBareTerm, { ignoreTerms: ['stunned'] })).toEqual([]);
  });
});
