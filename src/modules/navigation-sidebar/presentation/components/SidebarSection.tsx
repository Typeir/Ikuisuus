/**
 * @fileoverview Route section a sidebar tree links into, shared with every item below it.
 * @module modules/navigation-sidebar/presentation/components/SidebarSection
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-10
 */

'use client';

import { LIBRARY_SECTION } from '@/modules/navigation-sidebar/domain/constants';
import { createContext, useContext } from 'react';

/**
 * Section of the tree being rendered; the library when no tree sets one.
 *
 * @type {React.Context<string>}
 */
const SidebarSectionContext = createContext<string>(LIBRARY_SECTION);

/**
 * Sets the section for the items below it.
 *
 * @type {React.Provider<string>}
 */
export const SidebarSectionProvider = SidebarSectionContext.Provider;

/**
 * Reads the section of the enclosing tree.
 *
 * @returns {string} Route segment after the locale, e.g. `library`
 */
export function useSidebarSection(): string {
  return useContext(SidebarSectionContext);
}
