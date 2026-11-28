/**
 * @fileoverview Sidebar Tests
 * @description Covers tree ordering, expand and collapse, sibling collapse,
 * nested folders, stub folders and expansion restored after a remount.
 *
 * @module tests/unit/src/modules/navigation-sidebar/presentation/components/sidebar.test
 */

import { PersistentUiProvider } from '@/lib/context/PersistentUiContext';
import {
  LEGACY_THEME_KEY,
  PERSISTENT_UI_STORAGE_KEY,
} from '@/lib/types/persistentUiState';
import { removePersistentData } from '@/lib/utils/storePersistentData';
import type { Item } from '@/modules/navigation-sidebar/domain/types';
import { Sidebar } from '@/modules/navigation-sidebar/presentation/components/sidebar';
import styles from '@/modules/navigation-sidebar/presentation/components/sidebar.module.scss';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { JSX } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  useParams: () => ({ locale: 'en' }),
}));

const CLOSE_WAIT = { timeout: 3000 };

const tree: Item[] = [
  {
    name: 'Monsters',
    path: 'monsters',
    children: [
      { name: 'Albedo', path: 'monsters/albedo' },
      {
        name: 'Dragons',
        path: 'monsters/dragons',
        children: [{ name: 'Red Dragon', path: 'monsters/dragons/red' }],
      },
    ],
  },
  { name: 'Welcome', path: 'welcome' },
  {
    name: 'Items',
    path: 'items',
    children: [{ name: 'Lantern', path: 'items/lantern' }],
  },
  { name: 'About', path: 'about' },
];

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
 * Cancels the default action of a click so jsdom does not attempt a navigation.
 *
 * @param {MouseEvent} event - Click reaching the document
 * @returns {void}
 */
function blockNavigation(event: MouseEvent): void {
  event.preventDefault();
}

/**
 * Wraps a sidebar in the persistent UI provider its items read from.
 *
 * @param {JSX.Element} ui - Sidebar element under test
 * @returns {JSX.Element} The wrapped element
 */
