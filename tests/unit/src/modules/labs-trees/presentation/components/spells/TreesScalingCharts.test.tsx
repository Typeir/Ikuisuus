/**
 * @fileoverview TreesScalingCharts tests
 * @description Checks the cantrip chart, the reach chart and the reach table against the model and hand-worked cells.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/spells/TreesScalingCharts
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
  TreesCantripChart,
  TreesLimitChart,
  TreesReachChart,
  TreesReachTable,
} from '@/modules/labs-trees/presentation/components/spells/TreesScalingCharts';

const LABELS = {
  yLabel: 'y title',
  xLabel: 'x title',
  ariaLabel: 'chart name',
};

const native = nativeByLevel(PAGE_DATA.spells, DEFAULT_KNOBS);
const growth = fitGrowth(PAGE_DATA.spells, DEFAULT_KNOBS, 3);

const round = (n: number): string => String(Math.round(n * 10) / 10);

const shape = (
  container: HTMLElement,
): { lines: number; dots: number; text: string } => ({
  lines: container.querySelectorAll('polyline').length,
  dots: container.querySelectorAll('circle').length,
  text: container.querySelector('svg')?.textContent ?? '',
});

describe('TreesCantripChart', () => {
  it('draws each step set against the casts of a 1st-level rote', () => {
    const { container } = render(
      <TreesCantripChart
        steps='Late:8,16,24;Corpus:5,11,17'
        gain='1'
        dart='3.5'
        placement='Spots:4,12,20/16,24'
        perUse='1'
        add='1'
        limit='8:4,16:8,24:12'
        levels='30'
        names='One dart;Mass cast;Typical'
        {...LABELS}
      />,
    );
    const s = shape(container);
    expect(s).toMatchObject({ lines: 5, dots: 150 });
    expect(s.text).toContain('Late');
    expect(s.text).toContain('Corpus');
    expect(s.text).toContain('Mass cast');
    expect(s.text).toContain('y title');
    const [late, corpus] = container.querySelectorAll('polyline');
    expect(late.getAttribute('points')).not.toBe(corpus.getAttribute('points'));
    expect(
      container
        .querySelectorAll('polyline')[4]
        .getAttribute('stroke-dasharray'),
    ).toBe('5 4');
  });
});

describe('TreesReachChart', () => {
  it('draws the fit, the medians, each step line and the matched growth', () => {
    const { container } = render(
      <TreesReachChart
        perCast='3.5'
        adds='1,4'
        top='10'
        pace='3'
        names='Fit;Median;Matched'
        {...LABELS}
      />,
    );
    const s = shape(container);
    expect(s).toMatchObject({ lines: 5, dots: 50 });
    expect(s.text).toContain('+4 a level');
    expect(s.text).toContain('Matched');
    expect(container.querySelector('svg')?.getAttribute('aria-label')).toBe(
      'chart name',
    );
  });
});

describe('TreesReachTable', () => {
  it('renders one row per spell level above the first', () => {
    const { container } = render(
      <TreesReachTable perCast='3.5' casts='4' step='1' top='10' pace='3' />,
    );
    const rows = [...container.querySelectorAll('tbody tr')].map((tr) =>
      [...tr.querySelectorAll('td')].map((td) => td.textContent ?? ''),
    );
    expect(rows).toHaveLength(9);
    const target = native[1] * growth;
    expect(rows[0]).toEqual([
      '2',
      round(target),
      '7',
      `${Math.round((7 / target) * 100)}%`,
      '3',
      '21',
      `${Math.round((21 / target) * 100)}%`,
      round(target / 3.5 - 1),
      (target / 3.5).toFixed(2),
    ]);
    expect(rows[8].slice(2, 6)).toEqual(['35', rows[8][3], '1', '35']);
    expect(container.querySelectorAll('thead th')).toHaveLength(9);
  });
});

describe('TreesLimitChart', () => {
  it('draws the best turn of each level against the limit', () => {
    const { container } = render(
      <TreesLimitChart
        pace='2'
        cap='9'
        placement='Gaps:8,24/12,28'
        perUse='1'
        add='1'
        limits='2,10,20,30'
        at='12,30'
        {...LABELS}
      />,
    );
    const s = shape(container);
    expect(s).toMatchObject({ lines: 2, dots: 8 });
    expect(s.text).toContain('level 12');
    expect(s.text).toContain('level 30');
    expect(s.text).toContain('x title');
    expect(container.querySelector('svg')?.getAttribute('aria-label')).toBe(
      'chart name',
    );
  });

  it('moves the lines when the native cast is sized at a peer', () => {
    const points = (peer?: string): string | null =>
      render(
        <TreesLimitChart
          pace='2'
          cap='9'
          placement='Gaps:8,24/12,28'
          perUse='1'
          add='1'
          limits='2,10,20,30'
          at='12,30'
          peer={peer}
          {...LABELS}
        />,
      )
        .container.querySelectorAll('polyline')[1]
        .getAttribute('points');
    expect(points('Peer:20:0:1')).not.toBe(points());
  });
});
