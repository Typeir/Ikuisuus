/**
 * @fileoverview Abilities Context Tests
 * @description Ability list, vocation sources, selection and the CRUD mutators the provider writes through the active sheet.
 *
 * @module tests/unit/src/modules/character-builder/presentation/tabs/abilities/abilitiesContext.test
 */

import type { CharacterAbility, VocationEntry } from '@/lib/types/character';
import { useSheetData } from '@/modules/character-builder/application/context/activeSheetContext';
import {
  AbilitiesProvider,
  useAbilities,
} from '@/modules/character-builder/presentation/tabs/abilities/abilitiesContext';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  renderWithActiveSheet,
  type RenderWithActiveSheetOptions,
} from '@tests/setup/renderWithActiveSheet';
import { describe, expect, it, vi } from 'vitest';

const FIREBALL: CharacterAbility = {
  id: 'a1',
  name: 'Fireball',
  type: 'Spell',
  mechanics: 'Range 60 ft',
  description: 'Burns.',
};

const ALERT: CharacterAbility = {
  id: 'a2',
  name: 'Alert',
  type: 'Feat',
  mechanics: '',
  description: 'Always ready.',
};

const SHIELD: CharacterAbility = {
  id: 'a3',
  name: 'Shield',
  type: 'Spell',
  mechanics: '',
  description: 'Blocks.',
  source: 'shield',
  importedFrom: 'spells',
};

/**
 * Builds a vocation entry from a slug and a title.
 *
 * @function vocation
 * @param {string} slug - Vocation slug
 * @param {string} title - Vocation title
 * @returns {VocationEntry} Vocation fixture
 */
function vocation(slug: string, title: string): VocationEntry {
  return {
    slug,
    title,
    level: 1,
    specializationSlug: null,
    specializationTitle: '',
    vocationFeatures: [],
    specializationFeatures: [],
  };
}

/**
 * Prints the context value and exposes one button per mutator call under test.
 *
 * @component
 * @returns {JSX.Element} Probe markup
 */
const Probe: React.FC = () => {
  const { abilities, vocationSources, editing, selectedId, selected, mutators } =
    useAbilities();
  const sheetAbilities = useSheetData().abilities ?? [];
  return (
    <div>
      <output aria-label='abilities'>
        {abilities.map((a) => `${a.id}:${a.name}:${a.description}`).join('|')}
      </output>
      <output aria-label='sheet abilities'>
        {sheetAbilities.map((a) => a.id).join('|')}
      </output>
      <output aria-label='sources'>{vocationSources.join('|')}</output>
      <output aria-label='editing'>{String(editing)}</output>
      <output aria-label='selected id'>{String(selectedId)}</output>
      <output aria-label='selected name'>{selected?.name ?? 'none'}</output>
      <button type='button' onClick={() => mutators.addAbility(SHIELD)}>
        add shield
      </button>
      <button type='button' onClick={() => mutators.importAbility(SHIELD)}>
        import shield
      </button>
      <button
        type='button'
        onClick={() => mutators.updateAbility('a1', { name: 'Firebolt' })}>
        rename a1
      </button>
      <button
        type='button'
        onClick={() => mutators.updateAbility('missing', { name: 'Ghost' })}>
        rename missing
      </button>
      <button type='button' onClick={() => mutators.deleteAbility('a1')}>
        delete a1
      </button>
      <button type='button' onClick={() => mutators.deleteAbility('a2')}>
        delete a2
      </button>
      <button type='button' onClick={() => mutators.setSelected('a1')}>
        select a1
      </button>
      <button type='button' onClick={() => mutators.setSelected('missing')}>
        select missing
      </button>
      <button type='button' onClick={() => mutators.setSelected(null)}>
        clear selection
      </button>
    </div>
  );
};

/**
 * Renders the probe inside the abilities provider and the active-sheet stack.
 *
 * @function renderProbe
 * @param {RenderWithActiveSheetOptions} [options] - Seed character and editing flag
 * @returns {void}
 */
function renderProbe(options: RenderWithActiveSheetOptions = {}): void {
  renderWithActiveSheet(
    <AbilitiesProvider>
      <Probe />
    </AbilitiesProvider>,
    options,
  );
}

/**
 * Reads the text of one probe output.
 *
 * @function read
 * @param {string} name - Accessible name of the output
 * @returns {string} Output text
 */
function read(name: string): string {
  return screen.getByRole('status', { name }).textContent ?? '';
}

describe('useAbilities', () => {
  it('throws outside an AbilitiesProvider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(() => render(<Probe />)).toThrow(
      'useAbilities must be used within an AbilitiesProvider',
    );
  });
});

