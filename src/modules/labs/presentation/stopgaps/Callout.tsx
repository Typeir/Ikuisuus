/**
 * @fileoverview Tagged side note for labs pages, until Arkhé ships a callout.
 *
 * @module modules/labs/presentation/stopgaps/Callout
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { ReactNode } from 'react';
import styles from './Callout.module.scss';

/**
 * Look of a callout.
 *
 * @typedef {'ruled' | 'draft' | 'flag' | 'note'} CalloutTone
 */
export type CalloutTone = 'ruled' | 'draft' | 'flag' | 'note';

/**
 * Props of a callout.
 *
 * @property {CalloutTone} tone - Look of the rule and tag.
 * @property {ReactNode} [tag] - Small caps tag before the text.
 * @property {ReactNode} children - Callout text.
 */
export interface CalloutProps {
  tone: CalloutTone;
  tag?: ReactNode;
  children: ReactNode;
}

/**
 * Renders a side note with a coloured left rule and an optional tag.
 *
 * @param {CalloutProps} props - Tone, tag and text.
 * @returns {React.ReactElement} Callout.
 */
export const Callout = ({
  tone,
  tag,
  children,
}: CalloutProps): React.ReactElement => (
  <div className={`${styles.callout} ${styles[tone]}`}>
    {tag ? <b className={styles.tag}>{tag}</b> : null}
    {children}
  </div>
);
