/**
 * @fileoverview Stopgap colour legend until Arkhé ships one.
 *
 * @module modules/labs/presentation/stopgaps/Legend
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { ReactNode } from 'react';
import styles from './Legend.module.scss';

/**
 * Props of a legend.
 *
 * @property {ReactNode} children - Legend items.
 * @property {string} [group] - Value of `data-for`, which a switch reads to show one legend of several.
 * @property {boolean} [hidden] - Start hidden.
 */
export interface LegendProps {
  children: ReactNode;
  group?: string;
  hidden?: boolean;
}

/**
 * Renders a row of legend items.
 *
 * @param {LegendProps} props - Items, group and start state.
 * @returns {JSX.Element} Legend.
 */
export const Legend = ({ children, group, hidden }: LegendProps) => (
  <div className={styles.legend} data-for={group} hidden={hidden}>
    {children}
  </div>
);

/**
 * Props of one legend item.
 *
 * @property {string} colour - Css colour of the swatch.
 * @property {boolean} [square] - Square swatch instead of a dot.
 * @property {ReactNode} children - Item label.
 */
export interface LegendItemProps {
  colour: string;
  square?: boolean;
  children: ReactNode;
}

/**
 * Renders one swatch and its label.
 *
 * @param {LegendItemProps} props - Colour, shape and label.
 * @returns {JSX.Element} Legend item.
 */
export const LegendItem = ({ colour, square, children }: LegendItemProps) => (
  <span>
    <i
      className={square ? `${styles.swatch} ${styles.square}` : styles.swatch}
      style={{ background: colour }}
    />
    {children}
  </span>
);