describe('AbilitiesProvider', () => {
  describe('read state', () => {
    it('exposes the abilities stored on the sheet', () => {
      renderProbe({ character: { abilities: [FIREBALL, ALERT] } });

      expect(read('abilities')).toBe(
        'a1:Fireball:Burns.|a2:Alert:Always ready.',
      );
    });

    it('exposes an empty list when the sheet has no abilities field', () => {
      renderProbe({
        character: { abilities: undefined as unknown as CharacterAbility[] },
      });

      expect(read('abilities')).toBe('');
      expect(read('selected name')).toBe('none');
    });

    it('lists each vocation title once, skipping entries without slug or title', () => {
      renderProbe({
        character: {
          vocations: [
            vocation('wizard', 'Wizard'),
            vocation('', 'Unpicked'),
            vocation('cleric', ''),
            vocation('wizard-2', 'Wizard'),
            vocation('bard', 'Bard'),
          ],
        },
      });

      expect(read('sources')).toBe('Wizard|Bard');
    });

    it('has no vocation sources for a character without vocations', () => {
      renderProbe({ character: { vocations: [] } });

      expect(read('sources')).toBe('');
    });

    it('reports not editing while the sheet is in read mode', () => {
      renderProbe();

      expect(read('editing')).toBe('false');
    });

    it('reports editing once the sheet enters edit mode', () => {
      renderProbe({ editing: true });

      expect(read('editing')).toBe('true');
    });
  });

  describe('mutators', () => {
    it('appends an added ability after the existing ones', async () => {
      const user = userEvent.setup();
      renderProbe({ character: { abilities: [FIREBALL] } });

      await user.click(screen.getByRole('button', { name: 'add shield' }));

      expect(read('abilities')).toBe('a1:Fireball:Burns.|a3:Shield:Blocks.');
      expect(read('sheet abilities')).toBe('a1|a3');
    });

    it('appends an imported ability after the existing ones', async () => {
      const user = userEvent.setup();
      renderProbe({ character: { abilities: [FIREBALL] }, editing: true });

      await user.click(screen.getByRole('button', { name: 'import shield' }));

      expect(read('abilities')).toBe('a1:Fireball:Burns.|a3:Shield:Blocks.');
      expect(read('sheet abilities')).toBe('a1|a3');
    });

    it('adds to a sheet that had no abilities field', async () => {
      const user = userEvent.setup();
      renderProbe({
        character: { abilities: undefined as unknown as CharacterAbility[] },
      });

      await user.click(screen.getByRole('button', { name: 'add shield' }));

      expect(read('abilities')).toBe('a3:Shield:Blocks.');
    });

    it('merges a patch into the matching ability only', async () => {
      const user = userEvent.setup();
      renderProbe({ character: { abilities: [FIREBALL, ALERT] } });

      await user.click(screen.getByRole('button', { name: 'rename a1' }));

      expect(read('abilities')).toBe(
        'a1:Firebolt:Burns.|a2:Alert:Always ready.',
      );
    });

    it('changes nothing when the patched id is unknown', async () => {
      const user = userEvent.setup();
      renderProbe({ character: { abilities: [FIREBALL, ALERT] } });

      await user.click(screen.getByRole('button', { name: 'rename missing' }));

      expect(read('abilities')).toBe(
        'a1:Fireball:Burns.|a2:Alert:Always ready.',
      );
    });

    it('removes the deleted ability and keeps the rest', async () => {
      const user = userEvent.setup();
      renderProbe({ character: { abilities: [FIREBALL, ALERT] } });

      await user.click(screen.getByRole('button', { name: 'delete a1' }));

      expect(read('abilities')).toBe('a2:Alert:Always ready.');
      expect(read('sheet abilities')).toBe('a2');
    });

    it('applies consecutive mutations on top of each other', async () => {
      const user = userEvent.setup();
      renderProbe({ character: { abilities: [FIREBALL, ALERT] } });

      await user.click(screen.getByRole('button', { name: 'add shield' }));
      await user.click(screen.getByRole('button', { name: 'rename a1' }));
      await user.click(screen.getByRole('button', { name: 'delete a2' }));

      expect(read('abilities')).toBe('a1:Firebolt:Burns.|a3:Shield:Blocks.');
    });
  });

  describe('selection', () => {
    it('starts with nothing selected', () => {
      renderProbe({ character: { abilities: [FIREBALL] } });

      expect(read('selected id')).toBe('null');
      expect(read('selected name')).toBe('none');
    });

    it('resolves the selected id to its ability', async () => {
      const user = userEvent.setup();
      renderProbe({ character: { abilities: [FIREBALL, ALERT] } });

      await user.click(screen.getByRole('button', { name: 'select a1' }));

      expect(read('selected id')).toBe('a1');
      expect(read('selected name')).toBe('Fireball');
    });

    it('tracks edits made to the selected ability', async () => {
      const user = userEvent.setup();
      renderProbe({ character: { abilities: [FIREBALL] } });

      await user.click(screen.getByRole('button', { name: 'select a1' }));
      await user.click(screen.getByRole('button', { name: 'rename a1' }));

      expect(read('selected name')).toBe('Firebolt');
    });

    it('keeps an unknown id but resolves no ability for it', async () => {
      const user = userEvent.setup();
      renderProbe({ character: { abilities: [FIREBALL] } });

      await user.click(screen.getByRole('button', { name: 'select missing' }));

      expect(read('selected id')).toBe('missing');
      expect(read('selected name')).toBe('none');
    });

    it('clears the selection on request', async () => {
      const user = userEvent.setup();
      renderProbe({ character: { abilities: [FIREBALL] } });

      await user.click(screen.getByRole('button', { name: 'select a1' }));
      await user.click(screen.getByRole('button', { name: 'clear selection' }));

      expect(read('selected id')).toBe('null');
      expect(read('selected name')).toBe('none');
    });

    it('clears the selection when the selected ability is deleted', async () => {
      const user = userEvent.setup();
      renderProbe({ character: { abilities: [FIREBALL, ALERT] } });

      await user.click(screen.getByRole('button', { name: 'select a1' }));
      await user.click(screen.getByRole('button', { name: 'delete a1' }));

      expect(read('selected id')).toBe('null');
      expect(read('selected name')).toBe('none');
    });

    it('keeps the selection when another ability is deleted', async () => {
      const user = userEvent.setup();
      renderProbe({ character: { abilities: [FIREBALL, ALERT] } });

      await user.click(screen.getByRole('button', { name: 'select a1' }));
      await user.click(screen.getByRole('button', { name: 'delete a2' }));

      expect(read('selected id')).toBe('a1');
      expect(read('selected name')).toBe('Fireball');
    });
  });
});
