/**
 * @fileoverview SidebarClient Tests
 * @description Covers the default export the shell loads lazily and the
 * interactive tree it renders.
 *
 * @module tests/unit/src/modules/navigation-sidebar/presentation/components/SidebarClient.test
 */

import { PersistentUiProvider } from '@/lib/context/PersistentUiContext';
import {
  LEGACY_THEME_KEY,
  PERSISTENT_UI_STORAGE_KEY,
} from '@/lib/types/persistentUiState';
import { removePersistentData } from '@/lib/utils/storePersistentData';
import { Sidebar } from '@/modules/navigation-sidebar/presentation/components/sidebar';
import SidebarClient, {
  type Item,
} from '@/modules/navigation-sidebar/presentation/components/SidebarClient';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  useParams: () => ({ locale: 'fi' }),
}));

const items: Item[] = [
  {
    name: 'Monsters',
    path: 'monsters',
    children: [{ name: 'Albedo', path: 'monsters/albedo' }],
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

describe('SidebarClient', () => {
  beforeEach(() => {
    resetPersistedUi();
    document.addEventListener('click', blockNavigation);
  });

  afterEach(() => {
    document.removeEventListener('click', blockNavigation);
    resetPersistedUi();
  });

  it('exports the interactive sidebar as its default', () => {
    expect(SidebarClient).toBe(Sidebar);
  });

  it('resolves to a renderable component through the dynamic import the shell uses', async () => {
    const loaded = await import(
      '@/modules/navigation-sidebar/presentation/components/SidebarClient'
    ).then((mod) => ({ default: mod.default }));
    const Loaded = loaded.default;

    render(
      <PersistentUiProvider initialExpandedPaths={[]}>
        <Loaded items={items} />
      </PersistentUiProvider>,
    );

    expect(screen.getByRole('link', { name: 'About' })).toHaveAttribute(
      'href',
      '/fi/library/about',
    );
  });

  it('renders the tree with folders collapsed', () => {
    render(
      <PersistentUiProvider initialExpandedPaths={[]}>
        <SidebarClient items={items} />
      </PersistentUiProvider>,
    );

    expect(screen.getByText('Monsters')).toBeInTheDocument();
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.queryByRole('link', { name: 'Albedo' })).toBeNull();
  });

  it('expands a folder on click and links its children under the active locale', async () => {
    const user = userEvent.setup();
    render(
      <PersistentUiProvider initialExpandedPaths={[]}>
        <SidebarClient items={items} />
      </PersistentUiProvider>,
    );

    await user.click(screen.getByText('Monsters'));

    expect(screen.getByRole('link', { name: 'Albedo' })).toHaveAttribute(
      'href',
      '/fi/library/monsters/albedo',
    );
  });

  it('forwards onNavigate to leaf links', async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    render(
      <PersistentUiProvider initialExpandedPaths={[]}>
        <SidebarClient items={items} onNavigate={onNavigate} />
      </PersistentUiProvider>,
    );

    await user.click(screen.getByRole('link', { name: 'About' }));

    expect(onNavigate).toHaveBeenCalledTimes(1);
  });
});
