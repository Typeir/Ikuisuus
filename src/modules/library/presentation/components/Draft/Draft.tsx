/**
 * @fileoverview Marks text an agent wrote in a content page until the author accepts it.
 * @module modules/library/presentation/components/Draft/Draft
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-25
 */

import React, { type ReactNode } from 'react';
import styles from './Draft.module.scss';

/**
 * Props for {@link Draft}.
 *
 * @interface DraftProps
 * @property {string} source - The ruling the text comes from
 * @property {ReactNode} [children] - The authored text
 */
export interface DraftProps {
  source: string;
  children?: ReactNode;
}

/**
 * Wraps authored text and names its source.
 *
 * @param {DraftProps} props - The source and the text
 * @param {string} props.source - The ruling the text comes from
 * @param {ReactNode} [props.children] - The authored text
 * @returns {JSX.Element} The marked text
 * @example
 * <Draft source="states-rework-brief §3">Slowed (N) takes N action points from your turn.</Draft>
 */
export const Draft: React.FC<DraftProps> = ({ source, children }) => (
  <span className={styles.draft} data-draft-source={source} title={source}>
    {children}
  </span>
);

export default Draft;
