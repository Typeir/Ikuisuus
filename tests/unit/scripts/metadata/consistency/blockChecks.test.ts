/**
 * @fileoverview Tests the checks that read more than one sentence.
 *
 * @module tests/unit/scripts/metadata/consistency/blockChecks.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { checkBlocks } from '@scripts/metadata/consistency/blockChecks';
import { describe, expect, it } from 'vitest';
import { golden } from '../golden/goldenFixture';
import { TERMS } from './checkFixture';

/**
 * Findings of a source as `line miss`.
 *
 * @param {string} source - MDX source
 * @returns {string[]} Findings
 */
function misses(source: string): string[] {
  return checkBlocks(golden(source).blocks, TERMS).map(
    ({ line, miss }) => `${line} ${miss}`,
  );
}

describe('checkBlocks', () => {
  it('ties the outcome in each child block to the save before the blocks', () => {
    const source =
      'Creatures save CON.\n\n<Feature>\n\n#### Sun\n\nOn a failed save, they burn.\n\n</Feature>\n\n<Feature>\n\n#### Moon\n\nOn a failed save, they freeze.\n\n</Feature>\n\nAll save DEX.';
    expect(misses(`<Spell>\n\n${source}\n\n</Spell>`)).toEqual([
      '3 old-save-outcome',
      '9 old-save-outcome',
      '17 old-save-outcome',
    ]);
  });

  it('does not tie the outcome of a check to a save', () => {
    expect(
      misses(
        'Targets save CON or fall.\n\nMake an Athletics check. On a failure, you slip.',
      ),
    ).toEqual([]);
  });

  it('allows an outcome list with labels', () => {
    expect(
      misses('You save **CON against DC 20**.\n\n- **On a failure**: You tire.'),
    ).toEqual([]);
  });

  it('allows a page title without text and a heading over entries', () => {
    expect(
      misses('# WIP\n\n## Features\n\n<Feature>\n\nA claw.\n\n</Feature>'),
    ).toEqual([]);
  });

  it('allows an open word at the end of a list item that another follows', () => {
    expect(misses('- Force damage, or\n- Fire damage.')).toEqual([]);
    expect(misses('You take the blade of')).toEqual(['1 cut-off']);
  });
});
