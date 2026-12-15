/**
 * @fileoverview Tests the rule rejecting a sentence capital on an Overcast clause.
 * @module tests/application/rules/spellOvercastClause.test
 */
import { describe, expect, it } from 'vitest';

import { applyFixes } from '../../../src/application/applyFixes.ts';
import { spellOvercastClause } from '../../../src/application/rules/spellOvercastClause.ts';
import { fixture, lintBody } from '../../helpers/fixture.ts';
import { GOLDEN, spell } from '../../helpers/spells.ts';

describe('spellOvercastClause', () => {
  it.each(Object.entries(GOLDEN))('passes the golden spell %s', (_name, text) => {
    expect(lintBody(text, spellOvercastClause)).toEqual([]);
  });

  it('passes a clause that opens with a name', () => {
    expect(lintBody(spell('<Overcast per="+1">Breath Weapon gains [% 1d6 %] damage.</Overcast>'), spellOvercastClause)).toEqual([]);
    expect(lintBody(spell('<Overcast per="+1">**Agony.** the threshold gains 20.</Overcast>'), spellOvercastClause)).toEqual([]);
  });

  it('skips a file that is not a spell', () => {
    const text = '<Overcast per="+1">The spell gains more.</Overcast>';
    expect(fixture({ 'en/rules/magic.rule.mdx': text }).lint('en/rules/magic.rule.mdx', spellOvercastClause)).toEqual([]);
    expect(lintBody(text, spellOvercastClause)).toHaveLength(1);
  });

  it('rejects a sentence capital on the inline form and offers the lowercase', () => {
    const text = spell('<Overcast per="+1">The spell gains 5 temporary hit points.</Overcast>');
    const [finding] = lintBody(text, spellOvercastClause);
    expect(finding?.message).toContain('open it in lowercase, "the"');
    expect(text.slice(finding?.span.start, finding?.span.end)).toBe('The');
    expect(finding?.fix?.edits).toEqual([{ span: finding?.span, newText: 'the' }]);
  });

  it('rejects a sentence capital on the block form', () => {
    const text = spell('<Overcast at="5th+">\n\nWhenever targets fail, they take more.\nAnd more.\n\n</Overcast>');
    const [finding] = lintBody(text, spellOvercastClause);
    expect(text.slice(finding?.span.start, finding?.span.end)).toBe('Whenever');
  });

  it('fixes to a text the rule passes', () => {
    const text = spell('<Overcast per="+1">You create one more ray.</Overcast>');
    const fixed = applyFixes(text, lintBody(text, spellOvercastClause)).text;
    expect(fixed).toContain('<Overcast per="+1">you create one more ray.</Overcast>');
    expect(lintBody(fixed, spellOvercastClause)).toEqual([]);
  });
});
