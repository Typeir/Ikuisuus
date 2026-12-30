/**
 * @fileoverview Finds near misses in the blocks of a page.
 *
 * @module scripts/metadata/consistency/blockChecks
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { SLOT_HOSTS } from '@/modules/library/domain/slots';
import type { GoldenBlock, GoldenSentence } from '../golden/types';
import { effectsOf } from '../golden/views';
import { checkSentence } from './sentenceChecks';
import { TEMPLATES } from './templates';
import type { CheckTerms, Finding } from './types';

/** Sentence that opens the outcome list of an old save. */
const OLD_OUTCOME = /^On a (?:failed save\b|failure,)/i;

/** Check that takes the place of the save before it. */
const CHECK_WORD = /\bchecks?\b/i;

/** Part of a sentence that states a save the 2.0 way. */
const SAVE_WORDS = /\bsaves?\s+(\p{L}+)/giu;

/**
 * Whether a sentence states a save the 2.0 way.
 *
 * @param {GoldenSentence} sentence - Sentence
 * @param {CheckTerms} terms - Known terms
 * @returns {boolean} True for a save
 */
function statesSave(
  { text, clause }: GoldenSentence,
  { stats }: CheckTerms,
): boolean {
  if (clause?.rule === 'save') return true;
  if (clause && effectsOf(clause).some(({ saves }) => saves.length > 0)) {
    return true;
  }
  return [...text.matchAll(SAVE_WORDS)].some(([, word]) =>
    Object.hasOwn(stats, word.toLowerCase()),
  );
}

/**
 * Whether a section or an entry holds nothing; a page title and a heading over entries hold what follows.
 *
 * @param {GoldenBlock} block - Block
 * @param {GoldenBlock} [next] - Block after it
 * @returns {boolean} True when it is empty
 */
function isEmpty(block: GoldenBlock, next?: GoldenBlock): boolean {
  const { component, heading, prose, blocks, slots } = block;
  if (prose.length > 0 || blocks.length > 0) return false;
  if (component !== null) {
    return (
      Object.hasOwn(SLOT_HOSTS, component) && Object.keys(slots).length === 0
    );
  }
  if (!heading || heading.depth === 1 || heading.underlined) return false;
  if (!next) return true;
  if (next.component !== null || !next.heading || next.heading.underlined) {
    return false;
  }
  return next.heading.depth <= heading.depth;
}

/**
 * Reads the blocks of one page.
 */
class BlockChecker {
  public readonly findings: Finding[] = [];
  private readonly outcomes = new Set<number>();

  /**
   * Prepares a checker.
   *
   * @param {CheckTerms} terms - Known terms
   */
  constructor(private readonly terms: CheckTerms) {}

  /** Checks a block and the blocks in it; `save` is the line of the save above it. */
  public visit(
    block: GoldenBlock,
    next: GoldenBlock | undefined,
    save: number | null,
  ): void {
    this.shape(block, next);
    const saves = this.prose(block, save);
    block.blocks.forEach((child, index) => {
      const above = saves.filter(({ line }) => line <= child.line).pop();
      this.visit(child, block.blocks[index + 1], above ? above.save : save);
    });
  }

  /** Checks that a block has text and that its heading is meant as one. */
  private shape(block: GoldenBlock, next: GoldenBlock | undefined): void {
    if (isEmpty(block, next)) {
      const name = block.component
        ? `<${block.component}>`
        : `section "${block.heading?.text ?? ''}"`;
      this.findings.push({
        miss: 'empty-block',
        line: block.line,
        pattern: 'a block with text',
        reason: `${name} has no text`,
      });
    }
    if (block.heading?.underlined) {
      this.findings.push({
        miss: 'heading-by-rule',
        line: block.heading.line,
        pattern: 'a blank line between the text and the "---"',
        reason: 'the "---" directly below makes this text a heading',
      });
    }
  }

  /** Checks the prose of one block and returns the save in force after each change. */
  private prose(
    block: GoldenBlock,
    inherited: number | null,
  ): Array<{ line: number; save: number | null }> {
    const saves: Array<{ line: number; save: number | null }> = [];
    let save = inherited;
    const sentences = block.prose.flatMap((prose, index) =>
      prose.sentences.map((sentence, at) => ({
        sentence,
        last:
          index === block.prose.length - 1 &&
          at === prose.sentences.length - 1 &&
          block.blocks.length === 0,
        table: prose.text.startsWith('|'),
        next: prose.sentences[at + 1]?.text,
      })),
    );
    for (const { sentence, last, table, next } of sentences) {
      const place = { last: last && !table, table, next };
      this.findings.push(...checkSentence(sentence, place, this.terms));
      if (save !== null && OLD_OUTCOME.test(sentence.text)) {
        this.oldOutcome(save, sentence.line);
      }
      const before = save;
      if (statesSave(sentence, this.terms)) save = sentence.line;
      else if (CHECK_WORD.test(sentence.text)) save = null;
      if (save !== before) saves.push({ line: sentence.line, save });
    }
    return saves;
  }

  /** Reports a save and the outcome sentence that belongs to it. */
  private oldOutcome(save: number, outcome: number): void {
    const report = (line: number, reason: string): void => {
      if (this.outcomes.has(line)) return;
      this.outcomes.add(line);
      this.findings.push({
        miss: 'old-save-outcome',
        line,
        pattern: TEMPLATES.save,
        reason,
      });
    };
    report(save, `the outcome of this save stands on line ${outcome}`);
    report(outcome, `an old outcome sentence follows the save on line ${save}`);
  }
}

/**
 * Checks the blocks of a page.
 *
 * @param {readonly GoldenBlock[]} blocks - Blocks in source order
 * @param {CheckTerms} terms - Known terms
 * @returns {Finding[]} Findings
 */
export function checkBlocks(
  blocks: readonly GoldenBlock[],
  terms: CheckTerms,
): Finding[] {
  const checker = new BlockChecker(terms);
  blocks.forEach((block, index) =>
    checker.visit(block, blocks[index + 1], null),
  );
  return checker.findings;
}
