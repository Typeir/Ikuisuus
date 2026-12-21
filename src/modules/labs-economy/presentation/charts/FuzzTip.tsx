/**
 * @fileoverview Inline mark that opens a rich tooltip of a fuzzy value, shared by every fuzzy print.
 *
 * @module modules/labs-economy/presentation/charts/FuzzTip
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-20
 */

import { RichTip, richTipAttrs } from '@arkhe/react';
import { useId, type ReactNode } from 'react';
import styles from './charts.module.scss';

/**
 * Props of a fuzzy mark.
 *
 * @property {string} name - Name shown first in the tooltip.
 * @property {string} label - Accessible label of the mark.
 * @property {ReactNode} mark - What is printed inline.
 * @property {ReactNode} children - Full render inside the tooltip.
 * @property {ReactNode} [sub] - Note under the name.
 * @property {ReactNode} [foot] - Note under the full render.
 * @property {boolean} [text] - Whether the mark is text and not a drawing.
 */
export interface FuzzTipProps {
  name: string;
  label: string;
  mark: ReactNode;
  children: ReactNode;
  sub?: ReactNode;
  foot?: ReactNode;
  text?: boolean;
}

/**
 * Renders an inline mark with its name, notes and full render in a rich tooltip.
 *
 * @param {FuzzTipProps} props - Name, label, mark, notes and full render.
 * @returns {JSX.Element} Fuzzy mark.
 */
export const FuzzTip = ({
  name,
  label,
  mark,
  children,
  sub,
  foot,
  text = false,
}: FuzzTipProps) => {
  const tipId = useId();
  return (
    <span
      className={text ? `${styles.fuzz} ${styles['fuzz-text']}` : styles.fuzz}
      tabIndex={0}
      data-fuzz=''
      {...richTipAttrs(tipId)}
      aria-label={label}>
      {mark}
      <RichTip id={tipId} inline>
        <b>{name}</b>
        {sub && <div className={styles['fz-sub']}>{sub}</div>}
        {children}
        {foot && <div className={styles['fz-sub']}>{foot}</div>}
      </RichTip>
    </span>
  );
};
