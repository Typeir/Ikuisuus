/**
 * @fileoverview AbilitiesTab Tests
 * @description Add, edit, delete and import flows of the abilities tab against the real sheet, context, grid, editor and import panel.
 *
 * @module tests/unit/src/modules/character-builder/presentation/tabs/abilities/AbilitiesTab.test
 */

import type { SpellMetadata } from '@/lib/db/content/schemas/spellMetadata';
import { useFeats } from '@/lib/hooks/data/useFeats';
import { useHeirloomsForImport } from '@/lib/hooks/data/useHeirloomsForImport';
import { useSpellsForImport } from '@/lib/hooks/data/useSpellsForImport';
import { useTrinketsForImport } from '@/lib/hooks/data/useTrinketsForImport';
import type { CharacterAbility } from '@/lib/types/character';
import { AbilitiesTab } from '@/modules/character-builder/presentation/tabs/abilities/AbilitiesTab';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  renderWithActiveSheet,
  type RenderWithActiveSheetOptions,
} from '@tests/setup/renderWithActiveSheet';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next-intl', async (importOriginal) => {
  const { createRealMessageIntlMock } = await import('@tests/setup/intlMock');
  return createRealMessageIntlMock(
    await importOriginal<typeof import('next-intl')>(),
  );
});

const searchState = vi.hoisted(() => ({ ranks: null, loading: false }));

vi.mock('@/modules/search/application/useScopedSearch', () => ({
  useScopedSearch: () => searchState,
}));

vi.mock('@/lib/hooks/data/useSpellsForImport', () => ({
  useSpellsForImport: vi.fn(),
}));
vi.mock('@/lib/hooks/data/useHeirloomsForImport', () => ({
  useHeirloomsForImport: vi.fn(),
}));
vi.mock('@/lib/hooks/data/useTrinketsForImport', () => ({
  useTrinketsForImport: vi.fn(),
}));
vi.mock('@/lib/hooks/data/useFeats', () => ({
  useFeats: vi.fn(),
}));

const EMPTY_TEXT = 'No abilities yet. Import a spell or add a custom ability.';

const SPELLS: SpellMetadata[] = [
  {
    slug: 'shield',
    title: 'Shield',
    file: 'shield.mdx',
    link: '/spells/shield',
    level: 1,
    components: { somatic: true },
    description: 'An invisible barrier appears.',
  },
];

const FIREBALL: CharacterAbility = {
  id: 'a1',
  name: 'Fireball',
  type: 'Spell',
  mechanics: '',
  description: 'Burns.',
  source: 'fireball',
  importedFrom: 'spells',
};

const ALERT: CharacterAbility = {
  id: 'a2',
  name: 'Alert',
  type: 'Feat',
  mechanics: '',
  description: 'Always ready.',
};

/**
 * Builds the settled SWR fields shared by every import hook result.
 *
 * @function settled
 * @returns {{ isLoading: boolean; error: undefined; mutate: ReturnType<typeof vi.fn>; revalidate: () => void }} Shared result fields
 */
function settled() {
  return {
    isLoading: false,
    error: undefined,
    mutate: vi.fn(),
    revalidate: () => undefined,
  };
}

/**
 * Renders the tab inside the active-sheet stack.
 *
 * @function renderTab
 * @param {RenderWithActiveSheetOptions} [options] - Seed character and editing flag
 * @returns {void}
 */
function renderTab(options: RenderWithActiveSheetOptions = {}): void {
  renderWithActiveSheet(<AbilitiesTab />, options);
}

/**
 * Reads the names of the ability cards in document order.
 *
 * @function cardNames
 * @returns {(string | null)[]} Card names
 */
function cardNames(): (string | null)[] {
  return screen
    .queryAllByRole('article')
    .map((card) => card.getAttribute('aria-label'));
}

beforeEach(() => {
  vi.mocked(useSpellsForImport).mockImplementation(() => ({
    spells: SPELLS,
    ...settled(),
  }));
  vi.mocked(useHeirloomsForImport).mockImplementation(() => ({
    heirlooms: [],
    ...settled(),
  }));
  vi.mocked(useTrinketsForImport).mockImplementation(() => ({
    trinkets: [],
    ...settled(),
  }));
  vi.mocked(useFeats).mockImplementation(() => ({
    feats: [],
    ...settled(),
  }));
});

