/**
 * @fileoverview SidebarItem Tests
 * @description Covers leaf links, folder toggling, index folders, stub folders
 * fetched on open, the windowing threshold and state restored from the store.
 *
 * @module tests/unit/src/modules/navigation-sidebar/presentation/components/SidebarItem.test
 */

import { PersistentUiProvider } from '@/lib/context/PersistentUiContext';
import {
  LEGACY_THEME_KEY,
  PERSISTENT_UI_STORAGE_KEY,
} from '@/lib/types/persistentUiState';
import { removePersistentData } from '@/lib/utils/storePersistentData';
import { useSidebarExpansionDispatch } from '@/modules/navigation-sidebar/application/hooks/useSidebarExpansion';
import type {
  Item,
  LayoutItem,
} from '@/modules/navigation-sidebar/domain/types';
import SidebarActivePathStore from '@/modules/navigation-sidebar/infrastructure/store/sidebarActivePath';
import styles from '@/modules/navigation-sidebar/presentation/components/sidebar.module.scss';
import { SidebarItem } from '@/modules/navigation-sidebar/presentation/components/SidebarItem';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { JSX } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  useParams: () => ({ locale: 'en' }),
}));

const CLOSE_WAIT = { timeout: 3000 };
const WINDOWED_ROWS = 37;

const leaf: LayoutItem = {
  name: 'Fireball',
  path: 'spells/fireball',
  expandedHeight: 52,
};

const folder: LayoutItem = {
  name: 'Monsters',
  path: 'monsters',
  expandedHeight: 156,
  children: [
    { name: 'Albedo', path: 'monsters/albedo' },
    { name: 'Basilisk', path: 'monsters/basilisk' },
  ],
};

const indexedFolder: LayoutItem = {
  name: 'Paladin',
  path: 'vocations/paladin',
  expandedHeight: 156,
  children: [
    { name: 'Overview', path: 'vocations/paladin/main' },
    { name: 'Oaths', path: 'vocations/paladin/oaths' },
  ],
};

const stub: LayoutItem = {
  name: 'Spells',
  path: 'spells',
  expandedHeight: 52 + 393 * 52,
  children: [],
  isStub: true,
  childCount: 393,
};

let defaultPreventedByClick: boolean[] = [];
let fetchedNodes: Item[] = [];

/**
 * Builds a flat run of leaf children under one folder.
 *
 * @param {string} parent - Folder path
 * @param {number} count - Number of leaves
 * @returns {Item[]} Leaves named `Entry 00` onward
 */
function makeChildren(parent: string, count: number): Item[] {
  return Array.from({ length: count }, (_, index) => {
    const id = String(index).padStart(2, '0');
    return { name: `Entry ${id}`, path: `${parent}/entry-${id}` };
  });
}

/**
 * Builds the response the walk endpoint returns for a list of nodes.
 *
 * @param {Item[]} nodes - Children to return
 * @returns {Response} A successful JSON response
 */
function walkResponse(nodes: Item[]): Response {
  return { ok: true, json: async () => nodes } as Response;
}

/**
 * Clears what the persistent UI provider writes to storage and the root element.
 *
 * @returns {void}
 */
function resetPersistedUi(): void {
  removePersistentData(PERSISTENT_UI_STORAGE_KEY);
  removePersistentData(LEGACY_THEME_KEY);
  const root = document.documentElement;
  for (const name of root.getAttributeNames()) {
    if (name === 'style' || name.startsWith('data-')) {
      root.removeAttribute(name);
    }
  }
  window.history.replaceState(null, '', '/');
}

/**
 * Records whether the component cancelled a click, then stops jsdom navigating.
 *
 * @param {MouseEvent} event - Click reaching the document
 * @returns {void}
 */
function recordAndBlockNavigation(event: MouseEvent): void {
  defaultPreventedByClick.push(event.defaultPrevented);
  event.preventDefault();
}

/**
 * Button that writes one path into the expansion store from outside the item.
 *
 * @param {object} props - Component props.
 * @param {string} props.path - Path to expand or collapse.
 * @param {boolean} props.expanded - Target expansion state.
 * @returns {JSX.Element} A button.
 */
const ExternalToggle = ({
  path,
  expanded,
}: {
  path: string;
  expanded: boolean;
}): JSX.Element => {
  const { setExpanded } = useSidebarExpansionDispatch();

  return (
    <button onClick={() => setExpanded(path, expanded)}>
      {expanded ? 'expand' : 'collapse'} {path}
    </button>
  );
};

