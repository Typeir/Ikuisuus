/**
 * @fileoverview Unit tests for the rulers, notches and creature swarm figures.
 *
 * @module tests/unit/src/modules/labs-economy/domain/charts/figures.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import {
  notchesFigure,
  rulersFigure,
  swarmFigure,
} from '@/modules/labs-economy/domain/charts/figures';
import type { SvgNode } from '@/modules/labs-economy/domain/charts/svgTree';

const all = (n: SvgNode): SvgNode[] => [n, ...(n.children ?? []).flatMap(all)];
const of = (n: SvgNode, tag: string): SvgNode[] =>
  all(n).filter((c) => c.tag === tag);

describe('rulersFigure', () => {
  it('draws one row per ruler with a label per tick', () => {
    const svg = rulersFigure(
      [0.01, 1],
      [
        { name: 'Coins', labels: ['1 cp', '1 gp'] },
        { name: 'Days', labels: ['a', 'b'] },
      ],
      'rulers',
    );
    expect(svg.attrs.viewBox).toBe('0 0 1000 134');
    expect(of(svg, 'circle')).toHaveLength(4);
    expect(of(svg, 'text').map((t) => t.text)).toEqual([
      'Coins',
      '1 cp',
      '1 gp',
      'Days',
      'a',
      'b',
    ]);
  });
});

describe('notchesFigure', () => {
  it('fills the notches a rung allows', () => {
    const svg = notchesFigure(
      [
        {
          rung: 'True',
          detail: '2d12',
          notches: 2,
          caption: 'up to 2 sockets',
        },
      ],
      'notches',
    );
    expect(of(svg, 'circle').map((c) => c.attrs.class)).toEqual([
      'notch on',
      'notch on',
      'notch',
      'notch',
      'notch',
    ]);
  });
});

describe('swarmFigure', () => {
  it('places creatures over coloured bands', () => {
    const svg = swarmFigure(
      [{ from: 0, to: 7, grade: 'Mundane', colour: 'ink-3' }],
      [
        { lethality: 1, colour: 'ink-3', tip: 'rat' },
        { lethality: 1, colour: 'ink-3', tip: 'bat' },
      ],
      'swarm',
      'Lethality',
    );
    const dots = of(svg, 'circle');
    expect(dots.map((d) => d.attrs['data-tip'])).toEqual(['rat', 'bat']);
    expect(dots[0].attrs.cy).not.toBe(dots[1].attrs.cy);
    expect(of(svg, 'rect')[0].style).toEqual({
      fill: 'var(--color-secondary)',
    });
    expect(swarmFigure([], [], 'empty', 'L').attrs.viewBox).toBe('0 0 960 90');
  });
});
