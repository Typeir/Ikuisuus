/**
 * @fileoverview Tests the reader of `<Overcast>` elements and written gates.
 * @module tests/application/spellOvercasts.test
 */
import { describe, expect, it } from 'vitest';

import { scanDocument } from '../../src/application/scanDocument.ts';
import { boldOvercasts, gatesIn, isSpell, outside, readAttributes, readOvercasts, spellLevel, writtenGates } from '../../src/application/spellOvercasts.ts';
import { AS_FOUND, GOLDEN, MODE, STEP, spell } from '../helpers/spells.ts';

describe('isSpell', () => {
  it('accepts only spell files', () => {
    expect(isSpell(scanDocument('en/spells/fly.spell.mdx', '# Fly\n'))).toBe(true);
    expect(isSpell(scanDocument('en/spells/main.mdx', '# Spells\n'))).toBe(false);
    expect(isSpell(scanDocument('en/rules/magic.rule.mdx', '# Magic\n'))).toBe(false);
  });
});

describe('readAttributes', () => {
  it('reads quoted values and bare flags', () => {
    expect(readAttributes(` at="5th+" per='+1' ritual`)).toEqual({ at: '5th+', per: '+1', ritual: true });
  });
});

describe('spellLevel', () => {
  it('reads a number, a cantrip and a missing tag', () => {
    expect(spellLevel(spell('', '7'))).toBe(7);
    expect(spellLevel(spell('', 'cantrip'))).toBe(0);
    expect(spellLevel('# Fly\n')).toBeNull();
  });
});

describe('readOvercasts', () => {
  it('reads an inline and a block element with their attributes', () => {
    const [step, mode] = readOvercasts(spell(`${STEP}\n\n${MODE}`));
    expect(step).toMatchObject({ inline: true, closed: true, attributes: { per: '+1' }, body: 'the spell gains [% 1d8 %] damage.' });
    expect(mode).toMatchObject({ inline: false, closed: true, attributes: { at: '6th+' } });
    expect(mode?.body).toContain('#### Hollowing');
  });

  it('marks an element with no closing tag', () => {
    expect(readOvercasts(spell('<Overcast per="+1">\n\nmore.'))[0]).toMatchObject({ closed: false, body: '' });
  });
});

describe('gatesIn', () => {
  it('reads a level, a step, both and neither', () => {
    expect(gatesIn('(4th+) (per +1)')).toEqual({ at: '4th+', per: '+1' });
    expect(gatesIn('(per 2)')).toEqual({ per: '+2' });
    expect(gatesIn('(9th)')).toEqual({ at: '9th' });
    expect(gatesIn('(choose)')).toEqual({});
  });
});

describe('writtenGates', () => {
  it('finds bold leads and heading spans in order', () => {
    const [overcast] = readOvercasts(AS_FOUND);
    const gates = writtenGates(overcast?.body ?? '', overcast?.bodyStart ?? 0);
    expect(gates.map(({ at, per }) => ({ at, per }))).toEqual([{ per: '+1' }, { at: '6th+' }, { at: '8th+' }]);
    expect(AS_FOUND.slice(gates[1]?.span.start, gates[1]?.span.end)).toBe('<span>6th+</span>');
  });

  it('skips a bold lead that names no gate', () => {
    expect(writtenGates('**(choose):** raise the size cap.', 0)).toEqual([]);
  });
});

describe('boldOvercasts', () => {
  it('finds the v1 lead', () => {
    expect(boldOvercasts('- **Overcast:**: one more.\n> **Overcast (6th):** more.', 0)).toHaveLength(2);
  });
});

describe('outside', () => {
  it('leaves out Overcast and Scaling elements', () => {
    const text = GOLDEN.cantrip ?? '';
    const kept = outside(text, readOvercasts(text)).map((span) => text.slice(span.start, span.end)).join('');
    expect(kept).not.toContain('5th/11th/17th');
    expect(kept).toContain('Targets save CON');
  });
});
