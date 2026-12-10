/**
 * @fileoverview Stopgap breadcrumb line until Arkhé ships one.
 *
 * @module modules/labs/presentation/stopgaps/Breadcrumb
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { ReactNode } from 'react';
import styles from './Breadcrumb.module.scss';

/**
 * Props of a breadcrumb line.
 *
 * @property {ReactNode} children - Links and separators as authored.
 */
export interface BreadcrumbProps {
  children: ReactNode;
}

/**
 * Renders the trail above a page title.
 *
 * @param {BreadcrumbProps} props - Trail.
 * @returns {JSX.Element} Breadcrumb paragraph.
 */
export const Breadcrumb = ({ children }: BreadcrumbProps) => (
  <p className={styles.crumbs}>{children}</p>
);
