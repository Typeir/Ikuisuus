/**
 * @fileoverview The syntax tree as the golden collector reads it.
 *
 * @module scripts/metadata/golden/nodes
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

/**
 * Attribute of a JSX element.
 *
 * @property {string} type - Node type
 * @property {string} [name] - Attribute name
 * @property {string | { value: string } | null} [value] - Text, expression, or null for a flag
 * @property {{ start: { line: number } }} [position] - Place in the source
 */
export interface TreeAttribute {
  type: string;
  name?: string;
  value?: string | { value: string } | null;
  position?: { start: { line: number } };
}

/**
 * Node of the tree, reduced to the fields the collector reads.
 */
export interface TreeNode {
  type: string;
  name?: string | null;
  value?: string;
  url?: string;
  alt?: string | null;
  depth?: number;
  ordered?: boolean | null;
  start?: number | null;
  lang?: string | null;
  attributes?: TreeAttribute[];
  children?: TreeNode[];
  position?: {
    start: { line: number; column: number };
    end: { line: number; column: number };
  };
}

/**
 * Whether a node is a JSX element.
 *
 * @param {TreeNode} node - Node
 * @returns {boolean} True for a flow or text element
 */
export function isElement(node: TreeNode): boolean {
  return node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement';
}

/**
 * Whether a node is a component, not an HTML tag.
 *
 * @param {TreeNode} node - Node
 * @returns {boolean} True for a capitalised element
 */
export function isComponent(node: TreeNode): boolean {
  return isElement(node) && /^[A-Z]/.test(node.name ?? '');
}

/**
 * Reads the attributes of an element.
 *
 * @param {TreeNode} node - Element
 * @returns {Record<string, string | true>} Text, expression source, or true for a flag
 */
export function attributesOf(node: TreeNode): Record<string, string | true> {
  return Object.fromEntries(
    (node.attributes ?? [])
      .filter((attribute) => attribute.name)
      .map(({ name, value }) => [
        name as string,
        value === null || value === undefined
          ? true
          : typeof value === 'string'
            ? value
            : value.value,
      ]),
  );
}

/** Node types that stand inside a line. */
const PHRASING = new Set([
  'text',
  'strong',
  'emphasis',
  'delete',
  'link',
  'image',
  'break',
  'inlineCode',
  'inlineMath',
  'mdxJsxTextElement',
  'mdxTextExpression',
]);

/**
 * Wraps each run of inline nodes in a paragraph.
 *
 * @description The parser drops the paragraph of a component written on one line.
 *
 * @param {readonly TreeNode[]} nodes - Children of a component or the page
 * @param {number} [line] - Line of a run that has no position
 * @returns {TreeNode[]} Block nodes only
 */
export function gatherPhrasing(
  nodes: readonly TreeNode[],
  line?: number,
): TreeNode[] {
  const out: TreeNode[] = [];
  let run: TreeNode[] | null = null;
  for (const node of nodes) {
    if (!PHRASING.has(node.type)) {
      run = null;
      out.push(node);
      continue;
    }
    if (!run) {
      run = [];
      out.push({ type: 'paragraph', children: run });
    }
    run.push(node);
  }
  for (const node of out) {
    const placed = node.position
      ? []
      : (node.children ?? []).filter((child) => child.position);
    const first = placed[0]?.position;
    const last = placed[placed.length - 1]?.position;
    if (first && last) {
      node.position = { start: first.start, end: last.end };
    } else if (!node.position && line) {
      node.position = { start: { line, column: 1 }, end: { line, column: 1 } };
    }
  }
  return out;
}
