/**
 * @fileoverview Tests the rule rejecting missing, unknown and malformed Overcast gates.
 * @module tests/application/rules/spellOvercastAttributes.test
 */
import { describe, expect, it } from 'vitest';

import { spellOvercastAttributes } from '../../../src/application/rules/spellOvercastAttributes.ts';
import { lintBody } from '../../helpers/fixture.ts';
import { AS_FOUND, GOLDEN, spell } from '../../helpers/spells.ts';

/**
 * Lints a spell holding one inline Overcast.
 *
 * @param {string} attributes - Attributes of the element
 * @param {string} [level] - Level of the spell
 * @returns {string[]} Messages of the findings
 */
function messagesFor(attributes: string, level = '4'): string[] {
  return lintBody(spell(`<Overcast${attributes}>more.</Overcast>`, level), spellOvercastAttributes).map((finding) => finding.message);
}

describe('spellOvercastAttributes', () => {
  it.each(Object.entries(GOLDEN))('passes the golden spell %s', (_name, text) => {
    expect(lintBody(text, spellOvercastAttributes)).toEqual([]);
  });

  it('rejects the ungated element of the form the tree was found in', () => {
    expect(lintBody(AS_FOUND, spellOvercastAttributes).map((finding) => finding.message)).toEqual([expect.stringContaining('states no gate')]);
  });

  it('rejects an unknown attribute', () => {
    expect(messagesFor(' per="+1" name="Rigor"')).toEqual([expect.stringContaining('takes no "name" attribute')]);
  });

  it.each([' at="5"', ' at="5th +"', ' at="fifth"', ' at'])('rejects the level gate%s', (attributes) => {
    expect(messagesFor(attributes)).toEqual([expect.stringContaining('is not a slot level')]);
  });

  it('rejects a wrong ordinal and names the right one', () => {
    expect(messagesFor(' at="5rd+"')).toEqual([expect.stringContaining('write "5th+"')]);
    expect(messagesFor(' at="11st+"', '9')).toEqual([expect.stringContaining('write "11th+"')]);
  });

  it('rejects a level gate at or below the level of the spell', () => {
    expect(messagesFor(' at="4th+"')).toEqual([expect.stringContaining('does not sit above')]);
    expect(messagesFor(' at="5th+"')).toEqual([]);
  });

  it('rejects a level gate past the highest slot', () => {
    expect(messagesFor(' at="13th"')).toEqual([expect.stringContaining('above slot level 12')]);
    expect(messagesFor(' at="12th+"')).toEqual([expect.stringContaining('write "12th"')]);
    expect(messagesFor(' at="12th"')).toEqual([]);
  });

  it.each([' per="1"', ' per="+0"', ' per="per +1"', ' per="+10"', ' per'])('rejects the step%s', (attributes) => {
    expect(messagesFor(attributes)).toEqual([expect.stringContaining('is not a step')]);
  });

  it('rejects the overcast attribute of the spell tag', () => {
    const text = '# Probe\n\n<Spell level="1" overcast="one more">\n\nProse.\n\n</Spell>\n';
    expect(lintBody(text, spellOvercastAttributes).map((finding) => finding.message)).toEqual([expect.stringContaining('<Spell> carries an "overcast" attribute')]);
  });
});
