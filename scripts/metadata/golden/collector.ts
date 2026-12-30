/**
 * @fileoverview Reads the syntax tree of a page into golden blocks.
 *
 * @module scripts/metadata/golden/collector
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import {
  readProse,
  type GrammarVocabulary,
  type ProseUnit,
} from '@/lib/rules-grammar';
import { SLOT_NAME_ATTRIBUTE } from '@/lib/md/desugarSlotAttributes';
import { ELEMENT_NAME_ATTRIBUTE } from '@/lib/constants/mdxElement';
import { lineOf, writeFlow, type FlowText, type PlacedPhrase } from './flow';
import { isSlot, isSlotElement, isUnknownSlot } from './hostProps';
import {
  attributesOf,
  gatherPhrasing,
  isComponent,
  isElement,
  type TreeNode,
} from './nodes';
import {
  isInlineComponent,
  sourceOf,
  writePhrase,
  type GoldenAtom,
} from './phrasing';
import type {
  GoldenBlock,
  GoldenHeading,
  GoldenProblem,
  GoldenSentence,
  GoldenSlot,
  GoldenValues,
} from './types';

/**
 * What a page holds.
 *
 * @property {GoldenBlock[]} blocks - Blocks in source order
 * @property {GoldenProblem[]} problems - Faults found
 */
export interface CollectedPage {
  blocks: GoldenBlock[];
  problems: GoldenProblem[];
}

/**
 * Block being read, with the hosts around it.
 *
 * @property {GoldenBlock} block - The block
 * @property {Frame | null} parent - Frame around it
 */
interface Frame {
  block: GoldenBlock;
  parent: Frame | null;
}

/**
 * Adds typed values to a part of the page.
 *
 * @param {GoldenValues} target - Part of the page
 * @param {readonly GoldenAtom[]} atoms - Values in order
 */
function addValues(target: GoldenValues, atoms: readonly GoldenAtom[]): void {
  for (const atom of atoms) {
    if (atom.kind === 'dice') (target.dice ??= []).push(atom.dice);
    if (atom.kind === 'unit') (target.units ??= []).push(atom.unit);
    if (atom.kind === 'keyword') (target.keywords ??= []).push(atom.keyword);
  }
}

/**
 * Creates an empty block.
 *
 * @param {string | null} component - Component name, null for page text
 * @param {number} line - First line
 * @param {number} endLine - Last line
 * @returns {GoldenBlock} The block
 */
function emptyBlock(
  component: string | null,
  line: number,
  endLine: number,
): GoldenBlock {
  return {
    component,
    line,
    endLine,
    slots: {},
    attributes: {},
    prose: [],
    blocks: [],
  };
}

/**
 * Reads one page.
 */
class PageReader {
  public readonly problems: GoldenProblem[] = [];

  /**
   * Prepares a reader.
   *
   * @param {GrammarVocabulary} vocabulary - Terms of the prose grammar
   */
  constructor(private readonly vocabulary: GrammarVocabulary) {}

  /** Reads the children of the page or of one component. */
  public children(nodes: readonly TreeNode[], frame: Frame): void {
    let current = frame;
    for (const node of gatherPhrasing(nodes, frame.block.line)) {
      if (node.type === 'heading') {
        current = this.heading(node, frame);
      } else if (isElement(node) && !isComponent(node)) {
        this.children(node.children ?? [], current);
      } else if (isComponent(node) && !isInlineComponent(node)) {
        this.element(node, current);
      } else {
        this.flow(node, current);
      }
      if (current !== frame) {
        current.block.endLine = Math.max(
          current.block.endLine,
          node.position?.end.line ?? 0,
        );
      }
    }
  }

  /** Reads a heading, and opens a section when the frame already has text. */
  private heading(node: TreeNode, frame: Frame): Frame {
    const line = lineOf(node);
    const isAside = (child: TreeNode): boolean =>
      isElement(child) && !isComponent(child);
    const all = node.children ?? [];
    const own = writePhrase(all.filter((child) => !isAside(child)));
    const aside = writePhrase(all.filter(isAside)).markdown;
    const heading: GoldenHeading = {
      line,
      depth: node.depth ?? 1,
      text: own.markdown,
      ...(aside ? { aside } : {}),
      ...((node.position?.end.line ?? line) > line
        ? { underlined: true as const }
        : {}),
    };

    const { block } = frame;
    const opens =
      block.component !== null &&
      !block.heading &&
      block.prose.length === 0 &&
      block.blocks.length === 0;
    const target = opens
      ? frame
      : {
          block: emptyBlock(null, line, node.position?.end.line ?? line),
          parent: frame,
        };
    if (!opens) block.blocks.push(target.block);
    target.block.heading = heading;
    addValues(target.block, own.atoms);
    return target;
  }

