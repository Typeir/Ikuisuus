/**
 * @fileoverview Stopgap previous and next pager until Arkhé ships pagination.
 *
 * @module modules/labs/presentation/stopgaps/Pager
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { ReactNode } from 'react';
import styles from './Pager.module.scss';

/**
 * Props of a pager.
 *
 * @property {string} label - Accessible name of the navigation.
 * @property {ReactNode} children - Links in order.
 */
export interface PagerProps {
  label: string;
  children: ReactNode;
}

/**
 * Renders a row of sibling page links.
 *
 * @param {PagerProps} props - Name and links.
 * @returns {JSX.Element} Navigation.
 */
export const Pager = ({ label, children }: PagerProps) => (
  <nav className={styles.pager} aria-label={label}>
    {children}
  </nav>
);
