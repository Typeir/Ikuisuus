/**
 * @fileoverview AbilityEditor Tests
 * @description Create and edit modes, name validation, type choice, MDX previews and the saved payload of the ability editor.
 *
 * @module tests/unit/src/modules/character-builder/presentation/tabs/abilities/AbilityEditor.test
 */

import type { CharacterAbility } from '@/lib/types/character';
import { AbilityEditor } from '@/modules/character-builder/presentation/tabs/abilities/AbilityEditor';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next-intl', async (importOriginal) => {
  const { createRealMessageIntlMock } = await import('@tests/setup/intlMock');
  return createRealMessageIntlMock(
    await importOriginal<typeof import('next-intl')>(),
  );
});

const EXISTING: CharacterAbility = {
  id: 'a1',
  name: 'Fireball',
  type: 'Spell',
  mechanics: '**Range**: 60 ft',
  description: 'A bright streak flashes.',
  source: 'fireball',
  importedFrom: 'spells',
};

/**
 * Finds the save button of an editor dialog by its mode-specific label.
 *
 * @function saveButton
 * @param {'Add Ability' | 'Save'} label - Visible label of the button
 * @returns {HTMLElement} The save button
 */
function saveButton(label: 'Add Ability' | 'Save'): HTMLElement {
  return within(screen.getByRole('dialog')).getByRole('button', {
    name: label,
  });
}

