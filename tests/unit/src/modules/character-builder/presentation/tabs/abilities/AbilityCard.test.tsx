/**
 * @fileoverview AbilityCard Tests
 * @description Heading, compiled body, edit controls and the source-preview toggle of one ability card.
 *
 * @module tests/unit/src/modules/character-builder/presentation/tabs/abilities/AbilityCard.test
 */

import type { AbilityType, CharacterAbility } from '@/lib/types/character';
import {
  PagePreviewProvider,
  usePagePreview,
} from '@/modules/character-builder/presentation/PagePreview/pagePreviewProvider';
import { AbilityCard } from '@/modules/character-builder/presentation/tabs/abilities/AbilityCard';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next-intl', async (importOriginal) => {
  const { createRealMessageIntlMock } = await import('@tests/setup/intlMock');
  return createRealMessageIntlMock(
    await importOriginal<typeof import('next-intl')>(),
  );
});

/**
 * Builds an ability with overridable fields.
 *
 * @function makeAbility
 * @param {Partial<CharacterAbility>} [overrides] - Fields replacing the defaults
 * @returns {CharacterAbility} Ability fixture
 */
function makeAbility(
  overrides: Partial<CharacterAbility> = {},
): CharacterAbility {
  return {
    id: 'a1',
    name: 'Fireball',
    type: 'Spell',
    mechanics: '**Range**: 60 ft',
    description: 'A bright streak flashes.',
    ...overrides,
  };
}

/**
 * Lists the open previews as `kind::slug::title` items.
 *
 * @component
 * @returns {JSX.Element} List of open previews
 */
const PreviewProbe: React.FC = () => {
  const { previews } = usePagePreview();
  return (
    <ul aria-label='open previews'>
      {previews.map((p) => (
        <li key={`${p.kind}::${p.slug}`}>{`${p.kind}::${p.slug}::${p.title}`}</li>
      ))}
    </ul>
  );
};

/**
 * Reads the text of every open preview from the probe.
 *
 * @function openPreviews
 * @returns {string[]} Probe entries
 */
function openPreviews(): string[] {
  return within(screen.getByRole('list', { name: 'open previews' }))
    .queryAllByRole('listitem')
    .map((li) => li.textContent ?? '');
}

