/**
 * @fileoverview VirtualizedSidebar Tests
 * @description Covers the rendered window, row pitch, row semantics and the
 * survival of folder state when a row leaves the window.
 *
 * @module tests/unit/src/modules/navigation-sidebar/presentation/components/VirtualizedSidebar.test
 */

import { PersistentUiProvider } from '@/lib/context/PersistentUiContext';
import {
  LEGACY_THEME_KEY,
  PERSISTENT_UI_STORAGE_KEY,
} from '@/lib/types/persistentUiState';
import { removePersistentData } from '@/lib/utils/storePersistentData';
import type { LayoutItem } from '@/modules/navigation-sidebar/domain/types';
import VirtualizedSidebar, {
  VIRTUALIZE_THRESHOLD,
} from '@/modules/navigation-sidebar/presentation/components/VirtualizedSidebar';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  useParams: () => ({ locale: 'en' }),
}));

const ROOT_PX = 16;
const ROW_PX = 24;
const WINDOW_PX = 600;
const VISIBLE_ROWS = WINDOW_PX / ROW_PX;
const OVERSCAN_ROWS = 12;

/**
 * Builds a flat run of leaf items named in sort order.
 *
 * @param {number} count - Number of leaves
 * @returns {LayoutItem[]} Leaves `Spell 00` onward
 */
function makeLeaves(count: number): LayoutItem[] {
  return Array.from({ length: count }, (_, index) => {
    const id = String(index).padStart(2, '0');
    return {
      name: `Spell ${id}`,
      path: `spells/spell-${id}`,
      expandedHeight: 52,
    };
  });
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
 * Renders the virtualized list under the provider its hooks need.
 *
 * @param {LayoutItem[]} items - Folder children to virtualize
 * @param {() => void} [onNavigate] - Navigation callback
 * @returns {HTMLElement} The render container
 */
function renderList(items: LayoutItem[], onNavigate?: () => void): HTMLElement {
  const { container } = render(
    <PersistentUiProvider initialExpandedPaths={[]}>
      <VirtualizedSidebar items={items} onNavigate={onNavigate} />
    </PersistentUiProvider>,
  );
  return container;
}

/**
 * Finds the scrolling list element.
 *
 * @param {HTMLElement} container - The render container
 * @returns {HTMLElement} The outer list
 */
function getList(container: HTMLElement): HTMLElement {
  return container.querySelector('ul') as HTMLElement;
}

/**
 * Collects the positioned row wrappers currently in the DOM.
 *
 * @param {HTMLElement} container - The render container
 * @returns {HTMLElement[]} Row wrappers in document order
 */
function getRows(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>('[aria-posinset]'),
  );
}

/**
 * Scrolls the list to a pixel offset and notifies the virtualizer.
 *
 * @param {HTMLElement} list - The outer list
 * @param {number} offset - Scroll offset in px
 * @returns {void}
 */
function scrollTo(list: HTMLElement, offset: number): void {
  list.scrollTop = offset;
  fireEvent.scroll(list);
}

/**
 * Reads the link text of every rendered leaf.
 *
 * @returns {string[]} Link names in document order
 */
function getLinkNames(): string[] {
  return screen.getAllByRole('link').map((link) => link.textContent ?? '');
}

