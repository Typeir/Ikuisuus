/**
 * @fileoverview Unit tests for the scatter, ladder and dumbbell wrappers.
 *
 * @module tests/unit/src/modules/labs-economy/presentation/charts/Lines.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen } from '@testing-library/react';
import { Caption } from '@/modules/labs-economy/presentation/blocks/Keys';
import {
  Dumbbell,
  DumbbellMark,
  Ladder,
  LadderBand,
  LadderLine,
  Pair,
  Point,
  Scatter,
  ScatterRef,
  Series,
} from '@/modules/labs-economy/presentation/charts/Lines';

describe('Scatter', () => {
  it('draws series points and references', () => {
    const { container } = render(
      <Scatter xLabel='value' yLabel='price'>
        <ScatterRef k={1} label='par' />
        <Series name='swords' colour='copper' connect>
          <Point x={1} y={1} />
          <Point x={10} y={20} />
        </Series>
      </Scatter>,
    );
    expect(container.querySelectorAll('circle')).toHaveLength(2);
    expect(screen.getByText('par')).toBeInTheDocument();
    expect([
      Point({ x: 1, y: 1 }),
      ScatterRef({ k: 1, label: 'l' }),
      Series({ name: 's', colour: 'v', children: null }),
    ]).toEqual([null, null, null]);
  });
});

describe('Ladder', () => {
  it('draws lines and bands', () => {
    const { container } = render(
      <Ladder categories={['I', 'II']}>
        <LadderBand from={0} to={0} label='early' />
        <LadderLine name='sword' colour='v' values={[1, 10]} />
      </Ladder>,
    );
    expect(container.querySelectorAll('polyline')).toHaveLength(1);
    expect(screen.getByText('early')).toBeInTheDocument();
    expect([
      LadderLine({ name: 'l', colour: 'v', values: [] }),
      LadderBand({ from: 0, to: 0, label: 'b' }),
    ]).toEqual([null, null]);
  });
});

describe('Dumbbell', () => {
  it('draws pairs with a legend, marks and a caption', () => {
    render(
      <Dumbbell aLabel='value' bLabel='price' aColour='silver'>
        <DumbbellMark gp={1} label='one' />
        <Pair label='sword' a={1} b={10} />
        <Caption>note</Caption>
      </Dumbbell>,
    );
    expect(screen.getByText('value').querySelector('i')).toHaveStyle({
      background: 'var(--color-info)',
    });
    expect(screen.getByText('price').querySelector('i')).toHaveStyle({
      background: 'var(--color-warning)',
    });
    expect(screen.getByText('note').tagName).toBe('FIGCAPTION');
    expect([
      Pair({ label: 'p', a: 1, b: 2 }),
      DumbbellMark({ gp: 1, label: 'l' }),
    ]).toEqual([null, null]);
  });

  it('uses the default first colour', () => {
    render(
      <Dumbbell aLabel='a' bLabel='b' bColour='gold'>
        <Pair label='x' a={1} b={2} />
      </Dumbbell>,
    );
    expect(screen.getByText('a').querySelector('i')).toHaveStyle({
      background: 'var(--color-secondary)',
    });
  });
});
