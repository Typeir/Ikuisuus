/**
 * @fileoverview TreesCastingCharts tests
 * @description Checks the lines, points and labels each casting chart draws.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/spells/TreesCastingCharts
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  TreesBreakEvenChart,
  TreesRaiseChart,
  TreesRulesChart,
} from '@/modules/labs-trees/presentation/components/spells/TreesCastingCharts';

const LABELS = {
  yLabel: 'y title',
  xLabel: 'x title',
  ariaLabel: 'chart name',
};

const shape = (
  container: HTMLElement,
): { lines: number; dots: number; text: string } => ({
  lines: container.querySelectorAll('polyline').length,
  dots: container.querySelectorAll('circle').length,
  text: container.querySelector('svg')?.textContent ?? '',
});

const raise = (show: 'rote' | 'cast'): HTMLElement =>
  render(
    <TreesRaiseChart
      casts='4'
      perCast='1'
      lines='One dart:flat:1;No loss:none:1'
      ceiling='Ceiling'
      add='1'
      last='9'
      show={show}
      {...LABELS}
    />,
  ).container;

describe('TreesRaiseChart', () => {
  it('draws each variant and the ceiling for the whole rote', () => {
    const s = shape(raise('rote'));
    expect(s).toMatchObject({ lines: 3, dots: 27 });
    expect(s.text).toContain('One dart');
    expect(s.text).toContain('Ceiling');
    expect(s.text).toContain('y title');
    expect(s.text).toContain('x title');
  });

  it('draws the same lines for one cast', () => {
    const rote = raise('rote').querySelectorAll('polyline')[2];
    const cast = raise('cast').querySelectorAll('polyline')[2];
    expect(cast.getAttribute('points')).not.toBe(rote.getAttribute('points'));
    expect(cast.getAttribute('stroke-dasharray')).toBe('5 4');
  });
});

describe('TreesBreakEvenChart', () => {
  it('draws one line per count of levels raised', () => {
    const { container } = render(
      <TreesBreakEvenChart casts='2,3,4' steps='1,2' {...LABELS} />,
    );
    expect(shape(container)).toMatchObject({ lines: 2, dots: 6 });
    expect(container.querySelector('svg')?.getAttribute('aria-label')).toBe(
      'chart name',
    );
  });
});

describe('TreesRulesChart', () => {
  it('draws the six variants of one rote price for each rule', () => {
    const chart = (rule: 'native' | 'budget'): HTMLElement =>
      render(
        <TreesRulesChart
          gains='0,0.5,1'
          top='9'
          pace='2'
          add='1'
          rule={rule}
          {...LABELS}
        />,
      ).container;
    const native = chart('native');
    expect(shape(native)).toMatchObject({ lines: 6, dots: 18 });
    expect(shape(native).text).toContain('1 per level, cast');
    expect(shape(native).text).toContain('+50%');
    expect(native.querySelector('polyline')?.getAttribute('points')).not.toBe(
      chart('budget').querySelector('polyline')?.getAttribute('points'),
    );
  });

  it('moves rule one when the bar is the growth of a peer', () => {
    const points = (peer?: string): (string | null)[] =>
      [
        ...render(
          <TreesRulesChart
            gains='0,0.25,0.5,1'
            top='10'
            pace='3'
            add='1'
            rule='native'
            peer={peer}
            {...LABELS}
          />,
        ).container.querySelectorAll('polyline'),
      ].map((line) => line.getAttribute('points'));
    expect(points('Peer:20:0:1')).not.toEqual(points());
  });
});
