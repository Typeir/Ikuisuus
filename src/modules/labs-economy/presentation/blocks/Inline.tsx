/**
 * @fileoverview Inline text marks of the atlas, from faint notes to heat-shaded table cells.
 *
 * @module modules/labs-economy/presentation/blocks/Inline
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { tipAttrs } from '@arkhe/react';
import type { ReactNode } from 'react';
import { paint } from '@/modules/labs-economy/domain/lib/palette';
import styles from './blocks.module.scss';

/**
 * Props of an inline mark that only wraps its children.
 *
 * @property {ReactNode} children - Marked text.
 */
export interface MarkProps {
  children: ReactNode;
}

/**
 * Renders the usual price above a fuzzy band.
 *
 * @param {MarkProps} props - Price.
 * @returns {JSX.Element} Span.
 */
export const Usual = ({ children }: MarkProps) => (
  <span className={styles.usual}>{children}</span>
);

/**
 * Renders a gap in a trade's coverage.
 *
 * @param {MarkProps} props - Text.
 * @returns {JSX.Element} Span.
 */
export const Gap = ({ children }: MarkProps) => (
  <span className={styles.gap}>{children}</span>
);

/**
 * Renders a small rounded tag.
 *
 * @param {MarkProps} props - Text.
 * @returns {JSX.Element} Span.
 */
export const Pill = ({ children }: MarkProps) => (
  <span className={styles.pill}>{children}</span>
);

/**
 * Renders how a price is built.
 *
 * @param {MarkProps} props - Text.
 * @returns {JSX.Element} Span.
 */
export const How = ({ children }: MarkProps) => (
  <span className={styles.how}>{children}</span>
);

/**
 * Keeps its content on one line.
 *
 * @param {MarkProps} props - Content.
 * @returns {JSX.Element} Div.
 */
export const Nw = ({ children }: MarkProps) => (
  <div className={styles.nw}>{children}</div>
);

/**
 * Props of a coloured run.
 *
 * @property {string} colour - Atlas colour name.
 * @property {ReactNode} children - Text.
 */
export interface TintProps {
  colour: string;
  children: ReactNode;
}

/**
 * Renders text in an atlas colour.
 *
 * @param {TintProps} props - Colour and text.
 * @returns {JSX.Element} Coloured span.
 */
export const Tint = ({ colour, children }: TintProps) => (
  <span style={{ color: paint(colour) }}>{children}</span>
);

/**
 * Props of a price status mark.
 *
 * @property {string} kind - Status key, such as `no market`.
 * @property {ReactNode} children - Status label.
 */
export interface StatusProps {
  kind: string;
  children: ReactNode;
}

/** Atlas colour of each price status. */
const STATUS_COLOUR: Record<string, string> = {
  kept: 'kept',
  changed: 'changed',
  new: 'new',
  anchor: 'anchor',
  'no market': 'nomarket',
};

/**
 * Renders a price status as an outlined tag.
 *
 * @param {StatusProps} props - Status and label.
 * @returns {JSX.Element} Span.
 */
export const PriceStatus = ({ kind, children }: StatusProps) => (
  <span className={styles.status} style={{ color: paint(STATUS_COLOUR[kind]) }}>
    {children}
  </span>
);

/**
 * Props of a tooltip run.
 *
 * @property {string} text - Tooltip lines.
 * @property {ReactNode} children - Text that carries the tooltip.
 */
export interface TipProps {
  text: string;
  children: ReactNode;
}

/**
 * Gives its text a tooltip.
 *
 * @param {TipProps} props - Tooltip and text.
 * @returns {JSX.Element} Span.
 */
export const Tip = ({ text, children }: TipProps) => (
  <span {...tipAttrs(text)}>{children}</span>
);

/**
 * Props of a heat-shaded run.
 *
 * @property {string} colour - Atlas colour name.
 * @property {number} value - Multiplier, shaded 14 percent per doubling up to 70.
 * @property {ReactNode} children - Cell text.
 */
export interface HeatProps {
  colour: string;
  value: number;
  children: ReactNode;
}

/**
 * Returns the shading percent of a heat value.
 *
 * @param {number} value - Multiplier.
 * @returns {number} Percent of the colour mixed in.
 */
export function heatPercent(value: number): number {
  return Math.min(70, Math.log2(value) * 14);
}

/**
 * Shades its text by a multiplier, as the artifact's heat table does.
 *
 * @param {HeatProps} props - Colour, value and text.
 * @returns {JSX.Element} Span.
 */
export const Heat = ({ colour, value, children }: HeatProps) => (
  <span
    className={styles.heat}
    style={{
      background: `color-mix(in srgb, ${paint(colour)} ${heatPercent(value)}%, var(--color-transparent))`,
    }}>
    {children}
  </span>
);
