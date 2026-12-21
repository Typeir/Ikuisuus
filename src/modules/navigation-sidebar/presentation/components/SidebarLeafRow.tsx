/**
 * @fileoverview Leaf row for virtualized sidebar lists
 * @description Renders the link-only markup of a leaf item with none of the
 * folder machinery in `SidebarItem` — no context subscription
 *
 * @module modules/navigation-sidebar/presentation/components/SidebarLeafRow
 * @author Typeir
 * @version 1.0.0
 * @since 2026-08-28
 */
'use client';

import { LazyPrefetchLink } from '@/lib/components/lazyPrefetchLink';
import { cn } from '@/lib/utils/classNameMerge';
import type { LayoutItem } from '@/modules/navigation-sidebar/domain/types';
import type { JSX } from 'react';
import { memo } from 'react';
import styles from './sidebar.module.scss';
import { useSidebarSection } from './SidebarSection';

/**
 * Props for SidebarLeafRow.
 *
 * @interface SidebarLeafRowProps
 * @property {LayoutItem} item - Leaf item to render.
 * @property {string} locale - Active locale segment for the link href.
 * @property {() => void} [onNavigate] - Navigation callback.
 */
export interface SidebarLeafRowProps {
  item: LayoutItem;
  locale: string;
  onNavigate?: () => void;
}

/**
 * Memoized leaf row.
 *
 * @param {SidebarLeafRowProps} props - Component props.
 * @returns {JSX.Element} A list item wrapping a prefetch-on-hover link.
 */
export const SidebarLeafRow = memo(function SidebarLeafRow({
  item,
  locale,
  onNavigate,
}: SidebarLeafRowProps): JSX.Element {
  const section = useSidebarSection();
  return (
    <li className={cn(styles.leaf, styles.leafFade)}>
      <LazyPrefetchLink
        href={`/${locale}/${section}/${item.path}`}
        onClick={onNavigate}
        title={item.name}
        className={styles['link-item']}>
        {item.name}
      </LazyPrefetchLink>
    </li>
  );
});
