/**
 * @fileoverview Tests for the material chart.
 * @module tests/unit/src/modules/library/presentation/components/slots/item/MaterialChart.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-29
 */

import MaterialChart from '@/modules/library/presentation/components/slots/item/MaterialChart';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, it } from 'vitest';

describe('MaterialChart', () => {
  it('draws the six grades and marks the tiers of the material', () => {
    render(<MaterialChart quality='Superior' />);
    expect(
      screen.getByRole('img', {
        name: 'chartTitle',
      }),
    ).toBeInTheDocument();
    for (const grade of ['mundane', 'enhanced', 'superior', 'true']) {
      expect(screen.getByText(`grades.${grade}`)).toBeInTheDocument();
    }
    expect(screen.getByText('tiers')).toBeInTheDocument();
  });

  it('names one tier for a grade that serves one', () => {
    render(<MaterialChart quality='true' />);
    expect(screen.getByText('tier')).toBeInTheDocument();
  });

  it('draws nothing for a quality that names no grade', () => {
    const { container } = render(<MaterialChart quality='fine' />);
    expect(container.querySelector('[data-material-chart]')).toBeNull();
  });
});
