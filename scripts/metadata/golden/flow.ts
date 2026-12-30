/**
 * @fileoverview Writes block nodes as markdown that keeps the lines of the source.
 *
 * @module scripts/metadata/golden/flow
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import {
  gatherPhrasing,
  isComponent,
  isElement,
  type TreeNode,
} from './nodes';
import { isInlineComponent, writePhrase, type Phrase } from './phrasing';

/**
 * Run of prose at its line.
 *
 * @property {number} line - First line
 * @property {Phrase} phrase - The run
 */
export interface PlacedPhrase {
  line: number;
  phrase: Phrase;
}

/**
 * A block as written.
 *
 * @property {number} line - First line
 * @property {string} text - Markdown, one text line per source line
 * @property {PlacedPhrase[]} phrases - Runs of prose in it
 */
export interface FlowText {
  line: number;
  text: string;
  phrases: PlacedPhrase[];
}

/**
 * Page lines a block is written on.
 */
class Sheet {
  private readonly rows = new Map<number, string>();
  public readonly phrases: PlacedPhrase[] = [];

  /**
   * Writes text from a line on, after what the line already holds.
   *
   * @param {number} line - First line
   * @param {string} text - Text, line breaks included
   * @param {string} [indent] - Indent of the lines after the first
   */
  public put(line: number, text: string, indent = ''): void {
    text.split('\n').forEach((part, offset) => {
      const held = this.rows.get(line + offset);
      const lead = offset > 0 ? indent : '';
      this.rows.set(
        line + offset,
        held === undefined ? `${lead}${part}` : `${held}${part}`,
      );
    });
  }

  /**
   * Writes a run of prose.
   *
   * @param {number} line - First line
   * @param {Phrase} phrase - The run
   * @param {string} [indent] - Indent of the lines after the first
   */
  public putPhrase(line: number, phrase: Phrase, indent = ''): void {
    if (!phrase.markdown) return;
    this.put(line, phrase.markdown, indent);
    this.phrases.push({ line, phrase });
  }

  /**
   * Reads the lines from the first written one.
   *
   * @param {string} [prefix] - Text before each line
   * @returns {{ line: number; text: string } | null} The lines, or null when nothing is written
   */
  public read(prefix = ''): { line: number; text: string } | null {
    if (this.rows.size === 0) return null;
    const lines = [...this.rows.keys()];
    const first = Math.min(...lines);
    const text: string[] = [];
    for (let line = first; line <= Math.max(...lines); line += 1) {
      text.push(`${prefix}${this.rows.get(line) ?? ''}`.trimEnd());
    }
    return { line: first, text: text.join('\n') };
  }
}

/**
 * First line of a node.
 *
 * @param {TreeNode} node - Node
 * @returns {number} Line, 0 for a node the chain made
 */
export function lineOf(node: TreeNode): number {
  return node.position?.start.line ?? 0;
}

/**
 * Writes a table, one row per line.
 *
 * @param {TreeNode} table - Table node
 * @param {Sheet} sheet - Lines to write on
 * @param {(node: TreeNode) => void} onBlock - Takes each component that is not inline
 */
function putTable(
  table: TreeNode,
  sheet: Sheet,
  onBlock: (node: TreeNode) => void,
): void {
  (table.children ?? []).forEach((row, index) => {
    const cells = (row.children ?? []).map((cell) =>
      writePhrase(cell.children ?? [], onBlock),
    );
    const line = lineOf(row);
    sheet.put(line, `| ${cells.map((cell) => cell.markdown).join(' | ')} |`);
    if (index === 0) {
      sheet.put(line + 1, `| ${cells.map(() => '---').join(' | ')} |`);
    }
    for (const phrase of cells) {
      if (phrase.text) sheet.phrases.push({ line, phrase });
    }
  });
}

/**
 * Writes one block node.
 *
 * @param {TreeNode} node - Block node
 * @param {Sheet} sheet - Lines to write on
 * @param {(node: TreeNode) => void} onBlock - Takes each component that is not inline
 * @param {string} indent - Indent of the lines after the first
 */
function putNode(
  node: TreeNode,
  sheet: Sheet,
  onBlock: (node: TreeNode) => void,
  indent: string,
): void {
  const line = lineOf(node);
  if (isElement(node)) {
    if (isInlineComponent(node)) {
      sheet.putPhrase(line, writePhrase([node], onBlock), indent);
    } else if (isComponent(node)) onBlock(node);
    else putAll(node.children ?? [], sheet, onBlock, indent);
    return;
  }
  switch (node.type) {
    case 'paragraph':
      sheet.putPhrase(line, writePhrase(node.children ?? [], onBlock), indent);
      break;
    case 'heading':
      sheet.put(line, `${'#'.repeat(node.depth ?? 1)} `);
      sheet.put(line, writePhrase(node.children ?? [], onBlock).markdown);
      break;
    case 'thematicBreak':
      sheet.put(line, '---');
      break;
    case 'code':
      sheet.put(line, `\`\`\`${node.lang ?? ''}\n${node.value ?? ''}\n\`\`\``);
      break;
    case 'table':
      putTable(node, sheet, onBlock);
      break;
    case 'blockquote': {
      const inner = new Sheet();
      putAll(node.children ?? [], inner, onBlock, '');
      const read = inner.read('> ');
      if (read) sheet.put(read.line, read.text, indent);
      sheet.phrases.push(...inner.phrases);
      break;
    }
    case 'list':
      (node.children ?? []).forEach((item, index) => {
        const lead = ' '.repeat(
          Math.max(0, (item.position?.start.column ?? 1) - 1),
        );
        const mark = node.ordered ? `${(node.start ?? 1) + index}.` : '-';
        sheet.put(lineOf(item), `${lead}${mark} `);
        putAll(item.children ?? [], sheet, onBlock, `${lead}  `);
      });
      break;
    default:
      if (node.children) putAll(node.children, sheet, onBlock, indent);
  }
}

/**
 * Writes block nodes in order.
 *
 * @param {readonly TreeNode[]} nodes - Block nodes
 * @param {Sheet} sheet - Lines to write on
 * @param {(node: TreeNode) => void} onBlock - Takes each component that is not inline
 * @param {string} indent - Indent of the lines after the first
 */
function putAll(
  nodes: readonly TreeNode[],
  sheet: Sheet,
  onBlock: (node: TreeNode) => void,
  indent: string,
): void {
  for (const node of gatherPhrasing(nodes)) putNode(node, sheet, onBlock, indent);
}

/**
 * Writes one block node as text.
 *
 * @param {TreeNode} node - Block node
 * @param {(node: TreeNode) => void} onBlock - Takes each component that is not inline
 * @returns {FlowText | null} The block, or null when it has no text
 */
export function writeFlow(
  node: TreeNode,
  onBlock: (node: TreeNode) => void,
): FlowText | null {
  const sheet = new Sheet();
  putNode(node, sheet, onBlock, '');
  const read = sheet.read();
  return read && { ...read, phrases: sheet.phrases };
}