/**
 * Renders one item inside a list under the persistent UI provider.
 *
 * @param {LayoutItem} item - Item under test
 * @param {object} [options] - Optional callback, store and sibling nodes
 * @returns {ReturnType<typeof render>} Testing-library render result
 */
function renderItem(
  item: LayoutItem,
  options: {
    onNavigate?: () => void;
    pathStore?: SidebarActivePathStore;
    extra?: JSX.Element;
  } = {},
): ReturnType<typeof render> {
  return render(
    <PersistentUiProvider initialExpandedPaths={[]}>
      <ul>
        <SidebarItem
          item={item}
          onNavigate={options.onNavigate}
          collapseSiblings={false}
          pathStore={options.pathStore ?? new SidebarActivePathStore()}
        />
      </ul>
      {options.extra}
    </PersistentUiProvider>,
  );
}

/**
 * Finds the list item that owns a folder label.
 *
 * @param {string} name - Folder display name
 * @returns {HTMLElement} The folder's list item
 */
function getFolderRow(name: string): HTMLElement {
  return screen.getByText(name).closest('li') as HTMLElement;
}

/**
 * Finds the collapsible region of a folder.
 *
 * @param {string} name - Folder display name
 * @returns {HTMLElement} The content wrapper holding the children
 */
function getFolderContent(name: string): HTMLElement {
  return getFolderRow(name).lastElementChild as HTMLElement;
}

