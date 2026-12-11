/**
 * @fileoverview Tests the rule rejecting Overcast gates written as text.
 * @module tests/application/rules/spellOvercastGateInProse.test
 */
import { describe, expect, it } from 'vitest';

import { spellOvercastGateInProse } from '../../../src/application/rules/spellOvercastGateInProse.ts';
import { fixture, lintBody } from '../../helpers/fixture.ts';
import { AS_FOUND, GOLDEN, spell } from '../../helpers/spells.ts';

describe('spellOvercastGateInProse', () => {
  it.each(Object.entries(GOLDEN))('passes the golden spell %s', (_name, text) => {
    expect(lintBody(text, spellOvercastGateInProse)).toEqual([]);
  });

  it('rejects every gate of the form the tree was found in', () => {
    const messages = lintBody(AS_FOUND, spellOvercastGateInProse).map((finding) => finding.message);
    expect(messages).toHaveLength(3);
    expect(messages[0]).toContain('<Overcast per="+1">');
    expect(messages[1]).toContain('<Overcast at="6th+">');
    expect(messages[2]).toContain('<Overcast at="8th+">');
  });

  it('rejects a combined gate and names both attributes', () => {
    const [finding] = lintBody(spell('<Overcast>\n\n**(4th+) (per +1):** more.\n\n</Overcast>'), spellOvercastGateInProse);
    expect(finding?.message).toContain('at="4th+" per="+1"');
  });

  it('rejects a gate left in the body of a gated element', () => {
    expect(lintBody(spell('<Overcast per="+1">\n\n**(per +1):** more.\n\n</Overcast>'), spellOvercastGateInProse)).toHaveLength(1);
  });

  it('rejects a v1 clause outside any element', () => {
    const findings = lintBody(spell('- **Overcast:**: one more.\n- **Overcast (6th):** an affix.'), spellOvercastGateInProse);
    expect(findings).toHaveLength(2);
    expect(findings[1]?.message).toContain('at="6th"');
  });

  it('reads no file but a spell', () => {
    const tree = fixture({ 'en/rules/magic.rule.mdx': '# Magic\n\n**(per +1):** more.\n' });
    expect(tree.lint('en/rules/magic.rule.mdx', spellOvercastGateInProse)).toEqual([]);
  });
});
