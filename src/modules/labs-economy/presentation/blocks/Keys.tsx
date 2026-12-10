/**
 * @fileoverview Colour keys and captions of the atlas charts.
 *
 * @module modules/labs-economy/presentation/blocks/Keys
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { Children, type ReactNode } from 'react';
import {
  Legend as LegendRow,
  LegendItem,
} from '@/modules/labs/presentation/stopgaps/Legend';
import { paint } from '@/modules/labs-economy/domain/lib/palette';

/**
 * Props of an atlas legend.
 *
 * @property {ReactNode} children - Swatches.
 * @property {string} [for] - Colour mode the legend belongs to.
 * @property {boolean} [hidden] - Start hidden.
 */
export interface AtlasLegendProps {
  children: ReactNode;
  for?: string;
  hidden?: boolean;
}

/**
 * Renders a row of swatches, tagged with the colour mode it explains.
 *
 * @param {AtlasLegendProps} props - Swatches, mode and start state.
 * @returns {JSX.Element} Legend.
 */
export const Legend = ({ children, for: mode, hidden }: AtlasLegendProps) => (
  <LegendRow group={mode} hidden={hidden}>
    {spaced(children)}
  </LegendRow>
);

/**
 * Puts a space between items so their text does not run together.
 *
 * @param {ReactNode} children - Items.
 * @returns {ReactNode[]} Items with spaces between them.
 */
export function spaced(children: ReactNode): ReactNode[] {
  return Children.toArray(children).flatMap((c, i) => (i ? [' ', c] : [c]));
}

/**
 * Props of a swatch.
 *
 * @property {string} colour - Atlas colour name.
 * @property {boolean} [square] - Square swatch.
 * @property {ReactNode} children - Label.
 */
export interface SwatchProps {
  colour: string;
  square?: boolean;
  children: ReactNode;
}

/**
 * Renders one swatch in an atlas colour.
 *
 * @param {SwatchProps} props - Colour, shape and label.
 * @returns {JSX.Element} Legend item.
 */
export const Swatch = ({ colour, square, children }: SwatchProps) => (
  <LegendItem colour={paint(colour)} square={square}>
    {children}
  </LegendItem>
);

/**
 * Props of a chart caption.
 *
 * @property {ReactNode} children - Caption text.
 */
export interface CaptionProps {
  children: ReactNode;
}

/**
 * Renders the caption of a chart figure.
 *
 * @param {CaptionProps} props - Text.
 * @returns {JSX.Element} Figure caption.
 */
export const Caption = ({ children }: CaptionProps) => (
  <figcaption>{children}</figcaption>
);
