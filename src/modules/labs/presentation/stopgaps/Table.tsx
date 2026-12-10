/**
 * @fileoverview Stopgap static table until Arkhé ships its stateless `Table`.
 *
 * @module modules/labs/presentation/stopgaps/Table
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { ComponentProps } from 'react';
import styles from './Table.module.scss';

/**
 * Class of a right-aligned numeric cell or heading inside a `Table`.
 *
 * @constant NUM_CELL
 * @type {string}
 */
export const NUM_CELL: string = styles.num;

/**
 * Props of a static table.
 *
 * @typedef {ComponentProps<'table'>} TableProps
 */
export type TableProps = ComponentProps<'table'>;

/**
 * Renders a table in a box that scrolls sideways when the table is wider than the page.
 *
 * @param {TableProps} props - Table attributes and sections.
 * @returns {JSX.Element} Scroll box with the table.
 */
export const Table = ({ children, ...rest }: TableProps) => (
  <div className={styles.wrap} tabIndex={0}>
    <table {...rest}>{children}</table>
  </div>
);
