/**
 * @fileoverview TreesCastingSweep tests
 * @description Checks the rule sweep against the model and hand-worked cells.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/spells/TreesCastingSweep
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PAGE_DATA } from '@tests/fixtures/labs-trees/corpus';
import {
  fitGrowth,
  nativeByLevel,
} from '@/modules/labs-trees/domain/spells/castingRules';
import { DEFAULT_KNOBS } from '@/modules/labs-trees/domain/spells/model';
import {
  TreesCastingRules,
  TreesFitGrowth,
  TreesNativeDamage,
} from '@/modules/labs-trees/presentation/components/spells/TreesCastingSweep';

const cells = (container: HTMLElement): string[][] =>
  [...container.querySelectorAll('tbody tr')].map((tr) =>
    [...tr.querySelectorAll('td')].map((td) => td.textContent ?? ''),
  );

describe('TreesCastingRules', () => {
  it('renders one row per variant and gain with its worst builds', () => {
    const { container } = render(
      <TreesCastingRules gains='0,1' top='10' pace='3' />,
    );
    const rows = cells(container);
    expect(rows).toHaveLength(24);
    expect(rows[0].slice(0, 8)).toEqual([
      '1 per level',
      'each cast',
      'level + 1',
      '+0%',
      '0 of 963',
      'none',
      '0 of 963',
      'none',
    ]);
    expect(rows[1][2]).toBe('level');
    expect(rows[12][3]).toBe('+100%');
    expect(rows[12][5]).toMatch(/^.+ \d→\d: [\d.]+ against [\d.]+$/);
    expect(rows[18].slice(0, 2)).toEqual(['none', 'the rote']);
    expect(rows[20][0]).toBe('by price');
    expect(rows[0][9]).toContain('Burning Hands (1)');
  });

  it('counts rule one against the growth of a peer when one is given', () => {
    const rule = (peer?: string): string[] =>
      cells(
        render(
          <TreesCastingRules gains='0,0.25' top='10' pace='3' peer={peer} />,
        ).container,
      ).map((r) => r[4]);
    const sized = rule('Peer:20:0:1');
    expect(sized[0]).toBe('0 of 963');
    expect(sized).not.toEqual(rule());
  });
});

describe('TreesNativeDamage', () => {
  it('renders the median damage of a spell level', () => {
    const native = nativeByLevel(PAGE_DATA.spells, DEFAULT_KNOBS);
    expect(render(<TreesNativeDamage level='9' />).container.textContent).toBe(
      String(Math.round(native[9] * 10) / 10),
    );
  });
});

describe('TreesFitGrowth', () => {
  it('renders the growth of the fit to two decimals', () => {
    expect(render(<TreesFitGrowth pace='2' />).container.textContent).toBe(
      fitGrowth(PAGE_DATA.spells, DEFAULT_KNOBS, 2).toFixed(2),
    );
  });
});
