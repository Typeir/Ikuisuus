/**
 * @fileoverview Tests the rule rejecting named parts of a spell written as text.
 * @module tests/application/rules/spellFeatureShape.test
 */
import { describe, expect, it } from 'vitest';

import { spellFeatureShape } from '../../../src/application/rules/spellFeatureShape.ts';
import { fixture, lintBody } from '../../helpers/fixture.ts';
import { GOLDEN, spell } from '../../helpers/spells.ts';

/**
 * Lints a spell and returns the messages of this rule.
 *
 * @param {string} tail - Text placed inside the spell
 * @returns {string[]} Messages of the findings
 */
function messagesFor(tail: string): string[] {
  return lintBody(spell(tail), spellFeatureShape).map((finding) => finding.message);
}

/**
 * Writes a `<Feature>` block.
 *
 * @param {string[]} lines - Lines between the tags
 * @param {string} [attributes] - Attribute text of the opening tag
 * @returns {string} The block
 */
function feature(lines: string[], attributes = ''): string {
  return [`<Feature${attributes}>`, '', ...lines, '', '</Feature>'].join('\n');
}

describe('spellFeatureShape', () => {
  it.each(Object.entries(GOLDEN))('passes the golden spell %s', (_name, text) => {
    expect(lintBody(text, spellFeatureShape)).toEqual([]);
  });

  it('passes a named part, a choice of parts and a part inside a part', () => {
    const nested = feature(['#### The Blast', '', 'Prose.', '', feature(['##### The Echo', '', 'Prose.'])], ' targets="one creature"');
    expect(messagesFor(`<Choice>\n\n${nested}\n\n${feature(['#### The Wave', '', 'Prose.'])}\n\n</Choice>`)).toEqual([]);
  });

  it('rejects a name written as a bold lead', () => {
    expect(messagesFor('**Charge Decay.** You lose one charge each minute.')).toEqual([expect.stringContaining('bold lead')]);
    expect(messagesFor('**Bone Charges.**  \n- One.')).toEqual([expect.stringContaining('bold lead')]);
    expect(messagesFor(feature(['#### Anchor', '', '**Repulsion.** Prose.']))).toEqual([expect.stringContaining('bold lead')]);
  });

  it('passes bold text that is not a lead, and a named clause of an <Overcast>', () => {
    expect(messagesFor('**This spell does not make a road.**\n\nProse.')).toEqual([]);
    expect(messagesFor('**Will does**. Prose.\n\nThe wall is **solid.** It holds.')).toEqual([]);
    expect(messagesFor('<Overcast per="+1">\n\n**Agony.** the threshold gains 20.\nAnd more.\n\n</Overcast>')).toEqual([]);
  });

  it('skips a file that is not a spell and text outside the spell', () => {
    const text = spell('## Section\n\n> Quote.');
    expect(fixture({ 'en/rules/magic.rule.mdx': text }).lint('en/rules/magic.rule.mdx', spellFeatureShape)).toEqual([]);
    expect(lintBody(text, spellFeatureShape)).toHaveLength(2);
    expect(lintBody(`> An epigraph.\n\n${spell('Prose.')}\n\n## Notes\n`, spellFeatureShape)).toEqual([]);
  });

  it('rejects targets written as a line', () => {
    expect(messagesFor('**The Lash.**  \n**Targets**: one creature you can see  \nProse.')).toEqual([expect.stringContaining('bold lead'), expect.stringContaining('targets attribute')]);
  });

  it('rejects a heading outside a <Feature>', () => {
    expect(messagesFor('## Inside the Gaol\n\nProse.')).toEqual([expect.stringContaining('Heading outside a <Feature>')]);
    expect(messagesFor(`<Choice>\n\n#### Loose\n\n${feature(['#### Held', '', 'Prose.'])}\n\n</Choice>`)).toEqual([expect.stringContaining('Heading outside a <Feature>')]);
  });

  it('rejects a <Feature> that opens with no name', () => {
    expect(messagesFor(feature(['Prose first.', '', '#### Late']))).toEqual([expect.stringContaining('opens with no name; write "#### Name"')]);
    expect(messagesFor(feature([]))).toEqual([expect.stringContaining('opens with no name')]);
  });

  it('rejects a name of the wrong level', () => {
    expect(messagesFor(feature(['### The Beam', '', 'Prose.']))).toEqual([expect.stringContaining('level 3 heading; write "####"')]);
    expect(messagesFor(feature(['#### The Blast', '', feature(['#### The Echo', '', 'Prose.'])]))).toEqual([expect.stringContaining('level 4 heading; write "#####"')]);
  });

  it('rejects a second heading in one <Feature>', () => {
    expect(messagesFor(feature(['#### The Beam', '', 'Prose.', '', '#### The Frost', '', 'Prose.']))).toEqual([expect.stringContaining('Second heading')]);
  });

  it('rejects a quoted block once', () => {
    const findings = lintBody(spell('> ### The Wretch\n>\n> **Flail.** Prose.\n\nProse.'), spellFeatureShape);
    expect(findings.map((finding) => finding.message)).toEqual([expect.stringContaining('Quoted block inside the spell')]);
  });

  it('leaves the inside of a <Statlet> alone', () => {
    expect(messagesFor('<Statlet kind="object">\n\n### The Wretch\n\n> Quote.\n\n</Statlet>')).toEqual([]);
  });

  it('reports findings in file order on the line at fault', () => {
    const text = spell('## One\n\n**Targets**: one creature');
    const findings = lintBody(text, spellFeatureShape);
    expect(findings.map((finding) => text.slice(finding.span.start, finding.span.end))).toEqual(['## One', '**Targets**: one creature']);
  });
});
