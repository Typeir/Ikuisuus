/**
 * @fileoverview Stopgap two-column definition list until Arkhé ships one.
 *
 * @module modules/labs/presentation/stopgaps/DefinitionList
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { ReactNode } from 'react';
import styles from './DefinitionList.module.scss';

/**
 * Props of a definition list.
 *
 * @property {ReactNode} children - Term and description elements.
 */
export interface DefinitionListProps {
  children: ReactNode;
}

/**
 * Renders terms beside their descriptions.
 *
 * @param {DefinitionListProps} props - Terms and descriptions.
 * @returns {JSX.Element} Definition list.
 */
export const DefinitionList = ({ children }: DefinitionListProps) => (
  <dl className={styles.kv}>{children}</dl>
);