describe('AbilityEditor', () => {
  describe('create mode', () => {
    it('opens an empty, focused form titled for adding', () => {
      render(<AbilityEditor onSave={vi.fn()} onCancel={vi.fn()} />);

      const dialog = screen.getByRole('dialog', { name: 'Add Ability' });
      expect(dialog).toHaveAttribute('aria-modal', 'true');
      expect(
        within(dialog).getByRole('heading', { name: 'Add Ability' }),
      ).toBeInTheDocument();
      expect(screen.getByLabelText('Name')).toHaveValue('');
      expect(screen.getByLabelText('Name')).toHaveFocus();
      expect(screen.getByLabelText('Mechanics')).toHaveValue('');
      expect(screen.getByLabelText('Description')).toHaveValue('');
      expect(screen.getByRole('button', { name: 'Type' })).toHaveTextContent(
        'Other',
      );
    });

    it('treats a null existing ability as create mode', () => {
      render(
        <AbilityEditor existing={null} onSave={vi.fn()} onCancel={vi.fn()} />,
      );

      expect(
        screen.getByRole('dialog', { name: 'Add Ability' }),
      ).toBeInTheDocument();
    });

    it('keeps save disabled until the name has a non-blank character', async () => {
      const user = userEvent.setup();
      const onSave = vi.fn();
      render(<AbilityEditor onSave={onSave} onCancel={vi.fn()} />);

      expect(saveButton('Add Ability')).toBeDisabled();

      await user.type(screen.getByLabelText('Name'), '   ');
      expect(saveButton('Add Ability')).toBeDisabled();
      await user.click(saveButton('Add Ability'));
      expect(onSave).not.toHaveBeenCalled();

      await user.type(screen.getByLabelText('Name'), 'x');
      expect(saveButton('Add Ability')).toBeEnabled();
    });

    it('saves a new ability with a trimmed name, a fresh id and no provenance', async () => {
      const user = userEvent.setup();
      const onSave = vi.fn<(ability: CharacterAbility) => void>();
      render(<AbilityEditor onSave={onSave} onCancel={vi.fn()} />);

      await user.type(screen.getByLabelText('Name'), '  Second Wind  ');
      await user.type(screen.getByLabelText('Mechanics'), 'Bonus action');
      await user.type(screen.getByLabelText('Description'), 'Regain vigour.');
      await user.click(saveButton('Add Ability'));

      expect(onSave).toHaveBeenCalledTimes(1);
      const saved = onSave.mock.calls[0][0];
      expect(saved).toEqual({
        id: expect.any(String),
        name: 'Second Wind',
        type: 'Other',
        mechanics: 'Bonus action',
        description: 'Regain vigour.',
        source: undefined,
        importedFrom: undefined,
      });
      expect(saved.id).not.toBe('');
    });

    it('gives two saved abilities different ids', async () => {
      const user = userEvent.setup();
      const onSave = vi.fn<(ability: CharacterAbility) => void>();
      render(<AbilityEditor onSave={onSave} onCancel={vi.fn()} />);

      await user.type(screen.getByLabelText('Name'), 'Twin');
      await user.click(saveButton('Add Ability'));
      await user.click(saveButton('Add Ability'));

      expect(onSave).toHaveBeenCalledTimes(2);
      expect(onSave.mock.calls[0][0].id).not.toBe(onSave.mock.calls[1][0].id);
    });

    it('saves the type picked from the type list', async () => {
      const user = userEvent.setup();
      const onSave = vi.fn<(ability: CharacterAbility) => void>();
      render(<AbilityEditor onSave={onSave} onCancel={vi.fn()} />);

      await user.click(screen.getByRole('button', { name: 'Type' }));
      const options = within(screen.getByRole('listbox')).getAllByRole(
        'option',
      );
      expect(options.map((option) => option.textContent)).toEqual(
        expect.arrayContaining([
          'Spell',
          'Feature',
          'Feat',
          'Heirloom',
          'Trinket',
          'Other',
        ]),
      );
      await user.click(screen.getByRole('option', { name: 'Heirloom' }));
      await user.type(screen.getByLabelText('Name'), 'Old Blade');
      await user.click(saveButton('Add Ability'));

      expect(onSave.mock.calls[0][0]).toMatchObject({
        name: 'Old Blade',
        type: 'Heirloom',
      });
    });
  });

  describe('edit mode', () => {
    it('opens prefilled and titled for editing', () => {
      render(
        <AbilityEditor
          existing={EXISTING}
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />,
      );

      expect(
        screen.getByRole('dialog', { name: 'Edit Ability' }),
      ).toBeInTheDocument();
      expect(screen.getByLabelText('Name')).toHaveValue('Fireball');
      expect(screen.getByLabelText('Mechanics')).toHaveValue(
        '**Range**: 60 ft',
      );
      expect(screen.getByLabelText('Description')).toHaveValue(
        'A bright streak flashes.',
      );
      expect(screen.getByRole('button', { name: 'Type' })).toHaveTextContent(
        'Spell',
      );
      expect(saveButton('Save')).toBeEnabled();
    });

    it('saves the edits under the original id and provenance', async () => {
      const user = userEvent.setup();
      const onSave = vi.fn<(ability: CharacterAbility) => void>();
      render(
        <AbilityEditor
          existing={EXISTING}
          onSave={onSave}
          onCancel={vi.fn()}
        />,
      );

      await user.clear(screen.getByLabelText('Name'));
      await user.type(screen.getByLabelText('Name'), 'Greater Fireball');
      await user.clear(screen.getByLabelText('Description'));
      await user.click(saveButton('Save'));

      expect(onSave).toHaveBeenCalledTimes(1);
      expect(onSave).toHaveBeenCalledWith({
        id: 'a1',
        name: 'Greater Fireball',
        type: 'Spell',
        mechanics: '**Range**: 60 ft',
        description: '',
        source: 'fireball',
        importedFrom: 'spells',
      });
    });

    it('disables save once the name is cleared', async () => {
      const user = userEvent.setup();
      render(
        <AbilityEditor
          existing={EXISTING}
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />,
      );

      await user.clear(screen.getByLabelText('Name'));

      expect(saveButton('Save')).toBeDisabled();
    });

    it('reloads the form when a different ability is passed in', () => {
      const { rerender } = render(
        <AbilityEditor
          existing={EXISTING}
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />,
      );

      rerender(
        <AbilityEditor
          existing={{
            id: 'a2',
            name: 'Alert',
            type: 'Feat',
            mechanics: '',
            description: 'Always ready.',
          }}
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />,
      );

      expect(screen.getByLabelText('Name')).toHaveValue('Alert');
      expect(screen.getByLabelText('Mechanics')).toHaveValue('');
      expect(screen.getByLabelText('Description')).toHaveValue('Always ready.');
      expect(screen.getByRole('button', { name: 'Type' })).toHaveTextContent(
        'Feat',
      );
    });
  });

  describe('cancel', () => {
    it('reports cancel without saving', async () => {
      const user = userEvent.setup();
      const onSave = vi.fn();
      const onCancel = vi.fn();
      render(
        <AbilityEditor
          existing={EXISTING}
          onSave={onSave}
          onCancel={onCancel}
        />,
      );

      await user.click(screen.getByRole('button', { name: 'Cancel' }));

      expect(onCancel).toHaveBeenCalledTimes(1);
      expect(onSave).not.toHaveBeenCalled();
    });
  });

  describe('previews', () => {
    it('renders nothing compiled until a preview is switched on', () => {
      render(
        <AbilityEditor
          existing={EXISTING}
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />,
      );

      expect(screen.queryByText('Range')).not.toBeInTheDocument();
      expect(
        screen.queryByText('A bright streak flashes.', { selector: 'p' }),
      ).not.toBeInTheDocument();
    });

    it('toggles the compiled mechanics preview on and off', async () => {
      const user = userEvent.setup();
      render(
        <AbilityEditor
          existing={EXISTING}
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />,
      );
      const [mechanicsToggle] = screen.getAllByRole('button', {
        name: 'Preview',
      });

      await user.click(mechanicsToggle);
      expect(screen.getByText('Range').tagName).toBe('STRONG');
      expect(
        screen.queryByText('A bright streak flashes.', { selector: 'p' }),
      ).not.toBeInTheDocument();

      await user.click(mechanicsToggle);
      expect(screen.queryByText('Range')).not.toBeInTheDocument();
    });

    it('previews the description independently of the mechanics', async () => {
      const user = userEvent.setup();
      render(
        <AbilityEditor
          existing={EXISTING}
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />,
      );
      const [, descriptionToggle] = screen.getAllByRole('button', {
        name: 'Preview',
      });

      await user.click(descriptionToggle);

      expect(
        screen.getByText('A bright streak flashes.', { selector: 'p' }),
      ).toBeInTheDocument();
      expect(screen.queryByText('Range')).not.toBeInTheDocument();
    });

    it('follows the text as it is typed while the preview is on', async () => {
      const user = userEvent.setup();
      render(<AbilityEditor onSave={vi.fn()} onCancel={vi.fn()} />);
      const [mechanicsToggle] = screen.getAllByRole('button', {
        name: 'Preview',
      });

      await user.click(mechanicsToggle);
      expect(screen.queryByRole('emphasis')).not.toBeInTheDocument();

      await user.type(screen.getByLabelText('Mechanics'), '*swift*');

      expect(screen.getByText('swift').tagName).toBe('EM');
    });

    it('flags MDX that does not compile', async () => {
      const user = userEvent.setup();
      render(
        <AbilityEditor
          existing={{ ...EXISTING, mechanics: 'Before <Unclosed after' }}
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />,
      );
      const [mechanicsToggle] = screen.getAllByRole('button', {
        name: 'Preview',
      });

      await user.click(mechanicsToggle);

      expect(screen.getByText('Invalid MDX')).toBeInTheDocument();
    });
  });
});
