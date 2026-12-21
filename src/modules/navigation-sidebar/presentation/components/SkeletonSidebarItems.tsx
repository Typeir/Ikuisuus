/**
 * @fileoverview Skeleton loading component for sidebar items
 * @module modules/navigation-sidebar/presentation/components/SkeletonSidebarItems
 * @author Typeir
 * @version 1.0.0
 * @since 2026-05-04
 */
'use client';

import type { JSX } from 'react';
import sk from '@/lib/components/skeleton/skeleton.module.scss';
import { cn } from '@/lib/utils/classNameMerge';
import styles from './sidebar.module.scss';

/**
 * Props for SkeletonSidebarItems component
 *
 * @interface SkeletonSidebarItemsProps
 * @property {number} [childCount=5] - Number of skeleton rows to render
 */
interface SkeletonSidebarItemsProps {
  childCount?: number;
}

/**
 * Renders skeleton placeholder items for loading state
 *
 * @component
 * @param {SkeletonSidebarItemsProps} props - Component props
 * @param {number} [props.childCount=5] - Number of skeleton rows to display (capped at 20)
 * @returns {JSX.Element} List of skeleton items
 */
export function SkeletonSidebarItems({
  childCount = 5,
}: SkeletonSidebarItemsProps): JSX.Element {
  const count = Math.min(childCount, 20);

  /**
   * CSS custom properties for the skeleton bar color and resting alpha.
   */
  const matterStyle = {
    '--skeleton-matter': 'var(--color-primary)',
    '--skeleton-rest-alpha': '45%',
  } as React.CSSProperties;

  return (
    <ul style={matterStyle}>
      {Array.from({ length: count }).map((_, i) => (
        <li key={i} className={styles.leaf}>
          <span
            className={cn(sk.skeleton, sk.text)}
            style={{
              width: `${40 + ((i * 17) % 40)}%`,
              marginBottom: 0,
            }}
          />
        </li>
      ))}
    </ul>
  );
}
