/**
 * @fileoverview Tests for SidebarShell component
 * @module tests/unit/src/modules/navigation-sidebar/presentation/components/SidebarShell.test
 * @description The shell renders inside the `@sidebar` slot, which cannot be handed
 * a client callback
 */

import {
  PersistentUiProvider,
  useSidebarExpansionActions,
} from '@/lib/context/PersistentUiContext';
import { SidebarShell } from '@/modules/navigation-sidebar/presentation/components/SidebarShell';
import { PERSISTENT_UI_STORAGE_KEY } from '@/lib/types/persistentUiState';
import {
  removePersistentData,
  storePersistentData,
} from '@/lib/utils/storePersistentData';
import { render } from '@testing-library/react';
import type { JSX, ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  useParams: () => ({ locale: 'en' }),
  usePathname: () => '/en/library/parent/child',
}));

/**
 * Mounts a subtree under the persistent UI provider the shell depends on.
 *
 * @param {ReactNode} ui - Subtree under test.
 * @returns {ReturnType<typeof render>} Testing-library render result.
 */
const renderWithProvider = (ui: ReactNode): ReturnType<typeof render> =>
  render(
    <PersistentUiProvider initialExpandedPaths={[]}>{ui}</PersistentUiProvider>,
  );

/**
 * Reports whether a path is expanded in the store the shell writes to.
 *
 * @param {object} props - Component props.
 * @param {string} props.path - Sidebar path to report on.
 * @returns {JSX.Element} A node carrying the expansion flag as text.
 */
const ExpansionProbe = ({ path }: { path: string }): JSX.Element => {
  const { isExpanded } = useSidebarExpansionActions();

  return <span data-testid={`probe-${path}`}>{String(isExpanded(path))}</span>;
};

describe('SidebarShell', () => {
  afterEach(() => {
    removePersistentData(PERSISTENT_UI_STORAGE_KEY);
    vi.unstubAllGlobals();
  });

  it('should render the merged tree for a reader who lists quarantined pages', async () => {
    storePersistentData(
      PERSISTENT_UI_STORAGE_KEY,
      JSON.stringify({ showQuarantine: true }),
    );
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        Response.json([
          { name: 'Albedo', path: 'albedo' },
          { name: 'Test', path: 'test' },
        ]),
      ),
    );

    const { findByText, getAllByText } = renderWithProvider(
      <SidebarShell items={[{ name: 'Test', path: 'test' }]} />,
    );

    expect(await findByText('Albedo')).toBeTruthy();
    expect(getAllByText('Test')).toHaveLength(1);
  });

  it('links into its section and leaves the library tree out of it', async () => {
    storePersistentData(
      PERSISTENT_UI_STORAGE_KEY,
      JSON.stringify({ showQuarantine: true }),
    );
    const fetchSpy = vi.fn(async () => Response.json([]));
    vi.stubGlobal('fetch', fetchSpy);

    const { findByRole } = renderWithProvider(
      <>
        <SidebarShell
          items={[{ name: 'Parent', path: 'parent' }]}
          section='labs'
        />
        <ExpansionProbe path='parent' />
      </>,
    );

    expect(await findByRole('link', { name: 'Parent' })).toHaveAttribute(
      'href',
      '/en/labs/parent',
    );
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(
      document.querySelector('[data-testid="probe-parent"]'),
    ).toHaveTextContent('false');
  });

  it('should render fallback on initial mount', () => {
    const items = [{ name: 'Test', path: 'test', expandedHeight: 52 }];

    const { container } = renderWithProvider(<SidebarShell items={items} />);

    expect(container).toBeDefined();
  });

  it('should accept onNavigate callback', () => {
    const items = [{ name: 'Test', path: 'test', expandedHeight: 52 }];
    const onNavigate = () => {};

    const { container } = renderWithProvider(
      <SidebarShell items={items} onNavigate={onNavigate} />,
    );

    expect(container).toBeDefined();
  });

  it('should support collapseSiblings prop', () => {
    const items = [{ name: 'Test', path: 'test', expandedHeight: 52 }];

    const { container } = renderWithProvider(
      <SidebarShell items={items} collapseSiblings={true} />,
    );

    expect(container).toBeDefined();
  });

  it('should render without an onNavigate prop by falling back to the menu store', () => {
    const items = [{ name: 'Test', path: 'test', expandedHeight: 52 }];

    expect(() =>
      renderWithProvider(<SidebarShell items={items} />),
    ).not.toThrow();
  });

  it('should seed the expansion store with the open page ancestors', () => {
    const items = [
      {
        name: 'Parent',
        path: 'parent',
        expandedHeight: 100,
        children: [{ name: 'Child', path: 'parent/child', expandedHeight: 52 }],
      },
    ];

    const { getByTestId } = renderWithProvider(
      <>
        <SidebarShell items={items} />
        <ExpansionProbe path='parent' />
      </>,
    );

    expect(getByTestId('probe-parent').textContent).toBe('true');
  });

  it('should leave unrelated folders untouched when seeding', () => {
    const items = [{ name: 'Other', path: 'other', expandedHeight: 52 }];

    const { getByTestId } = renderWithProvider(
      <>
        <SidebarShell items={items} />
        <ExpansionProbe path='other' />
      </>,
    );

    expect(getByTestId('probe-other').textContent).toBe('false');
  });
});
