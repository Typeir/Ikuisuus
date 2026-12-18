/**
 * @fileoverview Reads the JSX elements of an MDX source as plain data, before any library plugin runs.
 *
 * @module modules/labs-trees/infrastructure/mdxElements
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { createProcessor } from '@mdx-js/mdx';
import remarkMath from 'remark-math';

/**
 * Value of one JSX attribute after parsing.
 *
 * @typedef {string | number | boolean | null} AttrValue
 */
export type AttrValue = string | number | boolean | null;

/**
 * JSX element of an MDX source with its attributes, own text and child elements.
 *
 * @interface MdxElement
 * @property {string} name - Element name.
 * @property {Record<string, AttrValue>} attrs - Attributes, a bare attribute as true.
 * @property {string} text - Trimmed text of the element outside its child elements.
 * @property {MdxElement[]} children - Child elements in source order.
 */
export interface MdxElement {
  name: string;
  attrs: Record<string, AttrValue>;
  text: string;
  children: MdxElement[];
}

/**
 * Attribute node of the MDX syntax tree.
 *
 * @interface JsxAttributeNode
 * @property {string} type - Node type.
 * @property {string} [name] - Attribute name.
 * @property {string | { value: string } | null} [value] - Literal, expression or null.
 */
interface JsxAttributeNode {
  type: string;
  name?: string;
  value?: string | { value: string } | null;
}

/**
 * Node of the MDX syntax tree, reduced to the fields this reader uses.
 *
 * @interface SourceNode
 * @property {string} type - Node type.
 * @property {string | null} [name] - Element name of a JSX node.
 * @property {string} [value] - Literal text of a text node.
 * @property {JsxAttributeNode[]} [attributes] - Attributes of a JSX node.
 * @property {SourceNode[]} [children] - Child nodes.
 */
interface SourceNode {
  type: string;
  name?: string | null;
  value?: string;
  attributes?: JsxAttributeNode[];
  children?: SourceNode[];
}

/**
 * JSX node of the MDX syntax tree, whose attribute list the parser always sets.
 *
 * @interface JsxNode
 * @property {JsxAttributeNode[]} attributes - Attributes of the element.
 */
interface JsxNode extends SourceNode {
  attributes: JsxAttributeNode[];
}

/**
 * Leading YAML front matter block.
 *
 * @type {RegExp}
 */
const FRONTMATTER = /^---\r?\n[\s\S]*?\r?\n---\r?\n/;

/**
 * Node types that carry literal text.
 *
 * @type {ReadonlySet<string>}
 */
const TEXT_TYPES: ReadonlySet<string> = new Set(['text', 'inlineCode']);

/**
 * True when the node is a JSX element of either flow or text form.
 *
 * @param {SourceNode} node - Syntax node.
 * @returns {boolean} True for a JSX element.
 */
function isElement(node: SourceNode): node is JsxNode {
  return node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement';
}

/**
 * Reads one attribute value, parsing an expression value as JSON.
 *
 * @param {JsxAttributeNode} attr - Attribute node.
 * @returns {AttrValue} The value, or true for a bare attribute.
 */
function attrValue(attr: JsxAttributeNode): AttrValue {
  if (attr.value === null || attr.value === undefined) return true;
  if (typeof attr.value === 'string') return attr.value;
  return JSON.parse(attr.value.value) as AttrValue;
}

/**
 * Concatenates the literal text under a node, skipping nested elements.
 *
 * @param {SourceNode} node - Syntax node.
 * @returns {string} Literal text.
 */
function ownText(node: SourceNode): string {
  return (node.children ?? [])
    .map((child) => {
      if (isElement(child)) return '';
      if (TEXT_TYPES.has(child.type)) return child.value;
      return ownText(child);
    })
    .join('');
}

/**
 * Collects the nearest JSX elements under a node.
 *
 * @param {SourceNode} node - Syntax node.
 * @returns {MdxElement[]} Elements in source order.
 */
function elementsUnder(node: SourceNode): MdxElement[] {
  return (node.children ?? []).flatMap((child) =>
    isElement(child) ? [toElement(child)] : elementsUnder(child),
  );
}

/**
 * Converts a JSX node into a plain element.
 *
 * @param {JsxNode} node - JSX node.
 * @returns {MdxElement} Plain element.
 */
function toElement(node: JsxNode): MdxElement {
  const attrs: Record<string, AttrValue> = {};
  for (const attr of node.attributes) {
    if (attr.name) attrs[attr.name] = attrValue(attr);
  }
  return {
    name: node.name ?? '',
    attrs,
    text: ownText(node).trim(),
    children: elementsUnder(node),
  };
}

/**
 * Parses an MDX source and returns its outermost JSX elements.
 *
 * @param {string} source - MDX source text.
 * @returns {MdxElement[]} Outermost elements in source order.
 */
export function parseMdxElements(source: string): MdxElement[] {
  const tree = createProcessor({ remarkPlugins: [remarkMath] }).parse(
    source.replace(FRONTMATTER, ''),
  );
  return elementsUnder(tree as unknown as SourceNode);
}

/**
 * Finds every element of a name at any depth.
 *
 * @param {readonly MdxElement[]} elements - Elements to search.
 * @param {string} name - Element name.
 * @returns {MdxElement[]} Matches in document order.
 */
export function findElements(
  elements: readonly MdxElement[],
  name: string,
): MdxElement[] {
  return elements.flatMap((el) => [
    ...(el.name === name ? [el] : []),
    ...findElements(el.children, name),
  ]);
}
