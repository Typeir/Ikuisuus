/**
 * @fileoverview FuzzTip tests
 * @description Checks the shared fuzzy mark, its tooltip parts and its text variant.
 *
 * @module tests/unit/src/modules/labs-economy/presentation/charts/FuzzTip
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-20
 */

import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { FuzzTip } from '@/modules/labs-economy/presentation/charts/FuzzTip';

describe('FuzzTip', () => {
  it('renders the mark, then the name, the note, the full render and the foot', () => {
    const { container } = render(
      <FuzzTip
        name='Longsword'
        label='Longsword: band'
        mark='15*'
        sub='note'
        foot='foot'>
        <i>full</i>
      </FuzzTip>,
    );
    const span = container.querySelector('[data-fuzz]');
    expect(span).toHaveAttribute('tabindex', '0');
    expect(span).toHaveAttribute('aria-label', 'Longsword: band');
    expect(span?.textContent).toBe('15*Longswordnotefullfoot');
    expect(container.querySelector('b')?.textContent).toBe('Longsword');
  });

  it('leaves the notes out when none is given', () => {
    const { container } = render(
      <FuzzTip name='Longsword' label='l' mark='m'>
        <i>full</i>
      </FuzzTip>,
    );
    expect(container.querySelectorAll('div')).toHaveLength(
      render(
        <FuzzTip name='Longsword' label='l' mark='m' sub='s'>
          <i>full</i>
        </FuzzTip>,
      ).container.querySelectorAll('div').length - 1,
    );
  });

  it('adds a class to a text mark', () => {
    const plain = render(
      <FuzzTip name='n' label='l' mark='m'>
        x
      </FuzzTip>,
    ).container.querySelector('[data-fuzz]');
    const text = render(
      <FuzzTip name='n' label='l' mark='m' text>
        x
      </FuzzTip>,
    ).container.querySelector('[data-fuzz]');
    expect(text?.className).not.toBe(plain?.className);
  });
});
