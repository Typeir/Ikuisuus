/**
 * @fileoverview CarryingCapacityCalculator Unit Tests
 *
 * @module tests/unit/src/modules/character-builder/presentation/CarryingCapacity/carryingCapacityCalculator.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-05-08
 */

import { CarryingCapacityCalculator } from '@/modules/character-builder/presentation/CarryingCapacity/carryingCapacityCalculator';
import { useSheetData } from '@/modules/character-builder/application/context/activeSheetContext';
import { createEmptyCharacter } from '@/modules/character-builder/lib/utils/characterStorage';
import { fireEvent, screen } from '@testing-library/react';
import { renderWithActiveSheet } from '@tests/setup/renderWithActiveSheet';
import { describe, expect, it, vi } from 'vitest';

/** Assert against real English copy — thresholds are interpolated into it. */
vi.mock('next-intl', async (importOriginal) => {
  const { createRealMessageIntlMock } = await import('@tests/setup/intlMock');
  return createRealMessageIntlMock(
    await importOriginal<Record<string, unknown>>(),
  );
});

describe('CarryingCapacityCalculator', () => {
  const baseSheet = () => {
    const data = createEmptyCharacter();
    data.abilityScores = {
      ...data.abilityScores,
      str: 15,
    };
    return data;
  };

  it('renders default Medium biped thresholds for STR 15', () => {
    renderWithActiveSheet(<CarryingCapacityCalculator />, {
      character: baseSheet(),
    });
    expect(screen.getByText(/Light ≤ 30 burden/)).toBeTruthy();
    expect(screen.getByText(/Medium ≤ 60 burden/)).toBeTruthy();
    expect(screen.getByText(/Heavy ≤ 90 burden/)).toBeTruthy();
  });

  it('updates thresholds when size changes to Large', () => {
    renderWithActiveSheet(<CarryingCapacityCalculator />, {
      character: baseSheet(),
    });
    const sizeSelect = screen.getByLabelText(/Size/) as HTMLSelectElement;
    fireEvent.change(sizeSelect, { target: { value: 'large' } });
    expect(screen.getByText(/Heavy ≤ 180 burden/)).toBeTruthy();
  });

  it('classifies the load as Medium when carried exceeds light threshold', () => {
    renderWithActiveSheet(<CarryingCapacityCalculator />, {
      character: baseSheet(),
    });
    const carriedInput = screen.getByLabelText(/Carried/) as HTMLInputElement;
    fireEvent.change(carriedInput, { target: { value: '45' } });
    expect(screen.getByText('Medium load')).toBeTruthy();
  });

  it('shows Over capacity when carried exceeds heavy threshold', () => {
    renderWithActiveSheet(<CarryingCapacityCalculator />, {
      character: baseSheet(),
    });
    const carriedInput = screen.getByLabelText(/Carried/) as HTMLInputElement;
    fireEvent.change(carriedInput, { target: { value: '500' } });
    expect(screen.getByText('Over capacity')).toBeTruthy();
  });

  it('reads stored carry inputs from the character', () => {
    renderWithActiveSheet(<CarryingCapacityCalculator />, {
      character: {
        ...baseSheet(),
        carrying: { size: 'large', extraLb: 500 },
      },
    });
    expect(screen.getByText(/Heavy ≤ 180 burden/)).toBeTruthy();
    expect(screen.getByText('Over capacity')).toBeTruthy();
    expect(
      (screen.getByLabelText(/Size/) as HTMLSelectElement).value,
    ).toBe('large');
  });

  it('writes every input change to the character', () => {
    renderWithActiveSheet(
      <>
        <CarryingCapacityCalculator />
        <CarryingProbe />
      </>,
      { character: baseSheet() },
    );
    fireEvent.change(screen.getByLabelText(/Size/), {
      target: { value: 'small' },
    });
    fireEvent.change(screen.getByLabelText(/Carried/), {
      target: { value: '12' },
    });
    expect(JSON.parse(screen.getByTestId('probe').textContent ?? '')).toEqual(
      { size: 'small', extraLb: 12 },
    );
  });
});

/**
 * Prints the stored `carrying` field.
 *
 * @returns {JSX.Element} Probe span
 */
function CarryingProbe() {
  const data = useSheetData();
  return <span data-testid='probe'>{JSON.stringify(data.carrying ?? {})}</span>;
}
