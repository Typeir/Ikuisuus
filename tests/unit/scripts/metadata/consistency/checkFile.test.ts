/**
 * @fileoverview Tests each near miss with one malformed and one correct source.
 *
 * @module tests/unit/scripts/metadata/consistency/checkFile.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { describe, expect, it } from 'vitest';
import { found, misses } from './checkFixture';

/** Near miss, malformed source, line it stands on, correct source. */
const CASES: ReadonlyArray<[string, string, number, string]> = [
  ['not-compiled', 'Text.\n\n<Spell>\n\nText.', 3, '<Spell>\n\nText.\n\n</Spell>'],
  [
    'unknown-slot',
    '<Spell colour="red">\n\nText.\n\n</Spell>',
    1,
    '<Spell range="Self">\n\nText.\n\n</Spell>',
  ],
  [
    'unclosed',
    'Targets are displaced [= 2 stride.',
    1,
    'Targets are displaced [= 2 stride =].',
  ],
  ['unclosed', 'Take **50 fire damage.', 1, 'Take **50** fire damage.'],
  ['unknown-shortcode', 'Move [= 2 furlong =].', 1, 'Move [= 2 stride =].'],
  [
    'keyword',
    'Targets are [# kw:condition:pronee #].',
    1,
    'Targets are [# kw:condition:prone #].',
  ],
  [
    'damage-type',
    'Targets save CON, halving [% 2d6 fier %].',
    1,
    'Targets save CON, halving [% 2d6 fire %].',
  ],
  [
    'damage-type',
    'Targets take lightening damage.',
    1,
    'Targets take lightning damage.',
  ],
  [
    'typeless-damage',
    'Targets save CON, halving [% 5d10 %].',
    1,
    'Targets save CON, halving [% 5d10 %] force damage.',
  ],
  [
    'cut-off',
    'Creatures that fail are also…',
    1,
    'Creatures that fail are also pushed.',
  ],
  [
    'typo',
    'Targets save CON, halfing [% 2d6 fire %].',
    1,
    'Targets save CON, halving [% 2d6 fire %].',
  ],
  [
    'typo',
    'Targets save CNO or are pushed.',
    1,
    'Targets save CON or are pushed.',
  ],
  [
    'empty-block',
    '<Feature>\n\n### Claw\n\n</Feature>\n\n## Empty\n\n## Full\n\nText.',
    7,
    '## Group\n\n### Part\n\nText.',
  ],
  [
    'empty-block',
    '<Feature>\n\n</Feature>',
    1,
    '<Feature>\n\nYou have a claw.\n\n</Feature>',
  ],
  ['heading-by-rule', 'Steel bites.\n---', 1, 'Steel bites.\n\n---'],
  [
    'old-save-outcome',
    'The target saves DEX.\n\nOn a failed save, it falls.',
    1,
    'The target saves DEX or falls.',
  ],
];

describe('checkFile', () => {
  it.each(CASES)('finds %s in %j', (miss, malformed, line) => {
    expect(misses(malformed)).toContain(`${line} ${miss}`);
  });

  it.each(CASES)('for %s passes over the correct form of %j', (...args) => {
    expect(misses(args[3])).toEqual([]);
  });

  it('gives each finding once, by line, with a pattern and a reason', () => {
    const findings = found('Move [= 2 furlong =].\n\nTargets take lightening damage.');
    expect(findings.map(({ line }) => line)).toEqual([1, 3]);
    expect(findings[1]).toMatchObject({
      pattern: 'lightning damage',
      reason: 'damage type "lightening" is not known; "lightning" is',
    });
  });

  it('does not report a sentence only because no template reads it', () => {
    expect(misses('The moon hums when nobody listens.')).toEqual([]);
  });

  it('keeps the lines below frontmatter', () => {
    expect(misses('---\ntitle: X\n---\n\nMove [= 2 furlong =].')).toEqual([
      '5 unknown-shortcode',
    ]);
  });
});
