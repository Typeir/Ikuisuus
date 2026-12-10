/**
 * @fileoverview Price strip and price map charts whose items are written as child elements in the MDX.
 *
 * @module modules/labs-economy/presentation/charts/Strip
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { ReactNode } from 'react';
import {
  priceMapChart,
  type MapCounter,
  type PriceMapInput,
} from '@/modules/labs-economy/domain/charts/priceMap';
import {
  stripChart,
  type GpMark,
  type StripDot,
  type StripInput,
} from '@/modules/labs-economy/domain/charts/strip';
import { marks } from './markers';
import { chartClass, SvgTree } from './SvgTree';

/**
 * Carries one item of a price strip.
 *
 * @param {StripDot} _props - Item data.
 * @returns {null} Nothing.
 */
export const Dot = (_props: StripDot) => null;

/**
 * Carries one vertical mark of a price strip.
 *
 * @param {GpMark} _props - Mark data.
 * @returns {null} Nothing.
 */
export const StripMark = (_props: GpMark) => null;

/**
 * Props of a price strip.
 *
 * @property {ReactNode} children - Mark and dot elements.
 */
export interface StripProps extends Omit<StripInput, 'items' | 'marks'> {
  children: ReactNode;
}

/**
 * Renders a price strip from its dot elements.
 *
 * @param {StripProps} props - Strip settings and elements.
 * @returns {JSX.Element} Chart.
 */
export const Strip = ({ children, ...input }: StripProps) => (
  <div className={chartClass('chart strip')}>
    <SvgTree
      node={stripChart({
        ...input,
        items: marks(children, Dot),
        marks: marks(children, StripMark),
      })}
    />
  </div>
);

/**
 * Carries one counter of the price map.
 *
 * @param {MapCounter} _props - Counter data.
 * @returns {null} Nothing.
 */
export const Counter = (_props: MapCounter) => null;

/**
 * Carries one vertical mark of the price map.
 *
 * @param {GpMark} _props - Mark data.
 * @returns {null} Nothing.
 */
export const MapMark = (_props: GpMark) => null;

/**
 * Props of the price map.
 *
 * @property {ReactNode} children - Mark and counter elements.
 */
export interface PriceMapProps extends Omit<PriceMapInput, 'items' | 'marks'> {
  children: ReactNode;
}

/**
 * Renders the counting board from its counter elements.
 *
 * @param {PriceMapProps} props - Rows, width and elements.
 * @returns {JSX.Element} Chart.
 */
export const PriceMap = ({ children, ...input }: PriceMapProps) => (
  <div className={chartClass('chart pricemap-wrap')}>
    <SvgTree
      node={priceMapChart({
        ...input,
        items: marks(children, Counter),
        marks: marks(children, MapMark),
      })}
    />
  </div>
);
