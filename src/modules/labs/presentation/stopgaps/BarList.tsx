/**
 * @fileoverview Labelled horizontal bars with counts, until Arkhé ships a bar chart.
 *
 * @module modules/labs/presentation/stopgaps/BarList
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { ReactNode } from 'react';
import styles from './BarList.module.scss';

/**
 * One bar of a bar list.
 *
 * @interface BarRow
 * @property {string} key - Stable row key.
 * @property {ReactNode} label - Row label.
 * @property {number} width - Bar width in percent.
 * @property {ReactNode} value - Count shown after the bar.
 * @property {string} [colour] - Css colour of the bar.
 */
export interface BarRow {
  key: string;
  label: ReactNode;
  width: number;
  value: ReactNode;
  colour?: string;
}

/**
 * Props of a bar list.
 *
 * @property {readonly BarRow[]} rows - Bars in order.
 */
export interface BarListProps {
  rows: readonly BarRow[];
}

/**
 * Renders one row per bar with its label, bar and count.
 *
 * @param {BarListProps} props - Bars.
 * @returns {React.ReactElement} Bar list.
 */
export const BarList = ({ rows }: BarListProps): React.ReactElement => (
  <div className={styles.bars}>
    {rows.map((r) => (
      <div className={styles.row} key={r.key}>
        <span>{r.label}</span>
        <span
          className={styles.bar}
          style={{ width: `${r.width}%`, background: r.colour }}
        />
        <span className={styles.value}>{r.value}</span>
      </div>
    ))}
  </div>
);
