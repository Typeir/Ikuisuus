/**
 * @fileoverview Unit tests for the bar and stacked bar chart wrappers.
 *
 * @module tests/unit/src/modules/labs-economy/presentation/charts/Bars.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen } from '@testing-library/react';
import {
  Caption,
  Swatch,
} from '@/modules/labs-economy/presentation/blocks/Keys';
import {
  Bar,
  Bars,
  Part,
  Stack,
  StackRef,
  StackRow,
} from '@/modules/labs-economy/presentation/charts/Bars';

describe('Bars', () => {
  it('draws one bar per bar element', () => {
    const { container } = render(
      <Bars ariaLabel='wages' format='sp'>
        <Bar label='porter' value={2} />
        <Bar label='smith' value={3} colour='copper' />
      </Bars>,
    );
    expect(screen.getByRole('img', { name: 'wages' })).toBeInTheDocument();
    expect(container.querySelectorAll('rect')).toHaveLength(2);
    expect(Bar({ label: 'x', value: 1 })).toBeNull();
  });
});

describe('Stack', () => {
  it('draws rows of parts with a legend, a reference and a caption', () => {
    const { container } = render(
      <Stack ariaLabel='year'>
        <Swatch colour='wheat' square>
          grain
        </Swatch>
        <StackRef value={6} label='wage' />
        <StackRow label='raw' total='10 sp'>
          <Part value={4} colour='wheat' label='grain' />
          <Part value={2} colour='silver' label='rent' />
        </StackRow>
        <Caption>note</Caption>
      </Stack>,
    );
    expect(container.querySelector('figure')).not.toBeNull();
    expect(screen.getByText('grain')).toBeInTheDocument();
    expect(screen.getByText('wage')).toBeInTheDocument();
    expect(screen.getByText('note').tagName).toBe('FIGCAPTION');
    expect(container.querySelectorAll('rect')).toHaveLength(2);
    expect([
      Part({ value: 1, colour: 'v', label: 'p' }),
      StackRef({ value: 1, label: 'r' }),
      StackRow({ label: 'r', children: null }),
    ]).toEqual([null, null, null]);
  });

  it('omits the legend without swatches', () => {
    const { container } = render(
      <Stack>
        <StackRow label='raw'>
          <Part value={1} colour='v' label='p' />
        </StackRow>
      </Stack>,
    );
    expect(container.querySelector('figure')?.firstElementChild?.tagName).toBe(
      'svg',
    );
  });
});
