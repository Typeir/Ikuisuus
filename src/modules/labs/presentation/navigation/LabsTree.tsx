/**
 * @fileoverview Labs navigation tree, rendered into the slot the layout shell keeps for it.
 *
 * @module modules/labs/presentation/navigation/LabsTree
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-10
 */

'use client';

import { useMounted } from '@/lib/hooks/useMounted';
import {
  LABS_SECTION,
  LABS_TREE_SLOT_ID,
} from '@/modules/labs/domain/labsTree';
import { SidebarShell, type Item } from '@/modules/navigation-sidebar';
import { createPortal } from 'react-dom';

/**
 * Props of the labs tree.
 *
 * @property {Item[]} items - Root items, built on the server for a signed-in admin.
 */
export interface LabsTreeProps {
  items: Item[];
}

/**
 * Renders the site sidebar over the labs pages, inside the shell's slot.
 *
 * @param {LabsTreeProps} props - Root items.
 * @returns {React.ReactPortal | null} Tree in the slot; nothing before mount or without a slot.
 */
export const LabsTree = ({ items }: LabsTreeProps) => {
  const mounted = useMounted();
  const slot = mounted ? document.getElementById(LABS_TREE_SLOT_ID) : null;
  return slot
    ? createPortal(
        <SidebarShell items={items} section={LABS_SECTION} collapseSiblings />,
        slot,
      )
    : null;
};
