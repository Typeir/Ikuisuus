/**
 * @fileoverview Tests for choosing between the prerendered and the merged tree.
 * @module tests/unit/src/modules/navigation-sidebar/application/hooks/useNavigationTree.test
 */

import {
  PersistentUiProvider,
  useDisplayPrefsActions,
} from '@/lib/context/PersistentUiContext';
import { fetcher } from '@/lib/fetch/fetcher';
import { PERSISTENT_UI_STORAGE_KEY } from '@/lib/types/persistentUiState';
import { removePersistentData } from '@/lib/utils/storePersistentData';
import { useNavigationTree } from '@/modules/navigation-sidebar/application/hooks/useNavigationTree';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { SWRConfig } from 'swr';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/fetch/fetcher', () => ({ fetcher: vi.fn() }));

const mockFetcher = vi.mocked(fetcher);
const prerendered = [{ name: 'Spells', path: 'spells' }];
const merged = [{ name: 'Monsters', path: 'monsters' }, ...prerendered];

const wrapper = ({ children }: { children: ReactNode }) => (
  <SWRConfig value={{ provider: () => new Map(), shouldRetryOnError: false }}>
    <PersistentUiProvider initialExpandedPaths={[]}>
      {children}
    </PersistentUiProvider>
  </SWRConfig>
);

/** Renders the hook beside the actions that change its preference. */
function renderTree() {
  return renderHook(
    () => ({
      tree: useNavigationTree(prerendered, 'en'),
      actions: useDisplayPrefsActions(),
    }),
    { wrapper },
  );
}

describe('useNavigationTree', () => {
  beforeEach(() => {
    removePersistentData(PERSISTENT_UI_STORAGE_KEY);
    mockFetcher.mockReset();
  });

  it('renders the prerendered tree without a request by default', () => {
    const { result } = renderTree();

    expect(result.current.tree.items).toBe(prerendered);
    expect(mockFetcher).not.toHaveBeenCalled();
  });

  it('swaps to the merged tree under a new id, and back', async () => {
    mockFetcher.mockResolvedValue(merged);
    const { result } = renderTree();
    const prerenderedId = result.current.tree.id;

    act(() => result.current.actions.setShowQuarantine(true));
    await waitFor(() => expect(result.current.tree.items).toEqual(merged));

    expect(mockFetcher).toHaveBeenCalledWith(
      '/api/content/walk?locale=en&path=&mount=quarantine',
    );
    expect(result.current.tree.id).not.toBe(prerenderedId);

    act(() => result.current.actions.setShowQuarantine(false));
    expect(result.current.tree).toEqual({
      id: prerenderedId,
      items: prerendered,
    });
  });

  it('keeps the prerendered tree when the request fails', async () => {
    mockFetcher.mockRejectedValue(new Error('offline'));
    const { result } = renderTree();

    await act(async () => result.current.actions.setShowQuarantine(true));

    expect(mockFetcher).toHaveBeenCalledTimes(1);
    expect(result.current.tree.items).toBe(prerendered);
  });
});
