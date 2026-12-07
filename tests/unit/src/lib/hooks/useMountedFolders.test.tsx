/**
 * @fileoverview Tests for reading the mounted folders from the preference.
 * @module tests/unit/src/lib/hooks/useMountedFolders.test
 */

import {
  PersistentUiProvider,
  useDisplayPrefsActions,
} from '@/lib/context/PersistentUiContext';
import { PERSISTENT_UI_STORAGE_KEY } from '@/lib/types/persistentUiState';
import { removePersistentData } from '@/lib/utils/storePersistentData';
import { useMountedFolders } from '@/lib/hooks/useMountedFolders';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';

const wrapper = ({ children }: { children: ReactNode }) => (
  <PersistentUiProvider initialExpandedPaths={[]}>
    {children}
  </PersistentUiProvider>
);

describe('useMountedFolders', () => {
  beforeEach(() => {
    removePersistentData(PERSISTENT_UI_STORAGE_KEY);
  });

  it('mounts nothing until the reader asks for it', () => {
    const { result } = renderHook(() => useMountedFolders(), { wrapper });

    expect(result.current).toEqual([]);
  });

  it('follows the quarantine preference', () => {
    const { result } = renderHook(
      () => ({ mounts: useMountedFolders(), actions: useDisplayPrefsActions() }),
      { wrapper },
    );

    act(() => result.current.actions.setShowQuarantine(true));
    expect(result.current.mounts).toEqual(['quarantine']);

    act(() => result.current.actions.setShowQuarantine(false));
    expect(result.current.mounts).toEqual([]);
  });
});
