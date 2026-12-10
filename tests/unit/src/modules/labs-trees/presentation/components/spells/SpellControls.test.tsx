/**
 * @fileoverview SpellControls tests
 * @description Checks the switches and number knobs of the spell-tier page and their actions.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/spells/SpellControls
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { DEFAULT_KNOBS } from '@/modules/labs-trees/domain/spells/model';
import { SPELLS_COPY } from '@/modules/labs-trees/presentation/copy/treesCopy';
import { SpellControls } from '@/modules/labs-trees/presentation/components/spells/SpellControls';

describe('SpellControls', () => {
  it('shows the knobs and reports every change', async () => {
    const on = {
      onPlace: vi.fn(),
      onSide: vi.fn(),
      onKnob: vi.fn(),
      onBase: vi.fn(),
    };
    render(
      <SpellControls knobs={{ ...DEFAULT_KNOBS }} copy={SPELLS_COPY} {...on} />,
    );
    const acc = screen.getByLabelText(
      SPELLS_COPY.knobs[0][1],
    ) as HTMLInputElement;
    expect(acc.value).toBe(String(DEFAULT_KNOBS.acc));
    expect(
      (screen.getByLabelText(SPELLS_COPY.knobs[1][1]) as HTMLInputElement)
        .value,
    ).toBe(String(DEFAULT_KNOBS.upt));
    expect(
      (screen.getByLabelText(SPELLS_COPY.knobs[2][1]) as HTMLInputElement)
        .value,
    ).toBe(String(DEFAULT_KNOBS.swings));
    fireEvent.change(acc, { target: { value: '95' } });
    expect(on.onKnob).toHaveBeenCalledWith('acc', '95');
    fireEvent.change(screen.getByLabelText(SPELLS_COPY.base), {
      target: { value: '5' },
    });
    expect(on.onBase).toHaveBeenCalledWith('5');
    await userEvent.click(
      screen.getByRole('button', { name: SPELLS_COPY.places[2][1] }),
    );
    expect(on.onPlace).toHaveBeenCalledWith('drop');
    await userEvent.click(
      screen.getByRole('button', { name: SPELLS_COPY.sides[1][1] }),
    );
    expect(on.onSide).toHaveBeenCalledWith('false');
  });
});