describe('SidebarItem', () => {
  beforeEach(() => {
    resetPersistedUi();
    defaultPreventedByClick = [];
    fetchedNodes = [];
    document.documentElement.style.fontSize = '16px';
    document.addEventListener('click', recordAndBlockNavigation);
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      walkResponse(fetchedNodes),
    );
  });

  afterEach(() => {
    document.removeEventListener('click', recordAndBlockNavigation);
    resetPersistedUi();
  });

  describe('leaf', () => {
    it('renders a locale-prefixed library link titled with the item name', () => {
      renderItem(leaf);

      const link = screen.getByRole('link', { name: 'Fireball' });

      expect(link).toHaveAttribute('href', '/en/library/spells/fireball');
      expect(link).toHaveAttribute('title', 'Fireball');
    });

    it('renders no toggle arrow and no collapsible region', () => {
      renderItem(leaf);

      const row = screen.getByRole('listitem');

      expect(row).toHaveClass('ml-4');
      expect(row.children).toHaveLength(1);
      expect(screen.queryByTestId('arrow-icon')).toBeNull();
    });

    it('calls onNavigate and leaves the navigation to the link when clicked', async () => {
      const user = userEvent.setup();
      const onNavigate = vi.fn();
      renderItem(leaf, { onNavigate });

      await user.click(screen.getByRole('link', { name: 'Fireball' }));

      expect(onNavigate).toHaveBeenCalledTimes(1);
      expect(defaultPreventedByClick).toEqual([false]);
    });

    it('does not request children for a leaf', () => {
      renderItem(leaf);

      expect(globalThis.fetch).not.toHaveBeenCalled();
    });
  });

  describe('folder without an index page', () => {
    it('renders a collapsed label that is not a link', () => {
      renderItem(folder);

      expect(screen.getByText('Monsters')).toBeInTheDocument();
      expect(screen.getByTestId('arrow-icon')).toBeInTheDocument();
      expect(screen.queryAllByRole('link')).toHaveLength(0);
      expect(getFolderRow('Monsters')).not.toHaveClass(styles.open);
      expect(getFolderContent('Monsters')).toBeEmptyDOMElement();
    });

    it('mounts its children as links when the label is clicked', async () => {
      const user = userEvent.setup();
      renderItem(folder);

      await user.click(screen.getByText('Monsters'));

      expect(screen.getByRole('link', { name: 'Albedo' })).toHaveAttribute(
        'href',
        '/en/library/monsters/albedo',
      );
      expect(screen.getByRole('link', { name: 'Basilisk' })).toHaveAttribute(
        'href',
        '/en/library/monsters/basilisk',
      );
    });

    it('marks the row, the arrow and the region as open', async () => {
      const user = userEvent.setup();
      renderItem(folder);

      await user.click(screen.getByText('Monsters'));

      expect(getFolderRow('Monsters')).toHaveClass(styles.open);
      expect(screen.getByTestId('arrow-icon')).toHaveClass(styles.open);
      expect(getFolderContent('Monsters')).toHaveClass(styles.expanded);
    });

    it('opens from the arrow as well as the label', async () => {
      const user = userEvent.setup();
      renderItem(folder);

      await user.click(screen.getByTestId('arrow-icon'));

      expect(screen.getByRole('link', { name: 'Albedo' })).toBeInTheDocument();
    });

    it('keeps children mounted through the close animation, then removes them', async () => {
      const user = userEvent.setup();
      renderItem(folder);
      await user.click(screen.getByText('Monsters'));

      await user.click(screen.getByText('Monsters'));

      expect(getFolderRow('Monsters')).not.toHaveClass(styles.open);
      expect(getFolderContent('Monsters')).not.toHaveClass(styles.expanded);
      expect(screen.getByRole('link', { name: 'Albedo' })).toBeInTheDocument();
      await waitFor(
        () => expect(screen.queryByRole('link', { name: 'Albedo' })).toBeNull(),
        CLOSE_WAIT,
      );
    });

    it('keeps children when reopened before the close animation ends', async () => {
      const user = userEvent.setup();
      renderItem(folder);
      await user.click(screen.getByText('Monsters'));
      await user.click(screen.getByText('Monsters'));

      await user.click(screen.getByText('Monsters'));

      expect(getFolderRow('Monsters')).toHaveClass(styles.open);
      await expect(
        waitFor(
          () =>
            expect(screen.queryByRole('link', { name: 'Albedo' })).toBeNull(),
          { timeout: 800 },
        ),
      ).rejects.toThrow();
      expect(screen.getByRole('link', { name: 'Albedo' })).toBeInTheDocument();
    });

    it('sizes the region from the precomputed expanded height', () => {
      renderItem(folder);

      expect(
        getFolderContent('Monsters').style.getPropertyValue(
          '--expanded-height',
        ),
      ).toBe('156px');
    });

    it('renders a folder with no children as an expandable empty folder', async () => {
      const user = userEvent.setup();
      renderItem({
        name: 'Empty',
        path: 'empty',
        expandedHeight: 52,
        children: [],
      });

      await user.click(screen.getByText('Empty'));

      expect(getFolderRow('Empty')).toHaveClass(styles.open);
      expect(screen.queryAllByRole('link')).toHaveLength(0);
      expect(globalThis.fetch).not.toHaveBeenCalled();
    });
  });

  describe('folder with an index page', () => {
    it('links the label to the folder route when a child is named main', () => {
      renderItem(indexedFolder);

      const link = screen.getByRole('link', { name: 'Paladin' });

      expect(link).toHaveAttribute('href', '/en/library/vocations/paladin');
      expect(link).toHaveAttribute('title', 'Paladin');
    });

    it('links the label to the folder route when a child is named after the folder', () => {
      renderItem({
        ...indexedFolder,
        children: [
          { name: 'Paladin', path: 'vocations/paladin/paladin' },
          { name: 'Oaths', path: 'vocations/paladin/oaths' },
        ],
      });

      expect(screen.getByRole('link')).toHaveAttribute(
        'href',
        '/en/library/vocations/paladin',
      );
    });

    it('leaves the index page out of the listed children', async () => {
      const user = userEvent.setup();
      renderItem(indexedFolder);

      await user.click(screen.getByText('Paladin'));

      expect(screen.getByRole('link', { name: 'Oaths' })).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: 'Overview' })).toBeNull();
      expect(screen.getAllByRole('link')).toHaveLength(2);
    });

    it('opens and follows the link without closing the menu when the closed label is clicked', async () => {
      const user = userEvent.setup();
      const onNavigate = vi.fn();
      renderItem(indexedFolder, { onNavigate });

      await user.click(screen.getByText('Paladin'));

      expect(getFolderRow('Paladin')).toHaveClass(styles.open);
      expect(onNavigate).not.toHaveBeenCalled();
      expect(defaultPreventedByClick).toEqual([false]);
    });

    it('stays open and calls onNavigate when the open label is clicked', async () => {
      const user = userEvent.setup();
      const onNavigate = vi.fn();
      renderItem(indexedFolder, { onNavigate });
      await user.click(screen.getByText('Paladin'));

      await user.click(screen.getByText('Paladin'));

      expect(getFolderRow('Paladin')).toHaveClass(styles.open);
      expect(onNavigate).toHaveBeenCalledTimes(1);
      expect(defaultPreventedByClick).toEqual([false, false]);
    });

    it('opens from the arrow without following the link', async () => {
      const user = userEvent.setup();
      const onNavigate = vi.fn();
      renderItem(indexedFolder, { onNavigate });

      await user.click(screen.getByTestId('arrow-icon'));

      expect(getFolderRow('Paladin')).toHaveClass(styles.open);
      expect(screen.getByRole('link', { name: 'Oaths' })).toBeInTheDocument();
      expect(onNavigate).not.toHaveBeenCalled();
      expect(defaultPreventedByClick).toEqual([true]);
    });

    it('collapses from the arrow without following the link', async () => {
      const user = userEvent.setup();
      renderItem(indexedFolder);
      await user.click(screen.getByTestId('arrow-icon'));

      await user.click(screen.getByTestId('arrow-icon'));

      expect(getFolderRow('Paladin')).not.toHaveClass(styles.open);
      expect(defaultPreventedByClick).toEqual([true, true]);
      await waitFor(
        () => expect(screen.queryByRole('link', { name: 'Oaths' })).toBeNull(),
        CLOSE_WAIT,
      );
    });

    it('does not call onNavigate when the arrow collapses an open folder', async () => {
      const user = userEvent.setup();
      const onNavigate = vi.fn();
      renderItem(indexedFolder, { onNavigate });
      await user.click(screen.getByTestId('arrow-icon'));

      await user.click(screen.getByTestId('arrow-icon'));

      expect(getFolderRow('Paladin')).not.toHaveClass(styles.open);
      expect(onNavigate).not.toHaveBeenCalled();
    });
  });

  describe('stub folder', () => {
    it('renders collapsed with no children, no skeleton and no request', () => {
      renderItem(stub);

      expect(screen.getByText('Spells')).toBeInTheDocument();
      expect(getFolderContent('Spells')).toBeEmptyDOMElement();
      expect(globalThis.fetch).not.toHaveBeenCalled();
    });

    it('reserves height for the announced child count before loading', () => {
      renderItem(stub);

      expect(
        getFolderContent('Spells').style.getPropertyValue('--expanded-height'),
      ).toBe(`${52 + 393 * 52}px`);
    });

    it('shows a capped skeleton while the children are loading', async () => {
      const user = userEvent.setup();
      vi.mocked(globalThis.fetch).mockImplementation(
        () => new Promise<Response>(() => {}),
      );
      renderItem(stub);

      await user.click(screen.getByText('Spells'));

      const skeleton = getFolderContent('Spells').querySelector('ul');
      expect(skeleton?.children).toHaveLength(20);
      expect(screen.queryAllByRole('link')).toHaveLength(0);
    });

    it('shows one skeleton row per child for a narrow stub', async () => {
      const user = userEvent.setup();
      vi.mocked(globalThis.fetch).mockImplementation(
        () => new Promise<Response>(() => {}),
      );
      renderItem({ ...stub, childCount: 3 });

      await user.click(screen.getByText('Spells'));

      expect(
        getFolderContent('Spells').querySelector('ul')?.children,
      ).toHaveLength(3);
    });

    it('requests the children of its own path for the active locale', async () => {
      const user = userEvent.setup();
      fetchedNodes = makeChildren('spells', 2);
      renderItem({ ...stub, path: 'items/heirlooms & relics' });

      await user.click(screen.getByText('Spells'));
      await screen.findByRole('link', { name: 'Entry 00' });

      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
      expect(globalThis.fetch).toHaveBeenCalledWith(
        '/api/content/walk?locale=en&path=items%2Fheirlooms%20%26%20relics',
      );
    });

    it('replaces the skeleton with the fetched children', async () => {
      const user = userEvent.setup();
      fetchedNodes = makeChildren('spells', 3);
      renderItem(stub);

      await user.click(screen.getByText('Spells'));

      expect(
        await screen.findByRole('link', { name: 'Entry 00' }),
      ).toHaveAttribute('href', '/en/library/spells/entry-00');
      expect(screen.getAllByRole('link')).toHaveLength(3);
      expect(
        getFolderContent('Spells').querySelectorAll('li > span'),
      ).toHaveLength(0);
    });

    it('resizes the region to the fetched children', async () => {
      const user = userEvent.setup();
      fetchedNodes = makeChildren('spells', 3);
      renderItem(stub);

      await user.click(screen.getByText('Spells'));
      await screen.findByRole('link', { name: 'Entry 00' });

      expect(
        getFolderContent('Spells').style.getPropertyValue('--expanded-height'),
      ).toBe(`${52 + 3 * 52}px`);
    });

    it('renders an empty folder when the request fails', async () => {
      const user = userEvent.setup();
      vi.mocked(globalThis.fetch).mockRejectedValue(new Error('offline'));
      renderItem(stub);

      await user.click(screen.getByText('Spells'));

      await waitFor(() =>
        expect(
          getFolderContent('Spells').style.getPropertyValue(
            '--expanded-height',
          ),
        ).toBe('52px'),
      );
      expect(getFolderRow('Spells')).toHaveClass(styles.open);
      expect(screen.queryAllByRole('link')).toHaveLength(0);
      expect(
        getFolderContent('Spells').querySelectorAll('li > span'),
      ).toHaveLength(0);
    });

    it('keeps the fetched children and does not refetch when reopened', async () => {
      const user = userEvent.setup();
      fetchedNodes = makeChildren('spells', 2);
      renderItem(stub);
      await user.click(screen.getByText('Spells'));
      await screen.findByRole('link', { name: 'Entry 00' });
      await user.click(screen.getByText('Spells'));
      await waitFor(
        () =>
          expect(screen.queryByRole('link', { name: 'Entry 00' })).toBeNull(),
        CLOSE_WAIT,
      );

      await user.click(screen.getByText('Spells'));

      expect(
        screen.getByRole('link', { name: 'Entry 00' }),
      ).toBeInTheDocument();
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    });

    it('links the label to the announced main page before the children load', () => {
      renderItem({ ...stub, mainPath: 'spells/main' });

      expect(screen.getByRole('link', { name: 'Spells' })).toHaveAttribute(
        'href',
        '/en/library/spells/main',
      );
    });

    it('links the label to the folder route once a fetched index child is found', async () => {
      const user = userEvent.setup();
      fetchedNodes = [
        { name: 'Overview', path: 'spells/main' },
        ...makeChildren('spells', 2),
      ];
      renderItem({ ...stub, mainPath: 'spells/main' });

      await user.click(screen.getByTestId('arrow-icon'));
      await screen.findByRole('link', { name: 'Entry 00' });

      expect(screen.getByRole('link', { name: 'Spells' })).toHaveAttribute(
        'href',
        '/en/library/spells',
      );
      expect(screen.queryByRole('link', { name: 'Overview' })).toBeNull();
    });
  });

  describe('windowing', () => {
    it('renders every child of a folder at the threshold of fifty', async () => {
      const user = userEvent.setup();
      renderItem({
        ...folder,
        children: makeChildren('monsters', 50),
      });

      await user.click(screen.getByText('Monsters'));

      expect(screen.getAllByRole('link')).toHaveLength(50);
      expect(
        getFolderContent('Monsters').querySelector('[aria-setsize]'),
      ).toBeNull();
    });

    it('windows a folder one child past the threshold', async () => {
      const user = userEvent.setup();
      renderItem({
        ...folder,
        children: makeChildren('monsters', 51),
      });

      await user.click(screen.getByText('Monsters'));

      expect(screen.getAllByRole('link')).toHaveLength(WINDOWED_ROWS);
      expect(
        getFolderContent('Monsters').querySelector('[aria-setsize]'),
      ).toHaveAttribute('aria-setsize', '51');
    });

    it('windows the fetched children of a wide stub', async () => {
      const user = userEvent.setup();
      fetchedNodes = makeChildren('spells', 393);
      renderItem(stub);

      await user.click(screen.getByText('Spells'));
      await screen.findByRole('link', { name: 'Entry 00' });

      expect(screen.getAllByRole('link')).toHaveLength(WINDOWED_ROWS);
      expect(
        getFolderContent('Spells').querySelector('[aria-setsize]'),
      ).toHaveAttribute('aria-setsize', '393');
      expect(screen.queryByRole('link', { name: 'Entry 392' })).toBeNull();
    });

    it('counts the threshold after the index page is removed', async () => {
      const user = userEvent.setup();
      renderItem({
        ...folder,
        children: [
          { name: 'Overview', path: 'monsters/main' },
          ...makeChildren('monsters', 50),
        ],
      });

      await user.click(screen.getByTestId('arrow-icon'));

      expect(screen.getAllByRole('link')).toHaveLength(51);
      expect(
        getFolderContent('Monsters').querySelector('[aria-setsize]'),
      ).toBeNull();
    });
  });

  describe('expansion store', () => {
    it('mounts open with its children when the open page lives inside it', () => {
      window.history.replaceState(null, '', '/en/library/monsters/albedo');

      renderItem(folder);

      expect(getFolderRow('Monsters')).toHaveClass(styles.open);
      expect(screen.getByRole('link', { name: 'Albedo' })).toBeInTheDocument();
    });

    it('fetches a stub straight away when it mounts open', async () => {
      window.history.replaceState(null, '', '/en/library/spells/entry-01');
      fetchedNodes = makeChildren('spells', 2);

      renderItem(stub);

      expect(
        await screen.findByRole('link', { name: 'Entry 01' }),
      ).toBeInTheDocument();
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    });

    it('restores the open state and children after a remount', async () => {
      const user = userEvent.setup();
      const { rerender } = render(
        <PersistentUiProvider initialExpandedPaths={[]}>
          <ul key='first'>
            <SidebarItem
              item={folder}
              collapseSiblings={false}
              pathStore={new SidebarActivePathStore()}
            />
          </ul>
        </PersistentUiProvider>,
      );
      await user.click(screen.getByText('Monsters'));
      const before = getFolderRow('Monsters');

      rerender(
        <PersistentUiProvider initialExpandedPaths={[]}>
          <ul key='second'>
            <SidebarItem
              item={folder}
              collapseSiblings={false}
              pathStore={new SidebarActivePathStore()}
            />
          </ul>
        </PersistentUiProvider>,
      );

      const after = getFolderRow('Monsters');
      expect(after).not.toBe(before);
      expect(after).toHaveClass(styles.open);
      expect(getFolderContent('Monsters')).toHaveClass(styles.expanded);
      expect(screen.getByRole('link', { name: 'Albedo' })).toBeInTheDocument();
    });

    it('opens when another component expands its path', async () => {
      const user = userEvent.setup();
      renderItem(folder, {
        extra: <ExternalToggle path='monsters' expanded={true} />,
      });

      await user.click(screen.getByRole('button', { name: 'expand monsters' }));

      expect(getFolderRow('Monsters')).toHaveClass(styles.open);
      expect(screen.getByRole('link', { name: 'Albedo' })).toBeInTheDocument();
    });

    it('closes and unmounts children when another component collapses its path', async () => {
      const user = userEvent.setup();
      renderItem(folder, {
        extra: <ExternalToggle path='monsters' expanded={false} />,
      });
      await user.click(screen.getByText('Monsters'));

      await user.click(
        screen.getByRole('button', { name: 'collapse monsters' }),
      );

      expect(getFolderRow('Monsters')).not.toHaveClass(styles.open);
      await waitFor(
        () => expect(screen.queryByRole('link', { name: 'Albedo' })).toBeNull(),
        CLOSE_WAIT,
      );
    });

    it('closes when a sibling path at the same depth is expanded', async () => {
      const user = userEvent.setup();
      renderItem(folder, {
        extra: <ExternalToggle path='spells' expanded={true} />,
      });
      await user.click(screen.getByText('Monsters'));

      await user.click(screen.getByRole('button', { name: 'expand spells' }));

      expect(getFolderRow('Monsters')).not.toHaveClass(styles.open);
    });

    it('stays open when a descendant path is expanded', async () => {
      const user = userEvent.setup();
      renderItem(folder, {
        extra: <ExternalToggle path='monsters/dragons' expanded={true} />,
      });
      await user.click(screen.getByText('Monsters'));

      await user.click(
        screen.getByRole('button', { name: 'expand monsters/dragons' }),
      );

      expect(getFolderRow('Monsters')).toHaveClass(styles.open);
    });
  });

  describe('path store subscription', () => {
    it('subscribes on mount and unsubscribes on unmount', () => {
      const pathStore = new SidebarActivePathStore();

      const { unmount } = renderItem(folder, { pathStore });
      expect(pathStore.getOpenCount()).toBe(1);

      unmount();
      expect(pathStore.getOpenCount()).toBe(0);
    });
  });
});