  /** Reads a component: a slot of a host around it, or a child block when it has attributes of its own. */
  private element(node: TreeNode, frame: Frame): void {
    const { [SLOT_NAME_ATTRIBUTE]: slot, ...attributes } = attributesOf(node);
    delete attributes[ELEMENT_NAME_ATTRIBUTE];
    if (
      typeof slot === 'string' &&
      Object.keys(attributes).length === 0 &&
      this.slotElement(node, slot, frame)
    ) {
      return;
    }

    const component = node.name ?? '';
    const line = lineOf(node) || frame.block.line;
    if (slot === undefined && isSlotElement(component)) {
      this.problems.push({
        line,
        message: `<${component}> is a slot that no component around it has`,
      });
    }
    const block = emptyBlock(component, line, node.position?.end.line ?? line);
    for (const [name, value] of Object.entries(attributes)) {
      if (isSlot(component, name)) {
        block.slots[name] = {
          text: value === true ? 'true' : value.trim(),
        };
        continue;
      }
      if (isUnknownSlot(component, name)) {
        this.problems.push({
          line: this.attributeLine(node, name) ?? line,
          message: `<${component}> has no slot "${name}"`,
        });
      }
      block.attributes[name] = value;
    }
    frame.block.blocks.push(block);

    const inner: Frame = { block, parent: frame };
    this.children(node.children ?? [], inner);
  }

  /** Line of an attribute, when the parser kept it. */
  private attributeLine(node: TreeNode, name: string): number | undefined {
    return node.attributes?.find((attribute) => attribute.name === name)
      ?.position?.start.line;
  }

  /** Gives a slot element to the nearest host that has the slot. */
  private slotElement(node: TreeNode, slot: string, frame: Frame): boolean {
    let host: Frame | null = frame;
    while (host && !isSlot(host.block.component ?? '', slot)) {
      host = host.parent;
    }
    if (!host) return false;
    const runs = gatherPhrasing(node.children ?? []).flatMap(
      (child) => writeFlow(child, () => undefined) ?? [],
    );
    const value: GoldenSlot = { text: runs.map(({ text }) => text).join('\n') };
    for (const { phrases } of runs) {
      for (const { phrase } of phrases) addValues(value, phrase.atoms);
    }
    host.block.slots[slot] = value;
    return true;
  }

  /** Reads a paragraph, list, table or quote. */
  private flow(node: TreeNode, frame: Frame): void {
    const nested: TreeNode[] = [];
    const flow = writeFlow(node, (child) => nested.push(child));
    if (flow) this.prose(flow, frame.block);
    for (const child of nested) this.element(child, frame);
  }

  /** Adds a run of prose to a block. */
  private prose(flow: FlowText, block: GoldenBlock): void {
    block.prose.push({
      line: flow.line,
      text: flow.text,
      sentences: flow.phrases.flatMap((placed) =>
        this.sentences(placed, block.component === 'Overcast'),
      ),
    });
    for (const { phrase } of flow.phrases) addValues(block, phrase.atoms);
  }

  /** Reads the sentences of a run of prose. */
  private sentences(
    { line, phrase }: PlacedPhrase,
    overcast: boolean,
  ): GoldenSentence[] {
    const unit: ProseUnit = { text: phrase.text, atoms: phrase.atoms };
    return readProse(unit, this.vocabulary, overcast).map((sentence) => {
      const text = phrase.text.slice(sentence.start, sentence.end);
      const source = sourceOf(phrase, sentence).trim();
      return {
        line: line + (phrase.text.slice(0, sentence.start).split('\n').length - 1),
        text,
        ...(source === text ? {} : { source }),
        ...(sentence.clause ? { clause: sentence.clause } : {}),
      };
    });
  }
}

/**
 * Reads a page from its syntax tree.
 *
 * @param {TreeNode} tree - Root of the page
 * @param {GrammarVocabulary} vocabulary - Terms of the prose grammar
 * @returns {CollectedPage} Blocks and faults
 */
export function collectPage(
  tree: TreeNode,
  vocabulary: GrammarVocabulary,
): CollectedPage {
  const reader = new PageReader(vocabulary);
  const page = emptyBlock(null, 1, tree.position?.end.line ?? 1);
  reader.children(tree.children ?? [], { block: page, parent: null });
  const lead =
    page.prose.length > 0
      ? [
          {
            ...emptyBlock(
              null,
              page.prose[0].line,
              page.prose[page.prose.length - 1].line,
            ),
            prose: page.prose,
          },
        ]
      : [];
  const [dice, units, keywords] = [page.dice, page.units, page.keywords];
  if (lead[0]) Object.assign(lead[0], { dice, units, keywords });
  return { blocks: [...lead, ...page.blocks], problems: reader.problems };
}

/**
 * Remark plugin that hands the page to a sink and leaves the tree as it is.
 *
 * @param {{ vocabulary: GrammarVocabulary; onPage: (page: CollectedPage) => void }} options - Terms and sink
 * @returns {(tree: unknown) => void} Transformer
 */
export function collectGolden({
  vocabulary,
  onPage,
}: {
  vocabulary: GrammarVocabulary;
  onPage: (page: CollectedPage) => void;
}): (tree: unknown) => void {
  return (tree) => onPage(collectPage(tree as TreeNode, vocabulary));
}
