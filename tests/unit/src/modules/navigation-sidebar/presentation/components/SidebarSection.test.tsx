/**
 * @fileoverview Unit tests for the sidebar section context.
 * @module tests/unit/src/modules/navigation-sidebar/presentation/components/SidebarSection.test
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-10
 */

import {
  SidebarSectionProvider,
  useSidebarSection,
} from '@/modules/navigation-sidebar/presentation/components/SidebarSection';
import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';

describe('useSidebarSection', () => {
  it('is the library when no tree sets a section', () => {
    expect(renderHook(() => useSidebarSection()).result.current).toBe(
      'library',
    );
  });

  it('is the section of the enclosing provider', () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <SidebarSectionProvider value='labs'>{children}</SidebarSectionProvider>
    );

    expect(
      renderHook(() => useSidebarSection(), { wrapper }).result.current,
    ).toBe('labs');
  });
});
