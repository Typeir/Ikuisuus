/**
 * @fileoverview Tests slain checkbox render and click behavior in CombatantRow.
 * @description Verifies the slain checkbox renders, responds to clicks, and reflects slain state.
 * @module tests/unit/src/modules/encounter-planner/presentation/combatantRow/slainCheckboxBasic.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-01-17
 *
 * @requires vitest
 * @requires @testing-library/react
 * @requires @testing-library/user-event
 * @requires @/modules/encounter-planner/presentation/combatantRow
 * @requires @/modules/encounter-planner/domain/combat/inProgressCombat.types
 *
 */

import { CombatantRow } from '@/modules/encounter-planner/presentation/combatantRow';
import type { InProgressCombatant } from '@/modules/encounter-planner/domain/combat/inProgressCombat.types';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('react-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-dom')>();
  return {
    ...actual,
    createPortal: (node: React.ReactNode) => node,
  };
});

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

const createCombatant = (slain: boolean = false): InProgressCombatant => ({
  id: 'test-1',
  name: 'Test Monster',
  hpCurrent: 50,
  hpMax: 100,
  hpMaxOverride: null,
  tempHp: null,
  defence: 15,
  stats: { str: 16, dex: 14, con: 16, wis: 12, cha: 8 },
  conditions: [],
  initiativeValue: null,
  initiativeBonus: 2,
  tierBonus: 3,
  tierBonusOverride: null,
  speed: '30 ft.',
  hpFormula: '8d10 + 24',
  details: { buffs: [], items: [], spells: [], affixes: [] },
  slain,
  sessionOnly: false,
  sourceHref: undefined,
  crText: 'Lethality 5',
  heroicAwakening: {
    fateDieResult: 0,
    heroicDc: 0,
    awakened: false,
    tier: 'none',
    affixes: [],
    bonuses: { tierBonus: 0, defenceBonus: 0, savingThrowBonus: 0 },
    hpOverride: null,
  },
  mechanics: {
    lair: false,
    stratagem: false,
    legendaryDeed: false,
    resist: false,
  },
  legendaryDeedsUsed: [],
  resistRemaining: 0,
  locked: [],
});

describe('Slain Checkbox - Visual Only', () => {
  let mockOnUpdate: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockOnUpdate = vi.fn();
  });

  it('Step 1: Checkbox should render', () => {
    const combatant = createCombatant(false);

    render(
      <CombatantRow
        combatant={combatant}
        onUpdate={mockOnUpdate}
        onRemoveSessionOnly={vi.fn()}
        locale='en'
      />,
    );

    // Find the checkbox by its role
    const checkbox = screen.getByRole('checkbox', { name: /slain/i });

    expect(checkbox).toBeInTheDocument();
  });

  it('Step 2: Checkbox should be clickable', async () => {
    const user = userEvent.setup();
    const combatant = createCombatant(false);

    render(
      <CombatantRow
        combatant={combatant}
        onUpdate={mockOnUpdate}
        onRemoveSessionOnly={vi.fn()}
        locale='en'
      />,
    );

    const checkbox = screen.getByRole('checkbox', { name: /slain/i });

    // Click it
    await user.click(checkbox);

    // Verify it called onUpdate
    expect(mockOnUpdate).toHaveBeenCalled();
  });

  it('Step 3: Checkbox should display as checked when slain=true', () => {
    const combatant = createCombatant(true);

    render(
      <CombatantRow
        combatant={combatant}
        onUpdate={mockOnUpdate}
        onRemoveSessionOnly={vi.fn()}
        locale='en'
      />,
    );

    const checkbox = screen.getByRole('checkbox', {
      name: /slain/i,
    }) as HTMLInputElement;

    // Should be checked
    expect(checkbox.checked).toBe(true);
  });

  it('Step 4: Checkbox should display as unchecked when slain=false', () => {
    const combatant = createCombatant(false);

    render(
      <CombatantRow
        combatant={combatant}
        onUpdate={mockOnUpdate}
        onRemoveSessionOnly={vi.fn()}
        locale='en'
      />,
    );

    const checkbox = screen.getByRole('checkbox', {
      name: /slain/i,
    }) as HTMLInputElement;

    // Should NOT be checked
    expect(checkbox.checked).toBe(false);
  });
});
