/**
 * @fileoverview Block-level text marks of the atlas, from the lede to the sources list.
 *
 * @module modules/labs-economy/presentation/blocks/Notes
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { ReactNode } from 'react';
import { Card, CardGrid } from '@/modules/labs/presentation/stopgaps/Card';
import { DefinitionList } from '@/modules/labs/presentation/stopgaps/DefinitionList';
import { paint } from '@/modules/labs-economy/domain/lib/palette';
import styles from './blocks.module.scss';

/**
 * Props of a block that only wraps its children.
 *
 * @property {ReactNode} children - Block content.
 */
export interface BlockProps {
  children: ReactNode;
}

/**
 * Renders the source list, whose items carry anchor ids.
 *
 * @param {BlockProps} props - List items.
 * @returns {JSX.Element} List.
 */
export const Sources = ({ children }: BlockProps) => (
  <ul className={styles.sources}>{children}</ul>
);

/**
 * Renders terms beside their values.
 *
 * @param {BlockProps} props - Term and value elements.
 * @returns {JSX.Element} Definition list.
 */
export const Kv = ({ children }: BlockProps) => (
  <DefinitionList>{children}</DefinitionList>
);

/**
 * Lays cards out in columns.
 *
 * @param {BlockProps} props - Cards.
 * @returns {JSX.Element} Grid.
 */
export const Cards = ({ children }: BlockProps) => (
  <CardGrid>{children}</CardGrid>
);

/**
 * Renders one card of a card grid.
 *
 * @param {BlockProps} props - Card body.
 * @returns {JSX.Element} Card.
 */
export const AtlasCard = ({ children }: BlockProps) => <Card>{children}</Card>;

/**
 * Stacks the rung cards of a trade.
 *
 * @param {BlockProps} props - Rungs.
 * @returns {JSX.Element} Rung stack.
 */
export const Rungs = ({ children }: BlockProps) => (
  <div className={styles.rungs}>{children}</div>
);

/**
 * Props of a rung card.
 *
 * @property {string} colour - Atlas colour of the rung.
 * @property {ReactNode} children - Rung body.
 */
export interface RungProps {
  colour: string;
  children: ReactNode;
}

/**
 * Renders one rung of a trade with its colour rule.
 *
 * @param {RungProps} props - Colour and body.
 * @returns {JSX.Element} Card.
 */
export const Rung = ({ colour, children }: RungProps) => (
  <Card accent={paint(colour)}>{children}</Card>
);
