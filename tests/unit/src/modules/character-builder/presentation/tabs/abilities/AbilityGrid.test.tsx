/**
 * @fileoverview AbilityGrid Tests
 * @description Empty state, card order and per-card edit and delete routing of the ability grid.
 *
 * @module tests/unit/src/modules/character-builder/presentation/tabs/abilities/AbilityGrid.test
 */

import type { CharacterAbility } from '@/lib/types/character';
import { AbilityGrid } from '@/modules/character-builder/presentation/tabs/abilities/AbilityGrid';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next-intl', async (importOriginal) => {
  const { createRealMessageIntlMock } = await import('@tests/setup/intlMock');
  return createRealMessageIntlMock(
    await importOriginal<typeof import('next-intl')>(),
  );
});

const EMPTY_TEXT = 'No abilities yet. Import a spell or add a custom ability.';

const ABILITIES: CharacterAbility[] = [
  {
    id: 'a1',
    name: 'Fireball',
    type: 'Spell',
    mechanics: '',
    description: 'Burns.',
  },
  {
    id: 'a2',
    name: 'Second Wind',
    type: 'Feature',
    mechanics: '',
    description: 'Heals.',
  },
  {
    id: 'a3',
    name: 'Alert',
    type: 'Feat',
    mechanics: '',
    description: '',
  },
];

describe('AbilityGrid', () => {
  it('shows the empty state and no cards for an empty list', () => {
    render(<AbilityGrid abilities={[]} editing onEdit={vi.fn()} />);

    expect(screen.getByText(EMPTY_TEXT)).toBeInTheDocument();
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });

  it('renders one card per ability in list order', () => {
    render(<AbilityGrid abilities={ABILITIES} />);

    expect(
      screen.getAllByRole('article').map((card) => card.getAttribute('aria-label')),
    ).toEqual(['Fireball', 'Second Wind', 'Alert']);
    expect(screen.getByText('Burns.')).toBeInTheDocument();
    expect(screen.queryByText(EMPTY_TEXT)).not.toBeInTheDocument();
  });

  it('keeps edit controls off the cards by default', () => {
    render(
      <AbilityGrid abilities={ABILITIES} onEdit={vi.fn()} onDelete={vi.fn()} />,
    );

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('gives every card edit and delete controls while editing', () => {
    render(
      <AbilityGrid
        abilities={ABILITIES}
        editing
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    for (const { name } of ABILITIES) {
      expect(
        screen.getByRole('button', { name: `Edit ${name}` }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: `Delete ${name}` }),
      ).toBeInTheDocument();
    }
  });

  it('omits the controls whose handler is missing', () => {
    render(<AbilityGrid abilities={ABILITIES} editing onDelete={vi.fn()} />);

    expect(
      screen.queryByRole('button', { name: 'Edit Fireball' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Delete Fireball' }),
    ).toBeInTheDocument();
  });

  it('reports the id of the card whose edit button was clicked', async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    render(
      <AbilityGrid
        abilities={ABILITIES}
        editing
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Edit Second Wind' }));

    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(onEdit).toHaveBeenCalledWith('a2');
    expect(onDelete).not.toHaveBeenCalled();
  });

  it('reports the id of the card whose delete button was clicked', async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    render(
      <AbilityGrid
        abilities={ABILITIES}
        editing
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Delete Alert' }));

    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledWith('a3');
    expect(onEdit).not.toHaveBeenCalled();
  });
});