describe('AbilitiesTab', () => {
  describe('read mode', () => {
    it('shows the import panel beside an empty grid and no add button', () => {
      renderTab();

      expect(
        screen.getByRole('complementary', { name: 'Import' }),
      ).toBeInTheDocument();
      expect(screen.getByText(EMPTY_TEXT)).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Add Ability' }),
      ).not.toBeInTheDocument();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('lists the character abilities without edit controls', () => {
      renderTab({ character: { abilities: [FIREBALL, ALERT] } });

      expect(cardNames()).toEqual(['Fireball', 'Alert']);
      expect(
        screen.queryByRole('button', { name: 'Edit Fireball' }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Delete Fireball' }),
      ).not.toBeInTheDocument();
    });
  });

  describe('adding', () => {
    it('opens an empty editor from the add button', async () => {
      const user = userEvent.setup();
      renderTab({ editing: true });

      await user.click(screen.getByRole('button', { name: 'Add Ability' }));

      const dialog = screen.getByRole('dialog', { name: 'Add Ability' });
      expect(within(dialog).getByLabelText('Name')).toHaveValue('');
    });

    it('adds the saved ability as a card and closes the editor', async () => {
      const user = userEvent.setup();
      renderTab({ character: { abilities: [FIREBALL] }, editing: true });

      await user.click(screen.getByRole('button', { name: 'Add Ability' }));
      const dialog = screen.getByRole('dialog', { name: 'Add Ability' });
      await user.type(within(dialog).getByLabelText('Name'), 'Second Wind');
      await user.type(
        within(dialog).getByLabelText('Description'),
        'Regain vigour.',
      );
      await user.click(
        within(dialog).getByRole('button', { name: 'Add Ability' }),
      );

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(cardNames()).toEqual(['Fireball', 'Second Wind']);
      expect(
        within(screen.getByRole('article', { name: 'Second Wind' })).getByText(
          'Regain vigour.',
        ),
      ).toBeInTheDocument();
    });

    it('adds nothing when the editor is cancelled', async () => {
      const user = userEvent.setup();
      renderTab({ editing: true });

      await user.click(screen.getByRole('button', { name: 'Add Ability' }));
      const dialog = screen.getByRole('dialog', { name: 'Add Ability' });
      await user.type(within(dialog).getByLabelText('Name'), 'Discarded');
      await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(cardNames()).toEqual([]);
      expect(screen.getByText(EMPTY_TEXT)).toBeInTheDocument();
    });

    it('reopens the editor empty after a cancelled draft', async () => {
      const user = userEvent.setup();
      renderTab({ editing: true });

      await user.click(screen.getByRole('button', { name: 'Add Ability' }));
      await user.type(screen.getByLabelText('Name'), 'Discarded');
      await user.click(screen.getByRole('button', { name: 'Cancel' }));
      await user.click(screen.getByRole('button', { name: 'Add Ability' }));

      expect(screen.getByLabelText('Name')).toHaveValue('');
    });
  });

  describe('editing', () => {
    it('opens the editor prefilled with the chosen card', async () => {
      const user = userEvent.setup();
      renderTab({ character: { abilities: [FIREBALL, ALERT] }, editing: true });

      await user.click(screen.getByRole('button', { name: 'Edit Alert' }));

      const dialog = screen.getByRole('dialog', { name: 'Edit Ability' });
      expect(within(dialog).getByLabelText('Name')).toHaveValue('Alert');
      expect(within(dialog).getByLabelText('Description')).toHaveValue(
        'Always ready.',
      );
    });

    it('updates the card in place instead of adding one', async () => {
      const user = userEvent.setup();
      renderTab({ character: { abilities: [FIREBALL, ALERT] }, editing: true });

      await user.click(screen.getByRole('button', { name: 'Edit Fireball' }));
      const dialog = screen.getByRole('dialog', { name: 'Edit Ability' });
      await user.clear(within(dialog).getByLabelText('Name'));
      await user.type(within(dialog).getByLabelText('Name'), 'Firebolt');
      await user.click(within(dialog).getByRole('button', { name: 'Save' }));

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(cardNames()).toEqual(['Firebolt', 'Alert']);
      expect(
        screen.getByRole('button', { name: 'View source for Firebolt' }),
      ).toBeInTheDocument();
    });

    it('leaves the card unchanged when the edit is cancelled', async () => {
      const user = userEvent.setup();
      renderTab({ character: { abilities: [FIREBALL] }, editing: true });

      await user.click(screen.getByRole('button', { name: 'Edit Fireball' }));
      const dialog = screen.getByRole('dialog', { name: 'Edit Ability' });
      await user.clear(within(dialog).getByLabelText('Name'));
      await user.type(within(dialog).getByLabelText('Name'), 'Firebolt');
      await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));

      expect(cardNames()).toEqual(['Fireball']);
    });

    it('adds a new card after an earlier edit was cancelled', async () => {
      const user = userEvent.setup();
      renderTab({ character: { abilities: [FIREBALL] }, editing: true });

      await user.click(screen.getByRole('button', { name: 'Edit Fireball' }));
      await user.click(screen.getByRole('button', { name: 'Cancel' }));
      await user.click(screen.getByRole('button', { name: 'Add Ability' }));
      const dialog = screen.getByRole('dialog', { name: 'Add Ability' });
      await user.type(within(dialog).getByLabelText('Name'), 'Dash');
      await user.click(
        within(dialog).getByRole('button', { name: 'Add Ability' }),
      );

      expect(cardNames()).toEqual(['Fireball', 'Dash']);
    });
  });

  describe('deleting', () => {
    it('removes only the deleted card', async () => {
      const user = userEvent.setup();
      renderTab({ character: { abilities: [FIREBALL, ALERT] }, editing: true });

      await user.click(screen.getByRole('button', { name: 'Delete Fireball' }));

      expect(cardNames()).toEqual(['Alert']);
    });

    it('returns to the empty state after the last card is deleted', async () => {
      const user = userEvent.setup();
      renderTab({ character: { abilities: [ALERT] }, editing: true });

      await user.click(screen.getByRole('button', { name: 'Delete Alert' }));

      expect(cardNames()).toEqual([]);
      expect(screen.getByText(EMPTY_TEXT)).toBeInTheDocument();
    });
  });

  describe('importing', () => {
    it('turns a row picked in the import panel into a card', async () => {
      const user = userEvent.setup();
      renderTab({ character: { abilities: [ALERT] } });
      const panel = screen.getByRole('complementary', { name: 'Import' });

      await user.click(within(panel).getByRole('button', { name: 'Shield' }));

      expect(cardNames()).toEqual(['Alert', 'Shield']);
      const card = screen.getByRole('article', { name: 'Shield' });
      expect(within(card).getByText('Spell')).toBeInTheDocument();
      expect(
        within(card).getByText('An invisible barrier appears.'),
      ).toBeInTheDocument();
      expect(
        within(card).getByRole('button', { name: 'View source for Shield' }),
      ).toBeInTheDocument();
    });
  });
});
