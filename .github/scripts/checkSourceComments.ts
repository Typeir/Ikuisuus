/**
 * Source Comments Check
 *
 * @fileoverview Flags comments over the length budget, comments that are not JSDoc and exports without JSDoc.
 *
 * @module .github/scripts/check-source-comments
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-06
 */

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  isBudgeted,
  SOURCE_EXTENSIONS,
  STYLE_EXTENSIONS,
} from '../../scripts/utils/comments/lengthBudget.mjs';
import {
  isJsdoc,
  jsdocCuts,
  listComments,
  parseSource,
} from '../../scripts/utils/comments/sourceComments.mjs';
import { styleCuts } from '../../scripts/utils/comments/styleComments.mjs';
import { isToolComment } from '../../scripts/utils/comments/toolComments.mjs';
import { findUndocumentedExports } from './exportedDeclarations';
import type {
  CheckFailure,
  CheckOptions,
  CheckResult,
} from './health-check-types';
import { listSourceFiles } from './sourceFiles';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/** Longest piece of a comment or name a message quotes, in characters. */
const QUOTE_LENGTH = 80;

/** Line comments that may stay without being JSDoc. */
const ALLOWED_LINE_COMMENT =
  /^\/\/\s*(?:TODO:|FIXME:|HACK:|https?:\/\/|noinspection\b|(?:#\s*)?(?:end)?region\b)/;

/**
 * Brings a piece of source to one line of limited length.
 *
 * @param {string} text - Source text
 * @returns {string} Text for a message
 */
function quote(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, QUOTE_LENGTH);
}

/**
 * Finds the line of an offset.
 *
 * @param {string} content - File content
 * @param {number} offset - Offset into it
 * @returns {number} Line number, from 1
 */
function lineAt(content: string, offset: number): number {
  return content.slice(0, offset).split('\n').length;
}

/**
 * Reports the comments that `npm run jsdoc:nuke` would cut.
 *
 * @param {string} file - Root-relative path with forward slashes
 * @param {string} content - File content
 * @param {{ pos: number, end: number }[]} cuts - Where it would cut
 * @returns {CheckFailure[]} One finding per comment, none for an exempt file
 */
function reportCuts(
  file: string,
  content: string,
  cuts: { pos: number; end: number }[],
): CheckFailure[] {
  if (!isBudgeted(file)) return [];
  return cuts.map(({ pos, end }) => ({
    file,
    line: lineAt(content, pos),
    rule: 'comment-length',
    message: `Comment over the length budget: ${quote(content.slice(pos, end))}`,
    suggestion: `Use one sentence for the description and each tag, or cut it with npm run jsdoc:nuke -- --write ${file}`,
    severity: 'critical',
  }));
}

/**
 * Checks one TypeScript or JavaScript file.
 *
 * @param {string} file - Root-relative path with forward slashes
 * @param {string} content - File content
 * @returns {CheckFailure[]} Findings for long comments, other comments and bare exports
 */
function checkSource(file: string, content: string): CheckFailure[] {
  const source = parseSource(content, file);
  const comments = listComments(source);
  const loose = comments
    .filter(
      ({ text }) =>
        !isJsdoc(text) &&
        !isToolComment(text) &&
        !ALLOWED_LINE_COMMENT.test(text),
    )
    .map(
      ({ pos, text }): CheckFailure => ({
        file,
        line: lineAt(content, pos),
        rule: 'no-inline-comments',
        message: `Comment that is not JSDoc: ${quote(text)}`,
        suggestion:
          'Delete it, or put the reason in the JSDoc of the declaration as @remarks',
        severity: 'critical',
      }),
    );
  const exported = findUndocumentedExports(source).map(
    ({ line, name }): CheckFailure => ({
      file,
      line,
      rule: 'undocumented-export',
      message: `Export without JSDoc: ${quote(name)}`,
      suggestion: 'Add a JSDoc block with one sentence above the declaration',
      severity: 'critical',
    }),
  );
  return [
    ...reportCuts(file, content, jsdocCuts(comments)),
    ...loose,
    ...exported,
  ];
}

/**
 * Execute the source-comments check and return a structured result.
 *
 * @param {CheckOptions} [options] - Optional execution context from PAW gates
 * @returns {Promise<CheckResult>} Check result with any violations
 */
export async function runCheck(options?: CheckOptions): Promise<CheckResult> {
  const rootDir = options?.rootDir ?? ROOT;
  const readFile =
    options?.readFile ??
    ((rel: string) => fs.readFile(path.join(rootDir, rel), 'utf-8'));
  const files = (
    options?.files ??
    listSourceFiles(rootDir, [...SOURCE_EXTENSIONS, ...STYLE_EXTENSIONS])
  ).map((file) => file.replace(/\\/g, '/'));
  const contents = await Promise.all(files.map((file) => readFile(file)));
  const failures = files.flatMap((file, index) =>
    STYLE_EXTENSIONS.includes(path.extname(file))
      ? reportCuts(file, contents[index], styleCuts(contents[index], file))
      : checkSource(file, contents[index]),
  );

  return {
    check: 'source-comments',
    severity: failures.length > 0 ? 'critical' : 'info',
    passed: failures.length === 0,
    failures,
    stats: {
      total_files_checked: files.length,
      violations_found: failures.length,
    },
  };
}

/**
 * Standalone entry point.
 *
 * @returns {Promise<void>} Resolves once the result is printed
 */
async function main(): Promise<void> {
  const result = await runCheck();
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.passed ? 0 : 1);
}

if (
  path.normalize(process.argv[1] ?? '') ===
  path.normalize(fileURLToPath(import.meta.url))
) {
  main().catch((err: Error) => {
    console.error('Fatal:', err.message);
    process.exit(1);
  });
}
