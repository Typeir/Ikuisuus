/**
 * @fileoverview Writes inline nodes as canonical markdown and as clean text.
 *
 * @module scripts/metadata/golden/phrasing
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import {
  KEYWORD_EXPR_REGEX,
  parseKeywordReference,
} from '@/lib/md/keywordExpressionParser';
import type {
  DiceValue,
  ProseAtom,
  ProseUnit,
  UnitValue,
} from '@/lib/rules-grammar';
import { ENTITY_CITATION } from '../aspectPatterns';
import { attributesOf, isComponent, type TreeNode } from './nodes';

/** Components written inside a sentence. */
const INLINE_COMPONENTS = new Set([
  'Aspect',
  'DiceRoll',
  'Keyword',
  'Tooltip',
  'Unit',
]);

/** Prefix the page chain puts before a library link. */
const LIBRARY_PREFIX = /^\/[a-z]{2}\/library(?=\/)/;

/** Placeholder each typed value stands behind in clean text. */
export const PLACEHOLDERS = {
  dice: '‹DICE›',
  unit: '‹UNIT›',
  keyword: '‹KEYWORD›',
} as const;

/**
 * Typed value with the shortcode it is written as.
 */
export type GoldenAtom = ProseAtom & { source: string };

/**
 * One run of prose in both forms.
 *
 * @property {string} markdown - Markdown with canonical shortcodes
 * @property {GoldenAtom[]} atoms - Values and cited names, in order
 */
export interface Phrase extends ProseUnit {
  markdown: string;
  atoms: GoldenAtom[];
}

/**
 * Whether a node is a component that stands inside a sentence.
 *
 * @param {TreeNode} node - Node
 * @returns {boolean} True for an inline component
 */
export function isInlineComponent(node: TreeNode): boolean {
  return isComponent(node) && INLINE_COMPONENTS.has(node.name ?? '');
}

/**
 * Reads the dice of a `<DiceRoll>`.
 *
 * @param {Record<string, string | true>} attributes - Attributes
 * @returns {{ dice: DiceValue; source: string }} Value and shortcode
 */
function diceOf(attributes: Record<string, string | true>): {
  dice: DiceValue;
  source: string;
} {
  const { dice, specials, modifier, damageType } = attributes;
  const value: DiceValue = { dice: String(dice) };
  if (typeof specials === 'string') value.specials = specials.split(',');
  if (typeof modifier === 'string') value.modifier = modifier;
  if (typeof damageType === 'string') value.damageType = damageType;
  const inner = [
    [value.dice, ...(value.specials ?? [])].join(';'),
    value.modifier?.replace(/^([+-])/, '$1 '),
    value.damageType,
  ];
  return { dice: value, source: `[% ${inner.filter(Boolean).join(' ')} %]` };
}

/**
 * Reads the measure of a `<Unit>`.
 *
 * @param {Record<string, string | true>} attributes - Attributes
 * @returns {{ unit: UnitValue; source: string }} Value and shortcode
 */
function unitOf(attributes: Record<string, string | true>): {
  unit: UnitValue;
  source: string;
} {
  const { value, unit, denominator, flags } = attributes;
  const read: UnitValue = { value: Number(value), unit: String(unit) };
  if (typeof denominator === 'string') read.denominator = Number(denominator);
  if (typeof flags === 'string') read.flags = flags.split(',');
  const quantity = read.denominator
    ? `${read.value}/${read.denominator}`
    : String(read.value);
  const measure = [read.unit, ...(read.flags ?? [])].join(';');
  return { unit: read, source: `[= ${quantity} ${measure} =]` };
}

/**
 * Collects one run of prose from inline nodes.
 */
class PhraseWriter {
  private markdown = '';
  private text = '';
  private readonly atoms: GoldenAtom[] = [];

  /**
   * Prepares a writer.
   *
   * @param {(node: TreeNode) => void} onBlock - Takes each component that is not inline
   */
  constructor(private readonly onBlock: (node: TreeNode) => void) {}

  /** The run written so far, blanks at its ends removed. */
  public phrase(): Phrase {
    const lead = this.text.length - this.text.trimStart().length;
    const text = this.text.trim();
    return {
      markdown: this.markdown.trim(),
      text,
      atoms: this.atoms
        .map((atom) => ({
          ...atom,
          start: atom.start - lead,
          end: Math.min(atom.end - lead, text.length),
        }))
        .filter((atom) => atom.end > atom.start),
    };
  }

  /** Writes nodes in order. */
  public write(nodes: readonly TreeNode[] = []): this {
    for (const node of nodes) this.node(node);
    return this;
  }

  /** Writes a mark only the markdown carries. */
  private mark(mark: string): this {
    this.markdown += mark;
    return this;
  }

  /** Writes words both forms carry. */
  private words(value: string): void {
    this.markdown += value;
    this.text += value;
  }

