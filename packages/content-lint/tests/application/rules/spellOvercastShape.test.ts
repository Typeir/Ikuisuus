/**
 * @fileoverview Tests the rule rejecting malformed `<Overcast>` elements.
 * @module tests/application/rules/spellOvercastShape.test
 */
import { describe, expect, it } from 'vitest';

import { spellOvercastShape } from '../../../src/application/rules/spellOvercastShape.ts';
import { lintBody } from '../../helpers/fixture.ts';
import { AS_FOUND, GOLDEN, spell } from '../../helpers/spells.ts';

/**
 * Lints a spell and returns the messages of this rule.
 *
 * @param {string} tail - Overcast section of the spell
 * @returns {string[]} Messages of the findings
 */
function messagesFor(tail: string): string[] {
  return lintBody(spell(tail), spellOvercastShape).map((finding) => finding.message);
}

describe('spellOvercastShape', () => {
  it.each(Object.entries(GOLDEN))('passes the golden spell %s', (_name, text) => {
    expect(lintBody(text, spellOvercastShape)).toEqual([]);
  });

  it('rejects several modes in one element, as the tree was found', () => {
    expect(lintBody(AS_FOUND, spellOvercastShape).map((finding) => finding.message)).toEqual([expect.stringContaining('several <Feature> modes')]);
  });

  it('rejects an unclosed element', () => {
    expect(messagesFor('<Overcast per="+1">\n\nmore.')).toEqual([expect.stringContaining('never closed')]);
  });

  it('rejects a nested element', () => {
    expect(messagesFor('<Overcast per="+1">\n\n<Overcast at="5th+">more.</Overcast>\n\n</Overcast>')[0]).toContain('holds another <Overcast>');
  });

  it('rejects an element inside another element of the spell', () => {
    expect(messagesFor('<Feature>\n\n#### The Beam\n\n<Overcast per="+1">more.</Overcast>\n\n</Feature>')).toEqual([expect.stringContaining('directly in <Spell>')]);
  });

  it('rejects an element that opens inside a line', () => {
    expect(messagesFor('- <Overcast per="+1">more.</Overcast>')).toEqual([expect.stringContaining('start of its line')]);
  });

  it('rejects an empty element', () => {
    expect(messagesFor('<Overcast per="+1"></Overcast>')).toEqual([expect.stringContaining('is empty')]);
    expect(messagesFor('<Overcast per="+1">\n\n</Overcast>')).toEqual([expect.stringContaining('is empty')]);
  });

  it('rejects a block whose tags share a line with the body', () => {
    expect(messagesFor('<Overcast per="+1">more.\nAnd more.\n</Overcast>')).toEqual([expect.stringContaining('alone on their lines')]);
  });

  it('rejects a one-line clause on the block form', () => {
    expect(messagesFor('<Overcast per="+1">\n\nthe spell gains [% 1d8 %] damage.\n\n</Overcast>')).toEqual([expect.stringContaining('inline form')]);
  });
});
