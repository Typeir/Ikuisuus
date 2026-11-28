/**
 * @fileoverview AbilityImportPanel Tests
 * @description Source tabs, spell scope and level filters, load states, row import and source preview of the import panel.
 *
 * @module tests/unit/src/modules/character-builder/presentation/tabs/abilities/AbilityImportPanel.test
 */

import type { FeatMetadata } from '@/lib/db/content/schemas/featMetadata';
import type { HeirloomMetadata } from '@/lib/db/content/schemas/heirloomMetadata';
import type { SpellMetadata } from '@/lib/db/content/schemas/spellMetadata';
import type { TrinketMetadata } from '@/lib/db/content/schemas/trinketMetadata';
import { useFeats } from '@/lib/hooks/data/useFeats';
import { useHeirloomsForImport } from '@/lib/hooks/data/useHeirloomsForImport';
import { useSpellsForImport } from '@/lib/hooks/data/useSpellsForImport';
import { useTrinketsForImport } from '@/lib/hooks/data/useTrinketsForImport';
import type { VocationEntry } from '@/lib/types/character';
import {
  PagePreviewProvider,
  usePagePreview,
} from '@/modules/character-builder/presentation/PagePreview/pagePreviewProvider';
import {
  AbilitiesProvider,
  useAbilities,
} from '@/modules/character-builder/presentation/tabs/abilities/abilitiesContext';
import { AbilityImportPanel } from '@/modules/character-builder/presentation/tabs/abilities/AbilityImportPanel';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithActiveSheet } from '@tests/setup/renderWithActiveSheet';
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

const EMPTY_TEXT = 'No features available.';

const ALL_SPELLS: SpellMetadata[] = [
  {
    slug: 'fireball',
    title: 'Fireball',
    file: 'fireball.mdx',
    link: '/spells/fireball',
    level: 3,
    range: '150 feet',
    duration: 'Instantaneous',
    castingTime: ['action'],
    components: { verbal: true, somatic: true },
    description: 'A bright streak flashes.',
  },
  {
    slug: 'light',
    title: 'Light',
    file: 'light.mdx',
    link: '/spells/light',
    level: 0,
    components: { verbal: true },
  },
  {
    slug: 'shield',
    title: 'Shield',
    file: 'shield.mdx',
    link: '/spells/shield',
    level: 1,
    components: { somatic: true },
  },
  {
    slug: 'bless',
    title: 'Bless',
    file: 'bless.mdx',
    link: '/spells/bless',
    level: 1,
    components: { verbal: true },
  },
];

const WIZARD_SPELLS: SpellMetadata[] = ALL_SPELLS.filter(
  (spell) => spell.slug !== 'bless',
);

const HEIRLOOMS: HeirloomMetadata[] = [
  {
    slug: 'old-blade',
    title: 'Old Blade',
    file: 'old-blade.mdx',
    link: '/items/heirlooms/old-blade',
  },
];

const TRINKETS: TrinketMetadata[] = [
  {
    slug: 'caltrops',
    title: 'Caltrops',
    file: 'caltrops.mdx',
    link: '/items/trinkets/caltrops',
    itemType: 'gear',
  },
];

const FEATS: FeatMetadata[] = [
  {
    slug: 'alert',
    title: 'Alert',
    file: 'alert.mdx',
    link: '/feats/alert',
    hasPrerequisite: false,
    tags: [],
    description: 'Always ready.',
  },
];

/**
 * Builds the settled SWR fields shared by every import hook result.
 *
 * @function settled
 * @param {boolean} [isLoading] - Whether the request is in flight
 * @param {Error} [error] - Load failure
 * @returns {{ isLoading: boolean; error: Error | undefined; mutate: ReturnType<typeof vi.fn>; revalidate: () => void }} Shared result fields
 */
function settled(isLoading = false, error?: Error) {
  return {
    isLoading,
    error,
    mutate: vi.fn(),
    revalidate: () => undefined,
  };
}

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
 * Lists the sheet abilities and the open previews as text.
 *
 * @component
 * @returns {JSX.Element} Probe markup
 */
const Probe: React.FC = () => {
  const { abilities } = useAbilities();
  const { previews } = usePagePreview();
  return (
    <>
      <ul aria-label='imported abilities'>
        {abilities.map((a) => (
          <li key={a.id}>
            {`${a.name}|${a.type}|${a.source}|${a.importedFrom}`}
          </li>
        ))}
      </ul>
      <ul aria-label='open previews'>
        {previews.map((p) => (
          <li key={`${p.kind}::${p.slug}`}>
            {`${p.kind}::${p.slug}::${p.title}`}
          </li>
        ))}
      </ul>
    </>
  );
};

