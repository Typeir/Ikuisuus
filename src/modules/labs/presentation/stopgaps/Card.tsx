/**
 * @fileoverview Stopgap card grid and card until Arkhé ships them.
 *
 * @module modules/labs/presentation/stopgaps/Card
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { CSSProperties, ReactNode } from 'react';
import styles from './Card.module.scss';

/**
 * Props of a card grid.
 *
 * @property {ReactNode} children - Cards.
 */
export interface CardGridProps {
  children: ReactNode;
}

/**
 * Lays cards out in as many columns as fit.
 *
 * @param {CardGridProps} props - Cards.
 * @returns {JSX.Element} Grid.
 */
export const CardGrid = ({ children }: CardGridProps) => (
  <div className={styles.cols}>{children}</div>
);

/**
 * Props of a card.
 *
 * @property {ReactNode} children - Card body.
 * @property {string} [accent] - Css colour of the left rule.
 */
export interface CardProps {
  children: ReactNode;
  accent?: string;
}

/**
 * Renders one card, with a coloured left rule when an accent is given.
 *
 * @param {CardProps} props - Body and accent.
 * @returns {JSX.Element} Card.
 */
export const Card = ({ children, accent }: CardProps) => (
  <div
    className={accent ? styles.accent : styles.card}
    style={accent ? ({ '--card-accent': accent } as CSSProperties) : undefined}>
    {children}
  </div>
);
