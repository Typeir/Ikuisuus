/**
 * @fileoverview Tests for the material card.
 * @module tests/unit/src/modules/library/presentation/components/slots/item/Material.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-29
 */

import Material from '@/modules/library/presentation/components/slots/item/Material';
import { Availability } from '@/modules/library/presentation/components/slots/utils/slotElements';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, it } from 'vitest';

/**
 * Reads the slot names the card printed, in order.
 *
 * @returns {(string | null)[]} Slot names
 */
const printed = (): (string | null)[] =>
  Array.from(document.querySelectorAll('[data-item-stats] [data-slot]')).map(
    (row) => row.getAttribute('data-slot'),
  );

describe('Material', () => {
  it('prints its slots as rows in schema order', () => {
    render(
      <Material price='1 gp' quality='Enhanced' burden='1 burden'>
        <p>Body text.</p>
      </Material>,
    );
    expect(printed()).toEqual(['quality', 'burden', 'price']);
    expect(screen.getByText('Body text.')).toBeInTheDocument();
    expect(
      document.querySelector('[data-item-kind="material"]'),
    ).not.toBeNull();
  });

  it('reads a slot written as an element', () => {
    render(
      <Material quality='Supreme'>
        <p>
          <Availability>Test place</Availability>
        </p>
      </Material>,
    );
    expect(printed()).toEqual(['quality', 'availability']);
    expect(screen.getByText('Test place')).toBeInTheDocument();
  });

  it('draws the chart for a quality that names a grade', () => {
    render(<Material quality='Supreme' />);
    expect(document.querySelector('[data-material-chart]')).not.toBeNull();
    expect(screen.getByText('tiers')).toBeInTheDocument();
  });

  it('draws no chart and no rows without slots', () => {
    render(
      <Material>
        <p>Only text.</p>
      </Material>,
    );
    expect(document.querySelector('[data-material-chart]')).toBeNull();
    expect(document.querySelector('[data-item-stats]')).toBeNull();
  });
});