/**
 * Renders the panel with real abilities, sheet and preview providers.
 *
 * @function renderPanel
 * @param {VocationEntry[]} [vocations] - Vocations seeded on the character
 * @returns {void}
 */
function renderPanel(vocations: VocationEntry[] = []): void {
  renderWithActiveSheet(
    <PagePreviewProvider>
      <AbilitiesProvider>
        <AbilityImportPanel />
        <Probe />
      </AbilitiesProvider>
    </PagePreviewProvider>,
    { character: { vocations } },
  );
}

/**
 * Reads the items of one probe list.
 *
 * @function listed
 * @param {'imported abilities' | 'open previews'} name - Accessible name of the list
 * @returns {string[]} Item texts
 */
function listed(name: 'imported abilities' | 'open previews'): string[] {
  return within(screen.getByRole('list', { name }))
    .queryAllByRole('listitem')
    .map((li) => li.textContent ?? '');
}

/**
 * Finds the import button carrying a row title, if the row is shown.
 *
 * @function rowButton
 * @param {string} title - Row title
 * @returns {HTMLElement | null} The button, or null when the row is absent
 */
function rowButton(title: string): HTMLElement | null {
  return screen.queryByRole('button', { name: title });
}

beforeEach(() => {
  vi.mocked(useSpellsForImport).mockImplementation(({ listSources }) => ({
    spells: listSources?.length ? WIZARD_SPELLS : ALL_SPELLS,
    ...settled(),
  }));
  vi.mocked(useHeirloomsForImport).mockImplementation(() => ({
    heirlooms: HEIRLOOMS,
    ...settled(),
  }));
  vi.mocked(useTrinketsForImport).mockImplementation(() => ({
    trinkets: TRINKETS,
    ...settled(),
  }));
  vi.mocked(useFeats).mockImplementation(() => ({
    feats: FEATS,
    ...settled(),
  }));
});

