/**
 * @fileoverview Tests the rule rejecting a `<Spell>` element with no divider above it.
 * @module tests/application/rules/spellDivider.test
 */
import { describe, expect, it } from 'vitest';

import { applyFixes } from '../../../src/application/applyFixes.ts';
import { spellDivider } from '../../../src/application/rules/spellDivider.ts';
import { fixture, lintBody } from '../../helpers/fixture.ts';
import { GOLDEN, spell } from '../../helpers/spells.ts';

/** Frontmatter of a spell file. */
const FRONTMATTER = '---\nsource: Ikuisuus\ncontentType: spells\n---\n\n';

/** Spell with the divider line and the blank line under it removed. */
const BARE = spell('The spell ends early.').replace('---\n\n', '');

describe('spellDivider', () => {
  it.each(Object.entries(GOLDEN))('passes the golden spell %s', (_name, text) => {
    expect(lintBody(text, spellDivider)).toEqual([]);
    expect(lintBody(`${FRONTMATTER}${text}`, spellDivider)).toEqual([]);
  });

  it('skips a file that is not a spell', () => {
    expect(fixture({ 'en/rules/magic.rule.mdx': BARE }).lint('en/rules/magic.rule.mdx', spellDivider)).toEqual([]);
  });

  it('skips a spell file with no <Spell> element', () => {
    expect(lintBody('# Probe\n\nA flavor line.\n', spellDivider)).toEqual([]);
  });

  it('rejects a <Spell> element that follows the flavor text', () => {
    const [found] = lintBody(BARE, spellDivider);
    expect(found?.message).toContain('`---` line before <Spell>');
    expect(BARE.slice(found?.span.start, found?.span.end)).toContain('<Spell');
  });

  it('does not take the end of the frontmatter for the divider', () => {
    expect(lintBody(`${FRONTMATTER}${BARE}`, spellDivider)).toHaveLength(1);
    expect(lintBody(`${FRONTMATTER}${BARE.replace('# Probe\n\n', '')}`, spellDivider)).toHaveLength(1);
  });

  it('fixes to a text the rule passes, in the line endings of the file', () => {
    const fixed = applyFixes(BARE, lintBody(BARE, spellDivider)).text;
    expect(fixed).toBe(spell('The spell ends early.'));
    const windows = BARE.replaceAll('\n', '\r\n');
    expect(applyFixes(windows, lintBody(windows, spellDivider)).text).toContain('\r\n---\r\n\r\n<Spell');
  });
});
