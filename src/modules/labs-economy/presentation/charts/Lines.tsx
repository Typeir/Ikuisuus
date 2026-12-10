/**
 * @fileoverview Scatter, ladder and dumbbell charts whose series are written as child elements in the MDX.
 *
 * @module modules/labs-economy/presentation/charts/Lines
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { ReactNode } from 'react';
import {
  dumbbellChart,
  type DumbbellInput,
  type DumbbellPair,
} from '@/modules/labs-economy/domain/charts/dumbbell';
import {
  ladderChart,
  type LadderBandInput,
  type LadderInput,
  type LadderLineInput,
} from '@/modules/labs-economy/domain/charts/ladder';
import {
  scatterChart,
  type ScatterInput,
  type ScatterPoint,
  type ScatterSeries,
} from '@/modules/labs-economy/domain/charts/scatter';
import type { GpMark } from '@/modules/labs-economy/domain/charts/strip';
import { paint } from '@/modules/labs-economy/domain/lib/palette';
import { LegendItem } from '@/modules/labs/presentation/stopgaps/Legend';
import { Caption, Legend } from '../blocks/Keys';
import { marks, pick } from './markers';
import { chartClass, SvgTree } from './SvgTree';

/**
 * Carries one scatter point.
 *
 * @param {ScatterPoint} _props - Point data.
 * @returns {null} Nothing.
 */
export const Point = (_props: ScatterPoint) => null;

/**
 * Carries one y = kx reference line.
 *
 * @param {{ k: number; label: string }} _props - Line data.
 * @returns {null} Nothing.
 */
export const ScatterRef = (_props: { k: number; label: string }) => null;

/**
 * Props of a series element.
 *
 * @property {ReactNode} children - Point elements.
 */
export interface SeriesProps extends Omit<ScatterSeries, 'points'> {
  children: ReactNode;
}

/**
 * Carries one series and its points.
 *
 * @param {SeriesProps} _props - Series data.
 * @returns {null} Nothing.
 */
export const Series = (_props: SeriesProps) => null;

/**
 * Props of a scatter.
 *
 * @property {ReactNode} children - Reference and series elements.
 */
export interface ScatterProps extends Omit<ScatterInput, 'series' | 'refs'> {
  children: ReactNode;
}

/**
 * Renders a log-log scatter from its series elements.
 *
 * @param {ScatterProps} props - Chart settings and elements.
 * @returns {JSX.Element} Chart.
 */
export const Scatter = ({ children, ...input }: ScatterProps) => {
  const series = marks(children, Series).map(({ children: pts, ...s }) => ({
    ...s,
    points: marks(pts, Point),
  }));
  return (
    <div className={chartClass('chart scatter')}>
      <SvgTree
        node={scatterChart({
          ...input,
          series,
          refs: marks(children, ScatterRef),
        })}
      />
    </div>
  );
};

/**
 * Carries one line of a ladder.
 *
 * @param {LadderLineInput} _props - Line data.
 * @returns {null} Nothing.
 */
export const LadderLine = (_props: LadderLineInput) => null;

/**
 * Carries one shaded band of a ladder.
 *
 * @param {LadderBandInput} _props - Band data.
 * @returns {null} Nothing.
 */
export const LadderBand = (_props: LadderBandInput) => null;

/**
 * Props of a ladder.
 *
 * @property {ReactNode} children - Band and line elements.
 */
export interface LadderProps extends Omit<LadderInput, 'lines' | 'bands'> {
  children: ReactNode;
}

/**
 * Renders a ladder from its line elements.
 *
 * @param {LadderProps} props - Chart settings and elements.
 * @returns {JSX.Element} Chart.
 */
export const Ladder = ({ children, ...input }: LadderProps) => (
  <div className={chartClass('chart ladder')}>
    <SvgTree
      node={ladderChart({
        ...input,
        lines: marks(children, LadderLine),
        bands: marks(children, LadderBand),
      })}
    />
  </div>
);

/**
 * Carries one row of a dumbbell chart.
 *
 * @param {DumbbellPair} _props - Row data.
 * @returns {null} Nothing.
 */
export const Pair = (_props: DumbbellPair) => null;

/**
 * Carries one vertical mark of a dumbbell chart.
 *
 * @param {GpMark} _props - Mark data.
 * @returns {null} Nothing.
 */
export const DumbbellMark = (_props: GpMark) => null;

/**
 * Props of a dumbbell chart.
 *
 * @property {ReactNode} children - Mark, pair and caption elements.
 */
export interface DumbbellProps extends Omit<DumbbellInput, 'rows' | 'marks'> {
  children: ReactNode;
}

/**
 * Renders a dumbbell chart with its two-value legend and caption.
 *
 * @param {DumbbellProps} props - Chart settings and elements.
 * @returns {JSX.Element} Figure.
 */
export const Dumbbell = ({ children, ...input }: DumbbellProps) => (
  <figure className={chartClass('chart dumbbell')}>
    <Legend>
      <LegendItem colour={paint(input.aColour ?? 'ink-3')}>
        {input.aLabel}
      </LegendItem>
      <LegendItem colour={paint(input.bColour ?? 'copper')}>
        {input.bLabel}
      </LegendItem>
    </Legend>
    <SvgTree
      node={dumbbellChart({
        ...input,
        rows: marks(children, Pair),
        marks: marks(children, DumbbellMark),
      })}
    />
    {pick(children, [Caption])}
  </figure>
);