describe('AbilityImportPanel', () => {
  it.todo(
    'settles with the real useScopedSearch instead of re-rendering without end',
  );

  describe('source tabs', () => {
    it('opens on the spells tab with a link to the spells library page', () => {
      renderPanel();

      const panel = screen.getByRole('complementary', { name: 'Import' });
      expect(
        within(panel).getByRole('heading', { name: 'Import' }),
      ).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: 'Spells' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      for (const name of ['Heirlooms', 'Trinkets', 'Feats']) {
        expect(screen.getByRole('tab', { name })).toHaveAttribute(
          'aria-selected',
          'false',
        );
      }
      expect(
        screen.getByRole('link', { name: 'Open spells source page' }),
      ).toHaveAttribute('href', '/en/library/spells');
    });

    it('lists the rows of the active source only', async () => {
      const user = userEvent.setup();
      renderPanel();

      expect(rowButton('Fireball')).toBeInTheDocument();
      expect(rowButton('Alert')).not.toBeInTheDocument();

      await user.click(screen.getByRole('tab', { name: 'Feats' }));

      expect(screen.getByRole('tab', { name: 'Feats' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      expect(screen.getByRole('tab', { name: 'Spells' })).toHaveAttribute(
        'aria-selected',
        'false',
      );
      expect(rowButton('Alert')).toBeInTheDocument();
      expect(rowButton('Fireball')).not.toBeInTheDocument();
    });

    it.each([
      ['Heirlooms', 'heirlooms', '/en/library/items/heirlooms'],
      ['Trinkets', 'trinkets', '/en/library/items/trinkets'],
      ['Feats', 'feats', '/en/library/character-creation/feats'],
    ])(
      'points the source link at the %s page',
      async (tabLabel, tab, href) => {
        const user = userEvent.setup();
        renderPanel();

        await user.click(screen.getByRole('tab', { name: tabLabel }));

        expect(
          screen.getByRole('link', { name: `Open ${tab} source page` }),
        ).toHaveAttribute('href', href);
      },
    );

    it('requests data for the active source only', async () => {
      const user = userEvent.setup();
      renderPanel();

      expect(useSpellsForImport).toHaveBeenLastCalledWith(
        expect.objectContaining({ locale: 'en', enabled: true }),
      );
      expect(useHeirloomsForImport).toHaveBeenLastCalledWith({
        locale: 'en',
        enabled: false,
      });
      expect(useTrinketsForImport).toHaveBeenLastCalledWith({
        locale: 'en',
        enabled: false,
      });
      expect(useFeats).toHaveBeenLastCalledWith({
        locale: 'en',
        enabled: false,
      });

      await user.click(screen.getByRole('tab', { name: 'Trinkets' }));

      expect(useSpellsForImport).toHaveBeenLastCalledWith(
        expect.objectContaining({ enabled: false }),
      );
      expect(useTrinketsForImport).toHaveBeenLastCalledWith({
        locale: 'en',
        enabled: true,
      });
      expect(rowButton('Caltrops')).toBeInTheDocument();
    });
  });

  describe('import', () => {
    it('adds the clicked spell to the character as a Spell ability', async () => {
      const user = userEvent.setup();
      renderPanel();

      await user.click(screen.getByRole('button', { name: 'Fireball' }));

      expect(listed('imported abilities')).toEqual([
        'Fireball|Spell|fireball|spells',
      ]);
    });

    it('appends every further import, repeats included', async () => {
      const user = userEvent.setup();
      renderPanel();

      await user.click(screen.getByRole('button', { name: 'Fireball' }));
      await user.click(screen.getByRole('button', { name: 'Light' }));
      await user.click(screen.getByRole('button', { name: 'Fireball' }));

      expect(listed('imported abilities')).toEqual([
        'Fireball|Spell|fireball|spells',
        'Light|Spell|light|spells',
        'Fireball|Spell|fireball|spells',
      ]);
    });

    it.each([
      ['Heirlooms', 'Old Blade', 'Old Blade|Heirloom|old-blade|heirlooms'],
      ['Trinkets', 'Caltrops', 'Caltrops|Trinket|caltrops|trinkets'],
      ['Feats', 'Alert', 'Alert|Feat|alert|feats'],
    ])(
      'maps a row from the %s tab to its own ability type',
      async (tabLabel, title, expected) => {
        const user = userEvent.setup();
        renderPanel();

        await user.click(screen.getByRole('tab', { name: tabLabel }));
        await user.click(screen.getByRole('button', { name: title }));

        expect(listed('imported abilities')).toEqual([expected]);
      },
    );

    it('opens a source preview from the row action without importing', async () => {
      const user = userEvent.setup();
      renderPanel();
      const row = screen.getByRole('button', { name: 'Shield' }).closest('tr');

      await user.click(
        within(row as HTMLElement).getByRole('button', {
          name: 'Consult source',
        }),
      );

      expect(listed('open previews')).toEqual(['spells::shield::Shield']);
      expect(listed('imported abilities')).toEqual([]);
    });

    it('opens the preview under the kind of the active tab', async () => {
      const user = userEvent.setup();
      renderPanel();

      await user.click(screen.getByRole('tab', { name: 'Feats' }));
      await user.click(screen.getByRole('button', { name: 'Consult source' }));

      expect(listed('open previews')).toEqual(['feats::alert::Alert']);
    });
  });

  describe('spell levels', () => {
    it('offers one sub-tab per level present, lowest first, after All', () => {
      renderPanel();

      const levels = within(
        screen.getByRole('tablist', { name: 'Spell level' }),
      ).getAllByRole('tab');
      expect(levels.map((tab) => tab.textContent)).toEqual([
        'All',
        'Cantrip',
        '1st',
        '3rd',
      ]);
      expect(levels[0]).toHaveAttribute('aria-selected', 'true');
    });

    it('narrows the rows to the picked level and restores them with All', async () => {
      const user = userEvent.setup();
      renderPanel();

      await user.click(screen.getByRole('tab', { name: '1st' }));

      expect(screen.getByRole('tab', { name: '1st' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      expect(rowButton('Shield')).toBeInTheDocument();
      expect(rowButton('Bless')).toBeInTheDocument();
      expect(rowButton('Fireball')).not.toBeInTheDocument();
      expect(rowButton('Light')).not.toBeInTheDocument();

      await user.click(screen.getByRole('tab', { name: 'All' }));

      expect(rowButton('Fireball')).toBeInTheDocument();
      expect(rowButton('Light')).toBeInTheDocument();
    });

    it('filters to cantrips, whose level is zero', async () => {
      const user = userEvent.setup();
      renderPanel();

      await user.click(screen.getByRole('tab', { name: 'Cantrip' }));

      expect(rowButton('Light')).toBeInTheDocument();
      expect(rowButton('Shield')).not.toBeInTheDocument();
    });

    it('hides the level strip on the other source tabs', async () => {
      const user = userEvent.setup();
      renderPanel();

      await user.click(screen.getByRole('tab', { name: 'Heirlooms' }));

      expect(
        screen.queryByRole('tablist', { name: 'Spell level' }),
      ).not.toBeInTheDocument();
      expect(rowButton('Old Blade')).toBeInTheDocument();
    });

    it('hides the level strip when no spell has a level', () => {
      vi.mocked(useSpellsForImport).mockImplementation(() => ({
        spells: [],
        ...settled(),
      }));
      renderPanel();

      expect(
        screen.queryByRole('tablist', { name: 'Spell level' }),
      ).not.toBeInTheDocument();
    });
  });

  describe('spell scope', () => {
    it('offers no show-all toggle to a character without vocations', () => {
      renderPanel();

      expect(
        screen.queryByRole('checkbox', { name: 'Show all spells' }),
      ).not.toBeInTheDocument();
      expect(useSpellsForImport).toHaveBeenLastCalledWith({
        locale: 'en',
        enabled: true,
        listSources: [],
      });
      expect(rowButton('Bless')).toBeInTheDocument();
    });

    it('scopes the spells to the vocation lists by default', () => {
      renderPanel([vocation('wizard', 'Wizard')]);

      expect(
        screen.getByRole('checkbox', { name: 'Show all spells' }),
      ).toHaveAttribute('aria-checked', 'false');
      expect(useSpellsForImport).toHaveBeenLastCalledWith({
        locale: 'en',
        enabled: true,
        listSources: ['Wizard'],
      });
      expect(rowButton('Fireball')).toBeInTheDocument();
      expect(rowButton('Bless')).not.toBeInTheDocument();
    });

    it('lifts and restores the vocation scope with the toggle', async () => {
      const user = userEvent.setup();
      renderPanel([vocation('wizard', 'Wizard')]);
      const toggle = screen.getByRole('checkbox', { name: 'Show all spells' });

      await user.click(toggle);

      expect(toggle).toHaveAttribute('aria-checked', 'true');
      expect(useSpellsForImport).toHaveBeenLastCalledWith({
        locale: 'en',
        enabled: true,
        listSources: undefined,
      });
      expect(rowButton('Bless')).toBeInTheDocument();

      await user.click(toggle);

      expect(toggle).toHaveAttribute('aria-checked', 'false');
      expect(rowButton('Bless')).not.toBeInTheDocument();
    });

    it('hides the toggle on the other source tabs', async () => {
      const user = userEvent.setup();
      renderPanel([vocation('wizard', 'Wizard')]);

      await user.click(screen.getByRole('tab', { name: 'Feats' }));

      expect(
        screen.queryByRole('checkbox', { name: 'Show all spells' }),
      ).not.toBeInTheDocument();
    });
  });

  describe('load states', () => {
    it('shows neither rows nor the empty notice while loading', () => {
      vi.mocked(useSpellsForImport).mockImplementation(() => ({
        spells: [],
        ...settled(true),
      }));
      renderPanel();

      expect(screen.queryByRole('table')).not.toBeInTheDocument();
      expect(screen.queryByText(EMPTY_TEXT)).not.toBeInTheDocument();
    });

    it('shows the failure message instead of the rows', () => {
      vi.mocked(useSpellsForImport).mockImplementation(() => ({
        spells: ALL_SPELLS,
        ...settled(false, new Error('Spells are unreachable')),
      }));
      renderPanel();

      expect(screen.getByText('Spells are unreachable')).toBeInTheDocument();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
      expect(screen.queryByText(EMPTY_TEXT)).not.toBeInTheDocument();
    });

    it('shows the empty notice for a source without rows', async () => {
      const user = userEvent.setup();
      vi.mocked(useFeats).mockImplementation(() => ({
        feats: [],
        ...settled(),
      }));
      renderPanel();

      expect(screen.queryByText(EMPTY_TEXT)).not.toBeInTheDocument();

      await user.click(screen.getByRole('tab', { name: 'Feats' }));

      expect(screen.getByText(EMPTY_TEXT)).toBeInTheDocument();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
    });

    it('keeps a failure on one source from hiding another', async () => {
      const user = userEvent.setup();
      vi.mocked(useHeirloomsForImport).mockImplementation(() => ({
        heirlooms: [],
        ...settled(false, new Error('Heirlooms are unreachable')),
      }));
      renderPanel();

      expect(
        screen.queryByText('Heirlooms are unreachable'),
      ).not.toBeInTheDocument();
      expect(rowButton('Fireball')).toBeInTheDocument();

      await user.click(screen.getByRole('tab', { name: 'Heirlooms' }));

      expect(screen.getByText('Heirlooms are unreachable')).toBeInTheDocument();
    });
  });
});
