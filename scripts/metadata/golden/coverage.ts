/**
 * @fileoverview Counts what the prose grammar reads in golden records.
 *
 * @module scripts/metadata/golden/coverage
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { sentenceShape, type GrammarVocabulary } from '@/lib/rules-grammar';
import { sentenceUnit } from './sentenceUnit';
import type { GoldenRecord, GoldenSentence } from './types';
import { effectsOf, sentencesOf } from './views';

/**
 * Sentences of one kind.
 *
 * @property {number} parsed - Sentences with a clause
 * @property {number} unparsed - Sentences without one
 */
export interface CoverageCount {
  parsed: number;
  unparsed: number;
}

/**
 * Sentences that share one shape.
 *
 * @property {string} shape - The shape
 * @property {number} count - Number of sentences
 * @property {string[]} places - File and line of each
 */
export interface ShapeCount {
  shape: string;
  count: number;
  places: string[];
}

/**
 * What the grammar reads in a set of files.
 *
 * @property {Record<string, CoverageCount>} kinds - Counts per content kind
 * @property {Record<string, number>} rules - Sentences per grammar rule
 * @property {ShapeCount[]} unparsed - Shapes of unparsed sentences, most common first
 * @property {ShapeCount[]} clauses - Shapes of clauses, least common first
 */
export interface Coverage {
  kinds: Record<string, CoverageCount>;
  rules: Record<string, number>;
  unparsed: ShapeCount[];
  clauses: ShapeCount[];
}

/**
 * A record with the path it was read from.
 *
 * @property {string} file - Path
 * @property {GoldenRecord} record - Record
 */
export interface FiledRecord {
  file: string;
  record: GoldenRecord;
}

/** Shapes without a template word or a typed value. */
const PLAIN_SHAPE = /^…?$/;

/**
 * Shape of a clause: its rule and the parts it has.
 *
 * @param {NonNullable<GoldenSentence['clause']>} clause - Clause
 * @returns {string} Shape
 */
function clauseShape(clause: NonNullable<GoldenSentence['clause']>): string {
  const parts = Object.entries(clause)
    .filter(([name, value]) => name !== 'rule' && value)
    .map(([name, value]) =>
      name === 'outcome'
        ? `outcome:${(value as { kind: string }).kind}`
        : name === 'form'
          ? `form:${String(value)}`
          : name,
    );
  const nested = effectsOf(clause).some(({ saves }) => saves.length > 0);
  return [clause.rule, ...parts.sort(), ...(nested ? ['save inside'] : [])].join(
    ' + ',
  );
}

/**
 * Groups places by shape.
 */
class Tally {
  private readonly places = new Map<string, string[]>();

  /** Adds one sentence. */
  public add(shape: string, place: string): void {
    const known = this.places.get(shape);
    if (known) known.push(place);
    else this.places.set(shape, [place]);
  }

  /** Lists the shapes, most common first. */
  public list(): ShapeCount[] {
    return [...this.places]
      .map(([shape, places]) => ({ shape, count: places.length, places }))
      .sort((a, b) => b.count - a.count || (a.shape < b.shape ? -1 : 1));
  }
}

/**
 * Measures the coverage of a set of records.
 *
 * @param {readonly FiledRecord[]} records - Records with their paths
 * @param {GrammarVocabulary} vocabulary - Terms
 * @returns {Coverage} Counts and shapes
 */
export function measureCoverage(
  records: readonly FiledRecord[],
  vocabulary: GrammarVocabulary,
): Coverage {
  const kinds: Record<string, CoverageCount> = {};
  const rules: Record<string, number> = {};
  const unparsed = new Tally();
  const clauses = new Tally();
  for (const { file, record } of records) {
    const count = (kinds[record.kind] ??= { parsed: 0, unparsed: 0 });
    for (const sentence of sentencesOf(record.blocks)) {
      const place = `${file}:${sentence.line}`;
      if (sentence.clause) {
        const { rule } = sentence.clause;
        count.parsed += 1;
        rules[rule] = (rules[rule] ?? 0) + 1;
        clauses.add(clauseShape(sentence.clause), place);
        continue;
      }
      count.unparsed += 1;
      const unit = sentenceUnit(sentence);
      const span = { start: 0, end: unit.text.length };
      const shape = sentenceShape(unit, span, vocabulary);
      if (!PLAIN_SHAPE.test(shape)) unparsed.add(shape, place);
    }
  }
  return {
    kinds,
    rules,
    unparsed: unparsed.list(),
    clauses: clauses.list().reverse(),
  };
}