describe('VirtualizedSidebar', () => {
  beforeEach(() => {
    resetPersistedUi();
    document.documentElement.style.fontSize = `${ROOT_PX}px`;
    document.addEventListener('click', blockNavigation);
  });

  afterEach(() => {
    document.removeEventListener('click', blockNavigation);
    resetPersistedUi();
  });

  it('agrees with the documented stub width for when a folder is windowed', () => {
    expect(VIRTUALIZE_THRESHOLD).toBe(50);
  });

  it('renders only the visible window plus overscan for a wide folder', () => {
    renderList(makeLeaves(393));

    const names = getLinkNames();

    expect(names).toHaveLength(VISIBLE_ROWS + OVERSCAN_ROWS);
    expect(names[0]).toBe('Spell 00');
    expect(names[names.length - 1]).toBe('Spell 36');
    expect(screen.queryByRole('link', { name: 'Spell 37' })).toBeNull();
  });

  it('caps the window height at 600px', () => {
    const container = renderList(makeLeaves(60));

    expect(getList(container).style.height).toBe(`${WINDOW_PX}px`);
  });

  it('shrinks the window to fit a short list and renders every row', () => {
    const container = renderList(makeLeaves(10));

    expect(getList(container).style.height).toBe(`${10 * ROW_PX}px`);
    expect(getLinkNames()).toHaveLength(10);
  });

  it('renders nothing for an empty folder', () => {
    const container = renderList([]);

    expect(container).toBeEmptyDOMElement();
  });

  it('positions rows at multiples of a 1.5rem pitch', () => {
    const container = renderList(makeLeaves(60));

    const rows = getRows(container);

    expect(rows[0].style.height).toBe(`${ROW_PX}px`);
    expect(rows[0].style.position).toBe('absolute');
    expect(rows[0].style.transform).toBe('translateY(0px)');
    expect(rows[1].style.transform).toBe(`translateY(${ROW_PX}px)`);
    expect(rows[5].style.transform).toBe(`translateY(${5 * ROW_PX}px)`);
  });

  it('resolves the pitch against the root font size', () => {
    document.documentElement.style.fontSize = '14px';

    const container = renderList(makeLeaves(60));

    expect(getRows(container)[0].style.height).toBe('21px');
    expect(getRows(container)[1].style.transform).toBe('translateY(21px)');
    expect(getList(container).style.height).toBe(`${WINDOW_PX}px`);
  });

  it('marks each row as a list item with its position in the full set', () => {
    const container = renderList(makeLeaves(60));

    const rows = getRows(container);

    expect(rows[0].tagName).toBe('DIV');
    expect(rows[0]).toHaveAttribute('role', 'listitem');
    expect(rows[0]).toHaveAttribute('aria-posinset', '1');
    expect(rows[0]).toHaveAttribute('aria-setsize', '60');
    expect(rows[36]).toHaveAttribute('aria-posinset', '37');
  });

  it('renders later rows and drops early ones after scrolling', () => {
    const container = renderList(makeLeaves(60));

    scrollTo(getList(container), 30 * ROW_PX);

    const names = getLinkNames();
    expect(names[0]).toBe('Spell 18');
    expect(names[names.length - 1]).toBe('Spell 59');
    expect(screen.queryByRole('link', { name: 'Spell 00' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Spell 17' })).toBeNull();
  });

  it('restores the first rows after scrolling back to the top', () => {
    const container = renderList(makeLeaves(60));
    const list = getList(container);

    scrollTo(list, 30 * ROW_PX);
    scrollTo(list, 0);

    const names = getLinkNames();
    expect(names[0]).toBe('Spell 00');
    expect(names).toHaveLength(VISIBLE_ROWS + OVERSCAN_ROWS);
  });

  it('links each leaf to its locale-prefixed library route', () => {
    renderList(makeLeaves(60));

    const link = screen.getByRole('link', { name: 'Spell 03' });

    expect(link).toHaveAttribute('href', '/en/library/spells/spell-03');
    expect(link).toHaveAttribute('title', 'Spell 03');
  });

  it('orders rows naturally by name whatever order they arrive in', () => {
    const items: LayoutItem[] = [
      { name: 'Rune 10', path: 'runes/rune-10', expandedHeight: 52 },
      { name: 'Rune 2', path: 'runes/rune-2', expandedHeight: 52 },
      { name: 'Rune 1', path: 'runes/rune-1', expandedHeight: 52 },
    ];

    renderList(items);

    expect(getLinkNames()).toEqual(['Rune 1', 'Rune 2', 'Rune 10']);
  });

  it('calls onNavigate when a leaf row is clicked', async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    renderList(makeLeaves(60), onNavigate);

    await user.click(screen.getByRole('link', { name: 'Spell 05' }));

    expect(onNavigate).toHaveBeenCalledTimes(1);
  });

  it('places folders after every leaf and renders them as expandable rows', async () => {
    const user = userEvent.setup();
    const items: LayoutItem[] = [
      {
        name: 'Cantrips',
        path: 'spells/cantrips',
        expandedHeight: 104,
        children: [{ name: 'Spark', path: 'spells/cantrips/spark' }],
      },
      ...makeLeaves(5),
    ];
    const container = renderList(items);

    const rows = getRows(container);
    expect(rows).toHaveLength(6);
    expect(rows[5]).toHaveTextContent('Cantrips');
    expect(screen.queryByRole('link', { name: 'Spark' })).toBeNull();

    await user.click(screen.getByText('Cantrips'));

    expect(screen.getByRole('link', { name: 'Spark' })).toHaveAttribute(
      'href',
      '/en/library/spells/cantrips/spark',
    );
  });

  it('keeps a folder open after its row scrolls out of the window and back', async () => {
    const user = userEvent.setup();
    const items: LayoutItem[] = [
      ...makeLeaves(60),
      {
        name: 'Cantrips',
        path: 'spells/cantrips',
        expandedHeight: 104,
        children: [{ name: 'Spark', path: 'spells/cantrips/spark' }],
      },
    ];
    const container = renderList(items);
    const list = getList(container);
    const bottom = items.length * ROW_PX - WINDOW_PX;

    scrollTo(list, bottom);
    await user.click(screen.getByText('Cantrips'));
    expect(screen.getByRole('link', { name: 'Spark' })).toBeInTheDocument();

    scrollTo(list, 0);
    expect(screen.queryByText('Cantrips')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Spark' })).toBeNull();

    scrollTo(list, bottom);

    expect(screen.getByText('Cantrips')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Spark' })).toBeInTheDocument();
  });
});
