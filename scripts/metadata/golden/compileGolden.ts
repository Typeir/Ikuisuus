/**
 * @fileoverview Compiles one content file through the page chain into its golden record.
 *
 * @module scripts/metadata/golden/compileGolden
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import type { ReusableEntry } from '@/lib/content/reusable/reusableRegistry';
import { compilePage } from '@/modules/library/infrastructure/compile/compilePage';
import matter from 'gray-matter';
import type { SharedData } from '../sharedData';
import { filePathToSlug } from '../textUtils';
import { collectGolden, type CollectedPage } from './collector';
import { findBlocks } from './findBlocks';
import type { GoldenProblem, GoldenRecord } from './types';
import { grammarVocabulary } from './vocabulary';

/**
 * Golden record of a file and the faults its schema has.
 *
 * @property {GoldenRecord} record - The record
 * @property {GoldenProblem[]} problems - Faults; a file with one is wrong
 * @property {string} code - Compiled page
 */
export interface GoldenResult {
  record: GoldenRecord;
  problems: GoldenProblem[];
  code: string;
}

/**
 * A content file the pipeline cannot read.
 */
export class GoldenError extends Error {
  /**
   * Creates the error.
   *
   * @param {string} filePath - File
   * @param {readonly GoldenProblem[]} problems - What is wrong, by line
   */
  constructor(
    public readonly filePath: string,
    public readonly problems: readonly GoldenProblem[],
  ) {
    super(
      problems
        .map(({ line, message }) => `${filePath}:${line} ${message}`)
        .join('\n'),
    );
    this.name = 'GoldenError';
  }
}

/** Position a compiler message names, such as `(3:1-3:8)`. */
const NAMED_POSITION = /\((\d+):\d+/;

/**
 * Reads the line out of a compiler error.
 *
 * @param {unknown} error - Error
 * @returns {GoldenProblem} Line and message
 */
function problemOf(error: unknown): GoldenProblem {
  const { line, place, reason, message } = error as {
    line?: number;
    place?: { line?: number; start?: { line: number } };
    reason?: string;
    message?: string;
  };
  const text = reason ?? message ?? String(error);
  const named = Number(text.match(NAMED_POSITION)?.[1]) || undefined;
  return {
    line: line ?? place?.line ?? place?.start?.line ?? named ?? 1,
    message: text,
  };
}

/**
 * Compiles a source and collects its page.
 *
 * @param {string} source - File contents
 * @param {SharedData} sharedData - Shared data
 * @param {'mdx' | 'md'} format - Syntax of the source
 * @param {Map<string, ReusableEntry>} [reusables] - Reusable files by tag name
 * @returns {CollectedPage & { code: string }} What the collector read, and the code
 */
function collect(
  source: string,
  sharedData: SharedData,
  format: 'mdx' | 'md',
  reusables?: Map<string, ReusableEntry>,
): CollectedPage & { code: string } {
  let page: CollectedPage = { blocks: [], problems: [] };
  const code = compilePage({
    source,
    locale: 'en',
    format,
    reusables,
    readers: [
      [
        collectGolden,
        {
          vocabulary: grammarVocabulary(sharedData),
          onPage: (read: CollectedPage) => {
            page = read;
          },
        },
      ],
    ],
  });
  return { ...page, code };
}

/**
 * Options of one compile.
 *
 * @property {string} kind - Content kind, also the name of the host component
 * @property {boolean} [lenient] - Whether a source that does not compile is read as plain markdown
 * @property {Map<string, ReusableEntry>} [reusables] - Reusable files by tag name; the page shows their regions
 */
export interface GoldenOptions {
  kind: string;
  lenient?: boolean;
  reusables?: Map<string, ReusableEntry>;
}

/**
 * Compiles a source into its golden record.
 *
 * @param {string} raw - File contents
 * @param {string} filePath - Path of the file
 * @param {SharedData} sharedData - Shared data
 * @param {GoldenOptions} options - Kind and failure mode
 * @returns {GoldenResult} Record and faults
 * @throws {GoldenError} When the source does not compile and the read is not lenient
 */
export function compileGolden(
  raw: string,
  filePath: string,
  sharedData: SharedData,
  { kind, lenient = false, reusables }: GoldenOptions,
): GoldenResult {
  let page: ReturnType<typeof collect>;
  try {
    page = collect(raw, sharedData, 'mdx', reusables);
  } catch (error) {
    const problem = problemOf(error);
    if (!lenient) throw new GoldenError(filePath, [problem]);
    page = collect(raw, sharedData, 'md');
    page.problems.push(problem);
  }
  const hostName = kind.charAt(0).toUpperCase() + kind.slice(1);
  const host = findBlocks(
    page.blocks,
    (block) => block.component === hostName,
  )[0];
  return {
    record: {
      kind,
      slug: filePathToSlug(filePath),
      frontmatter: matter(raw).data,
      slots: host?.slots ?? {},
      blocks: page.blocks,
    },
    problems: page.problems,
    code: page.code,
  };
}

/**
 * Compiles a source and refuses one with faults.
 *
 * @param {string} raw - File contents
 * @param {string} filePath - Path of the file
 * @param {SharedData} sharedData - Shared data
 * @param {GoldenOptions} options - Kind and reusable files
 * @returns {GoldenResult} Record and compiled page
 * @throws {GoldenError} When the source does not compile or has an unknown slot
 */
export function readGolden(
  raw: string,
  filePath: string,
  sharedData: SharedData,
  options: GoldenOptions,
): GoldenResult {
  const result = compileGolden(raw, filePath, sharedData, options);
  if (result.problems.length > 0) {
    throw new GoldenError(filePath, result.problems);
  }
  return result;
}