describe('AbilityCard', () => {
  describe('heading', () => {
    it('names the article after the ability and shows its type label', () => {
      render(<AbilityCard ability={makeAbility()} />);

      const card = screen.getByRole('article', { name: 'Fireball' });
      expect(within(card).getByText('Fireball')).toBeInTheDocument();
      expect(within(card).getByText('Spell')).toBeInTheDocument();
    });

    it.each<[AbilityType, string]>([
      ['Feature', 'Feature'],
      ['Feat', 'Feat'],
      ['Heirloom', 'Heirloom'],
      ['Trinket', 'Trinket'],
      ['Other', 'Other'],
    ])('labels a %s ability as %s', (type, label) => {
      render(<AbilityCard ability={makeAbility({ type, name: 'Thing' })} />);

      expect(screen.getByText(label)).toBeInTheDocument();
    });

    it('falls back to the Other label for an unknown type', () => {
      render(
        <AbilityCard
          ability={makeAbility({ type: 'Mystery' as AbilityType })}
        />,
      );

      expect(screen.getByText('Other')).toBeInTheDocument();
    });
  });

  describe('body', () => {
    it('compiles mechanics and description as MDX, mechanics first', () => {
      render(<AbilityCard ability={makeAbility()} />);

      const card = screen.getByRole('article', { name: 'Fireball' });
      const strong = within(card).getByText('Range');
      const prose = within(card).getByText('A bright streak flashes.');
      expect(strong.tagName).toBe('STRONG');
      expect(
        strong.compareDocumentPosition(prose) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it('renders only the description when mechanics are empty', () => {
      render(<AbilityCard ability={makeAbility({ mechanics: '' })} />);

      expect(screen.getByText('A bright streak flashes.')).toBeInTheDocument();
      expect(screen.queryByText('Range')).not.toBeInTheDocument();
      expect(screen.queryByText('—')).not.toBeInTheDocument();
    });

    it('shows an em dash when mechanics and description are blank', () => {
      render(
        <AbilityCard
          ability={makeAbility({ mechanics: '', description: '   ' })}
        />,
      );

      expect(screen.getByText('—')).toBeInTheDocument();
    });

    it('falls back to the raw source when the MDX does not compile', () => {
      const broken = 'Before <Unclosed after';
      render(
        <AbilityCard
          ability={makeAbility({ mechanics: '', description: broken })}
        />,
      );

      expect(screen.getByText(broken)).toBeInTheDocument();
    });
  });

  describe('edit controls', () => {
    it('hides edit and delete while not editing', () => {
      render(
        <AbilityCard
          ability={makeAbility()}
          onEdit={vi.fn()}
          onDelete={vi.fn()}
        />,
      );

      expect(
        screen.queryByRole('button', { name: 'Edit Fireball' }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Delete Fireball' }),
      ).not.toBeInTheDocument();
    });

    it('shows only the controls that have a handler', () => {
      render(<AbilityCard ability={makeAbility()} editing onEdit={vi.fn()} />);

      expect(
        screen.getByRole('button', { name: 'Edit Fireball' }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Delete Fireball' }),
      ).not.toBeInTheDocument();
    });

    it('calls the handlers without bubbling the click to a parent', async () => {
      const user = userEvent.setup();
      const onEdit = vi.fn();
      const onDelete = vi.fn();
      const onParentClick = vi.fn();
      render(
        <div onClick={onParentClick}>
          <AbilityCard
            ability={makeAbility()}
            editing
            onEdit={onEdit}
            onDelete={onDelete}
          />
        </div>,
      );

      await user.click(screen.getByRole('button', { name: 'Edit Fireball' }));
      expect(onEdit).toHaveBeenCalledTimes(1);
      expect(onDelete).not.toHaveBeenCalled();

      await user.click(screen.getByRole('button', { name: 'Delete Fireball' }));
      expect(onDelete).toHaveBeenCalledTimes(1);
      expect(onParentClick).not.toHaveBeenCalled();
    });
  });

  describe('source preview', () => {
    it('offers no source button for a hand-written ability', () => {
      render(<AbilityCard ability={makeAbility()} />);

      expect(
        screen.queryByRole('button', { name: 'View source for Fireball' }),
      ).not.toBeInTheDocument();
    });

    it('offers no source button when the import kind has no slug', () => {
      render(<AbilityCard ability={makeAbility({ importedFrom: 'spells' })} />);

      expect(
        screen.queryByRole('button', { name: 'View source for Fireball' }),
      ).not.toBeInTheDocument();
    });

    it('opens the source preview, then closes it on a second click', async () => {
      const user = userEvent.setup();
      const onParentClick = vi.fn();
      render(
        <PagePreviewProvider>
          <div onClick={onParentClick}>
            <AbilityCard
              ability={makeAbility({
                importedFrom: 'spells',
                source: 'fireball',
              })}
            />
          </div>
          <PreviewProbe />
        </PagePreviewProvider>,
      );
      const button = screen.getByRole('button', {
        name: 'View source for Fireball',
      });

      await user.click(button);
      expect(openPreviews()).toEqual(['spells::fireball::Fireball']);

      await user.click(button);
      expect(openPreviews()).toEqual([]);
      expect(onParentClick).not.toHaveBeenCalled();
    });

    it.each<['heirlooms' | 'trinkets' | 'feats']>([
      ['heirlooms'],
      ['trinkets'],
      ['feats'],
    ])('opens a %s preview under its own kind', async (kind) => {
      const user = userEvent.setup();
      render(
        <PagePreviewProvider>
          <AbilityCard
            ability={makeAbility({
              name: 'Relic',
              importedFrom: kind,
              source: 'relic',
            })}
          />
          <PreviewProbe />
        </PagePreviewProvider>,
      );

      await user.click(
        screen.getByRole('button', { name: 'View source for Relic' }),
      );

      expect(openPreviews()).toEqual([`${kind}::relic::Relic`]);
    });

    it('leaves other open previews alone when closing its own', async () => {
      const user = userEvent.setup();
      render(
        <PagePreviewProvider>
          <AbilityCard
            ability={makeAbility({ importedFrom: 'spells', source: 'fireball' })}
          />
          <AbilityCard
            ability={makeAbility({
              id: 'a2',
              name: 'Shield',
              importedFrom: 'spells',
              source: 'shield',
            })}
          />
          <PreviewProbe />
        </PagePreviewProvider>,
      );

      await user.click(
        screen.getByRole('button', { name: 'View source for Fireball' }),
      );
      await user.click(
        screen.getByRole('button', { name: 'View source for Shield' }),
      );
      await user.click(
        screen.getByRole('button', { name: 'View source for Fireball' }),
      );

      expect(openPreviews()).toEqual(['spells::shield::Shield']);
    });
  });
});
