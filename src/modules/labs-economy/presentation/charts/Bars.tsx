/**
 * @fileoverview Bar and stacked bar charts whose rows are written as child elements in the MDX.
 *
 * @module modules/labs-economy/presentation/charts/Bars
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { ReactNode } from 'react';
import {
  barsChart,
  type BarRow,
  type BarsInput,
} from '@/modules/labs-economy/domain/charts/bars';
import {
  stackChart,
  type StackInput,
  type StackPart,
  type StackRefInput,
  type StackRowInput,
} from '@/modules/labs-economy/domain/charts/stack';
import { Caption, Legend, Swatch } from '../blocks/Keys';
import { marks, pick } from './markers';
import { chartClass, SvgTree } from './SvgTree';

/**
 * Carries one bar of a bar chart.
 *
 * @param {BarRow} _props - Bar data.
 * @returns {null} Nothing.
 */
export const Bar = (_props: BarRow) => null;

/**
 * Props of a bar chart.
 *
 * @property {ReactNode} children - Bar elements.
 */
export interface BarsProps extends Omit<BarsInput, 'rows'> {
  children: ReactNode;
}

/**
 * Renders a bar chart from its bar elements.
 *
 * @param {BarsProps} props - Chart settings and bars.
 * @returns {JSX.Element} Chart.
 */
export const Bars = ({ children, ...input }: BarsProps) => (
  <div className={chartClass('chart bars')}>
    <SvgTree node={barsChart({ ...input, rows: marks(children, Bar) })} />
  </div>
);

/**
 * Carries one part of a stacked row.
 *
 * @param {StackPart} _props - Part data.
 * @returns {null} Nothing.
 */
export const Part = (_props: StackPart) => null;

/**
 * Carries one reference line of a stacked chart.
 *
 * @param {StackRefInput} _props - Line data.
 * @returns {null} Nothing.
 */
export const StackRef = (_props: StackRefInput) => null;

/**
 * Props of a stacked row element.
 *
 * @property {ReactNode} children - Part elements.
 */
export interface StackRowProps extends Omit<StackRowInput, 'parts'> {
  children: ReactNode;
}

/**
 * Carries one stacked row and its parts.
 *
 * @param {StackRowProps} _props - Row data.
 * @returns {null} Nothing.
 */
export const StackRow = (_props: StackRowProps) => null;

/**
 * Props of a stacked bar chart.
 *
 * @property {ReactNode} children - Swatches, references, rows and a caption.
 */
export interface StackProps extends Omit<StackInput, 'rows' | 'refs'> {
  children: ReactNode;
}

/**
 * Renders a stacked bar chart with its legend and caption.
 *
 * @param {StackProps} props - Chart settings and child elements.
 * @returns {JSX.Element} Figure.
 */
export const Stack = ({ children, ...input }: StackProps) => {
  const rows = marks(children, StackRow).map(({ children: parts, ...row }) => ({
    ...row,
    parts: marks(parts, Part),
  }));
  const swatches = pick(children, [Swatch]);
  return (
    <figure className={chartClass('chart stack')}>
      {swatches.length > 0 && <Legend>{swatches}</Legend>}
      <SvgTree
        node={stackChart({ ...input, rows, refs: marks(children, StackRef) })}
      />
      {pick(children, [Caption])}
    </figure>
  );
};