  /** Writes a typed value behind its placeholder. */
  private value(
    atom:
      | Pick<Extract<GoldenAtom, { kind: 'dice' }>, 'kind' | 'dice' | 'source'>
      | Pick<Extract<GoldenAtom, { kind: 'unit' }>, 'kind' | 'unit' | 'source'>
      | Pick<
          Extract<GoldenAtom, { kind: 'keyword' }>,
          'kind' | 'keyword' | 'source'
        >,
  ): void {
    const placeholder = PLACEHOLDERS[atom.kind];
    const start = this.text.length;
    this.markdown += atom.source;
    this.text += placeholder;
    this.atoms.push({
      ...atom,
      start,
      end: start + placeholder.length,
    } as GoldenAtom);
  }

  /** Writes plain text, its keyword shortcodes as values. */
  private plain(value: string): void {
    let cursor = 0;
    for (const match of value.matchAll(KEYWORD_EXPR_REGEX)) {
      const keyword = parseKeywordReference(match[1]);
      if (!keyword) continue;
      this.words(value.slice(cursor, match.index));
      this.value({ kind: 'keyword', keyword, source: match[0] });
      cursor = match.index + match[0].length;
    }
    this.words(value.slice(cursor));
  }

  /** Writes a link, a cited entity name marked as such. */
  private link(node: TreeNode): void {
    const url = (node.url ?? '').replace(LIBRARY_PREFIX, '');
    const start = this.text.length;
    this.mark('[').write(node.children).mark(`](${url})`);
    const cited = new RegExp(ENTITY_CITATION.source, 'i').test(`[x](${url})`);
    if (!cited || this.text.length === start) return;
    const inside = this.atoms.findIndex((atom) => atom.start >= start);
    if (inside !== -1) this.atoms.splice(inside);
    this.atoms.push({
      kind: 'citation',
      url,
      source: '',
      start,
      end: this.text.length,
    });
  }

  /** Writes a JSX element. */
  private element(node: TreeNode): void {
    const attributes = attributesOf(node);
    if (node.name === 'DiceRoll') {
      this.value({ kind: 'dice', ...diceOf(attributes) });
    } else if (node.name === 'Unit') {
      this.value({ kind: 'unit', ...unitOf(attributes) });
    } else if (node.name === 'Aspect') {
      this.mark(`[( ${String(attributes.value)} )]`);
    } else if (node.name === 'Tooltip') {
      this.write((node.children ?? []).slice(0, 1));
    } else if (node.name === 'br') {
      this.words(' ');
    } else if (isComponent(node)) {
      this.onBlock(node);
    } else {
      this.write(node.children);
    }
  }

  /** Writes one node. */
  private node(node: TreeNode): void {
    switch (node.type) {
      case 'text':
        this.plain(node.value ?? '');
        break;
      case 'strong':
        this.mark('**').write(node.children).mark('**');
        break;
      case 'emphasis':
        this.mark('_').write(node.children).mark('_');
        break;
      case 'delete':
        this.mark('~~').write(node.children).mark('~~');
        break;
      case 'link':
        this.link(node);
        break;
      case 'break':
        this.words('\n');
        break;
      case 'inlineCode':
        this.mark('`');
        this.words(node.value ?? '');
        this.mark('`');
        break;
      case 'inlineMath':
        this.mark(`$${node.value ?? ''}$`);
        break;
      case 'mdxTextExpression':
        break;
      case 'mdxJsxTextElement':
      case 'mdxJsxFlowElement':
        this.element(node);
        break;
      default:
        this.write(node.children);
    }
  }
}

/**
 * Writes inline nodes as one run of prose.
 *
 * @param {readonly TreeNode[]} nodes - Inline nodes
 * @param {(node: TreeNode) => void} [onBlock] - Takes each component that is not inline
 * @returns {Phrase} The run in both forms
 */
export function writePhrase(
  nodes: readonly TreeNode[],
  onBlock: (node: TreeNode) => void = () => undefined,
): Phrase {
  return new PhraseWriter(onBlock).write(nodes).phrase();
}

/**
 * Writes part of a run with its shortcodes and without the names it cites.
 *
 * @param {Pick<Phrase, 'text' | 'atoms'>} phrase - Run of prose
 * @param {{ start: number; end: number }} span - Part to write
 * @returns {string} Text the extractors read
 */
export function sourceOf(
  phrase: Pick<Phrase, 'text' | 'atoms'>,
  span: { start: number; end: number },
): string {
  let out = '';
  let cursor = span.start;
  for (const atom of phrase.atoms) {
    if (atom.start < span.start || atom.end > span.end) continue;
    out += phrase.text.slice(cursor, atom.start) + atom.source;
    cursor = atom.end;
  }
  return out + phrase.text.slice(cursor, span.end);
}