function withProvider(ui: JSX.Element): JSX.Element {
  return <PersistentUiProvider initialExpandedPaths={[]}>{ui}</PersistentUiProvider>;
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
 * Reads the label of each top-level row in document order.
 *
 * @param {HTMLElement} container - The render container
 * @returns {string[]} Leaf link text or folder label per row
 */
function getRootLabels(container: HTMLElement): string[] {
  const root = container.querySelector('ul') as HTMLElement;
  return Array.from(root.children).map(
    (row) => row.querySelector('p, a')?.textContent ?? '',
  );
}

describe('Sidebar', () => {
  beforeEach(() => {
    resetPersistedUi();
    document.addEventListener('click', blockNavigation);
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      async () =>
        ({
          ok: true,
          json: async () => [
            { name: 'Fireball', path: 'spells/fireball' },
            { name: 'Aid', path: 'spells/aid' },
          ],
        }) as Response,
    );
  });

  afterEach(() => {
    document.removeEventListener('click', blockNavigation);
    resetPersistedUi();
  });

  it('renders an empty list when there are no items', () => {
    render(withProvider(<Sidebar items={[]} />));

    expect(screen.getByRole('list')).toBeEmptyDOMElement();
  });

  it('renders each root leaf as a locale-prefixed library link', () => {
    render(withProvider(<Sidebar items={tree} />));

    expect(screen.getByRole('link', { name: 'About' })).toHaveAttribute(
      'href',
      '/en/library/about',
    );
    expect(screen.getByRole('link', { name: 'Welcome' })).toHaveAttribute(
      'href',
      '/en/library/welcome',
    );
  });

  it('lists leaves before folders, each group in name order', () => {
    const { container } = render(withProvider(<Sidebar items={tree} />));

    expect(getRootLabels(container)).toEqual([
      'About',
      'Welcome',
      'Items',
      'Monsters',
    ]);
  });

  it('orders numbered names naturally', () => {
    const items: Item[] = [
      { name: 'Chapter 10', path: 'chapter-10' },
      { name: 'Chapter 2', path: 'chapter-2' },
      { name: 'chapter 1', path: 'chapter-1' },
    ];

    const { container } = render(withProvider(<Sidebar items={items} />));

    expect(getRootLabels(container)).toEqual([
      'chapter 1',
      'Chapter 2',
      'Chapter 10',
    ]);
  });

  it('groups an unloaded stub with the folders, not the leaves', () => {
    const items: Item[] = [
      { name: 'Aardvark', path: 'aardvark', isStub: true, childCount: 80 },
      { name: 'Zebra', path: 'zebra' },
    ];

    const { container } = render(withProvider(<Sidebar items={items} />));

    expect(getRootLabels(container)).toEqual(['Zebra', 'Aardvark']);
  });

  it('starts with every folder collapsed and no child rendered', () => {
    render(withProvider(<Sidebar items={tree} />));

    expect(screen.getAllByRole('link')).toHaveLength(2);
    expect(screen.queryByRole('link', { name: 'Albedo' })).toBeNull();
    expect(getFolderRow('Monsters')).not.toHaveClass(styles.open);
    expect(getFolderRow('Items')).not.toHaveClass(styles.open);
  });

  it('starts with the ancestors of the open page expanded', () => {
    window.history.replaceState(null, '', '/en/library/monsters/dragons/red');

    render(withProvider(<Sidebar items={tree} />));

    expect(getFolderRow('Monsters')).toHaveClass(styles.open);
    expect(getFolderRow('Dragons')).toHaveClass(styles.open);
    expect(screen.getByRole('link', { name: 'Red Dragon' })).toHaveAttribute(
      'href',
      '/en/library/monsters/dragons/red',
    );
    expect(getFolderRow('Items')).not.toHaveClass(styles.open);
  });

  it('expands a folder into a nested list of its children', async () => {
    const user = userEvent.setup();
    render(withProvider(<Sidebar items={tree} />));

    await user.click(screen.getByText('Monsters'));

    const nested = within(getFolderRow('Monsters')).getByRole('list');
    expect(
      within(nested).getByRole('link', { name: 'Albedo' }),
    ).toHaveAttribute('href', '/en/library/monsters/albedo');
    expect(within(nested).getByText('Dragons')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Red Dragon' })).toBeNull();
  });

  it('collapses an open folder and unmounts its children', async () => {
    const user = userEvent.setup();
    render(withProvider(<Sidebar items={tree} />));
    await user.click(screen.getByText('Items'));

    await user.click(screen.getByText('Items'));

    expect(getFolderRow('Items')).not.toHaveClass(styles.open);
    await waitFor(
      () => expect(screen.queryByRole('link', { name: 'Lantern' })).toBeNull(),
      CLOSE_WAIT,
    );
  });

  it('keeps the parent open when a nested folder is expanded', async () => {
    const user = userEvent.setup();
    render(withProvider(<Sidebar items={tree} />));
    await user.click(screen.getByText('Monsters'));

    await user.click(screen.getByText('Dragons'));

    expect(getFolderRow('Monsters')).toHaveClass(styles.open);
    expect(getFolderRow('Dragons')).toHaveClass(styles.open);
    expect(
      screen.getByRole('link', { name: 'Red Dragon' }),
    ).toBeInTheDocument();
  });

  it('collapses the open sibling when another folder is opened', async () => {
    const user = userEvent.setup();
    render(withProvider(<Sidebar items={tree} collapseSiblings={true} />));
    await user.click(screen.getByText('Items'));

    await user.click(screen.getByText('Monsters'));

    expect(getFolderRow('Monsters')).toHaveClass(styles.open);
    expect(getFolderRow('Items')).not.toHaveClass(styles.open);
    expect(screen.getByRole('link', { name: 'Albedo' })).toBeInTheDocument();
    await waitFor(
      () => expect(screen.queryByRole('link', { name: 'Lantern' })).toBeNull(),
      CLOSE_WAIT,
    );
  });

  it.todo('keeps an open sibling open when collapseSiblings is false');

  it('sizes each folder region from its descendants', () => {
    render(withProvider(<Sidebar items={tree} />));

    const items = getFolderRow('Items').lastElementChild as HTMLElement;
    const monsters = getFolderRow('Monsters').lastElementChild as HTMLElement;

    expect(items.style.getPropertyValue('--expanded-height')).toBe('104px');
    expect(monsters.style.getPropertyValue('--expanded-height')).toBe('208px');
  });

  it('calls onNavigate when a root leaf is clicked', async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    render(withProvider(<Sidebar items={tree} onNavigate={onNavigate} />));

    await user.click(screen.getByRole('link', { name: 'About' }));

    expect(onNavigate).toHaveBeenCalledTimes(1);
  });

  it('passes onNavigate down to nested leaves', async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    render(withProvider(<Sidebar items={tree} onNavigate={onNavigate} />));
    await user.click(screen.getByText('Monsters'));
    await user.click(screen.getByText('Dragons'));

    await user.click(screen.getByRole('link', { name: 'Red Dragon' }));

    expect(onNavigate).toHaveBeenCalledTimes(1);
  });

  it('does not call onNavigate when a folder is toggled', async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    render(withProvider(<Sidebar items={tree} onNavigate={onNavigate} />));

    await user.click(screen.getByText('Monsters'));

    expect(onNavigate).not.toHaveBeenCalled();
  });

  it('ships a stub folder with no children and fetches them when opened', async () => {
    const user = userEvent.setup();
    const items: Item[] = [
      { name: 'Spells', path: 'spells', isStub: true, childCount: 393 },
      { name: 'About', path: 'about' },
    ];
    render(withProvider(<Sidebar items={items} />));

    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(globalThis.fetch).not.toHaveBeenCalled();

    await user.click(screen.getByText('Spells'));

    const nested = await within(getFolderRow('Spells')).findByRole('list');
    await within(nested).findByRole('link', { name: 'Aid' });
    expect(
      within(nested)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Aid', 'Fireball']);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      '/api/content/walk?locale=en&path=spells',
    );
  });

  it('restores open folders and their children when the tree is remounted', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      withProvider(<Sidebar key='first' items={tree} />),
    );
    await user.click(screen.getByText('Monsters'));
    await user.click(screen.getByText('Dragons'));
    const before = getFolderRow('Monsters');

    rerender(withProvider(<Sidebar key='second' items={tree} />));

    expect(getFolderRow('Monsters')).not.toBe(before);
    expect(getFolderRow('Monsters')).toHaveClass(styles.open);
    expect(getFolderRow('Dragons')).toHaveClass(styles.open);
    expect(
      screen.getByRole('link', { name: 'Red Dragon' }),
    ).toBeInTheDocument();
    expect(getFolderRow('Items')).not.toHaveClass(styles.open);
  });

  it('keeps folders open when the items prop is replaced by an equal tree', async () => {
    const user = userEvent.setup();
    const { rerender } = render(withProvider(<Sidebar items={tree} />));
    await user.click(screen.getByText('Monsters'));
    const before = getFolderRow('Monsters');

    rerender(
      withProvider(<Sidebar items={tree.map((item) => ({ ...item }))} />),
    );

    expect(getFolderRow('Monsters')).toBe(before);
    expect(getFolderRow('Monsters')).toHaveClass(styles.open);
    expect(screen.getByRole('link', { name: 'Albedo' })).toBeInTheDocument();
  });
});
