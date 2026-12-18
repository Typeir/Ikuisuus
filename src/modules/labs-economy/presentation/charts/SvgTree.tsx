/**
 * @fileoverview Renders an atlas svg tree, mapping class names through the chart stylesheet and tooltips to Arkhé tip attributes.
 *
 * @module modules/labs-economy/presentation/charts/SvgTree
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { tipAttrs } from '@arkhe/react';
import { createElement, type ReactNode } from 'react';
import type {
  SvgNode,
  SvgValue,
} from '@/modules/labs-economy/domain/charts/svgTree';
import { MoneyText } from '../money/Money';
import styles from './charts.module.scss';

/** React spelling of the svg attributes the charts write in kebab case. */
const REACT_NAMES: Record<string, string> = {
  'text-anchor': 'textAnchor',
  'stroke-width': 'strokeWidth',
  'stroke-dasharray': 'strokeDasharray',
  'font-size': 'fontSize',
};

/**
 * Maps space-separated chart class names to stylesheet class names.
 *
 * @param {SvgValue} value - Class attribute.
 * @returns {string | undefined} Class names, none when empty.
 */
export function chartClass(value: SvgValue): string | undefined {
  const names = String(value ?? '')
    .split(' ')
    .filter(Boolean);
  return names.length ? names.map((n) => styles[n] ?? n).join(' ') : undefined;
}

/**
 * Converts node attributes to React props.
 *
 * @param {SvgNode} node - Node.
 * @returns {Record<string, unknown>} Props.
 */
function propsOf(node: SvgNode): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(node.attrs)) {
    if (v === undefined) continue;
    if (k === 'class') out.className = chartClass(v);
    else if (k === 'data-tip') Object.assign(out, tipAttrs(String(v)));
    else out[REACT_NAMES[k] ?? k] = v;
  }
  if (node.style) out.style = node.style;
  return out;
}

/**
 * Renders one node and its children.
 *
 * @param {SvgNode} node - Node.
 * @param {number} key - Sibling index.
 * @returns {ReactNode} Element.
 */
function draw(node: SvgNode, key: number): ReactNode {
  const props = propsOf(node);
  if (node.money)
    return (
      <MoneyText
        key={key}
        {...props}
        gp={node.money.gp}
        sector={node.money.sector}
      />
    );
  return createElement(
    node.tag,
    { ...props, key },
    node.text ?? node.children?.map(draw),
  );
}

/**
 * Props of the svg renderer.
 *
 * @property {SvgNode} node - Root node.
 */
export interface SvgTreeProps {
  node: SvgNode;
}

/**
 * Renders an svg tree.
 *
 * @param {SvgTreeProps} props - Root node.
 * @returns {ReactNode} Svg element.
 */
export const SvgTree = ({ node }: SvgTreeProps) => draw(node, 0);
