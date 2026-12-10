/**
 * @fileoverview Serialisable svg tree that every atlas chart geometry returns and one renderer draws.
 *
 * @module modules/labs-economy/domain/charts/svgTree
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

/**
 * Svg element names the atlas charts draw.
 *
 * @typedef {'svg' | 'g' | 'line' | 'text' | 'rect' | 'circle' | 'polyline'} SvgTag
 */
export type SvgTag =
  'svg' | 'g' | 'line' | 'text' | 'rect' | 'circle' | 'polyline';

/**
 * Attribute value as the artifact writes it.
 *
 * @typedef {string | number | undefined} SvgValue
 */
export type SvgValue = string | number | undefined;

/**
 * A price inside an svg text that follows the unit switch.
 *
 * @property {number} gp - Price in gp.
 * @property {string} sector - Price sector.
 */
export interface SvgMoney {
  gp: number;
  sector: string;
}

/**
 * One svg element with its attributes, inline fill or stroke, text and children.
 *
 * @property {SvgTag} tag - Element name.
 * @property {Record<string, SvgValue>} attrs - Attributes in svg spelling.
 * @property {Record<string, string>} [style] - Inline style declarations.
 * @property {string} [text] - Text content.
 * @property {SvgMoney} [money] - Price that replaces the text in the chosen unit.
 * @property {SvgNode[]} [children] - Child elements.
 */
export interface SvgNode {
  tag: SvgTag;
  attrs: Record<string, SvgValue>;
  style?: Record<string, string>;
  text?: string;
  money?: SvgMoney;
  children?: SvgNode[];
}

/**
 * Builds an element node.
 *
 * @param {SvgTag} tag - Element name.
 * @param {Record<string, SvgValue>} attrs - Attributes.
 * @param {SvgNode[]} [children] - Child elements.
 * @returns {SvgNode} Node.
 */
export function el(
  tag: SvgTag,
  attrs: Record<string, SvgValue>,
  children?: SvgNode[],
): SvgNode {
  return children ? { tag, attrs, children } : { tag, attrs };
}

/**
 * Builds a text node.
 *
 * @param {Record<string, SvgValue>} attrs - Attributes.
 * @param {string} text - Text content.
 * @returns {SvgNode} Node.
 */
export function txt(attrs: Record<string, SvgValue>, text: string): SvgNode {
  return { tag: 'text', attrs, text };
}

/**
 * Returns a copy of a node with an inline style.
 *
 * @param {SvgNode} node - Node.
 * @param {Record<string, string>} style - Declarations.
 * @returns {SvgNode} Styled node.
 */
export function styled(node: SvgNode, style: Record<string, string>): SvgNode {
  return { ...node, style };
}

/**
 * Builds the root svg of a chart.
 *
 * @param {number} width - Width in px.
 * @param {number} height - Height in px.
 * @param {string} label - Accessible name.
 * @param {SvgNode[]} children - Chart elements.
 * @returns {SvgNode} Root node.
 */
export function root(
  width: number,
  height: number,
  label: string,
  children: SvgNode[],
): SvgNode {
  return el(
    'svg',
    {
      viewBox: `0 0 ${width} ${height}`,
      width,
      role: 'img',
      'aria-label': label,
    },
    children,
  );
}
