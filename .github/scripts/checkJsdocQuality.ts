/**
 * JSDoc Quality Check
 *
 * @fileoverview Validates JSDoc compliance against project hard rules
 *
 * @module .github/scripts/check-jsdoc-quality
 * @author Typeir
 * @version 1.0.0
 * @since 2.0.0
 */

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findInTsx } from './colorLiterals';
import type {
  CheckFailure,
  CheckOptions,
  CheckResult,
} from './health-check-types';
import { listSourceFiles } from './sourceFiles';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '../..');

const REQUIRED_HEADING_TAGS = [
  '@fileoverview',
  '@module',
  '@author',
  '@version',
  '@since',
];

/**
 * Detect JSDoc @param lines that omit a type annotation.
 *
 * @param {string} content File content
 * @returns Violations with line numbers
 */
function findUntypedParamTags(
  content: string,
): Array<{ line: number; text: string }> {
  const violations: Array<{ line: number; text: string }> = [];
  const lines = content.split('\n');
  let inJSDoc = false;

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();

    if (trimmed.startsWith('/**')) inJSDoc = true;

    if (
      !/^\*\s*@param\b/.test(trimmed) &&
      !/^\/\*\*\s*@param\b/.test(trimmed)
    ) {
      continue;
    }

    if (
      /^\*\s*@param\s+(?!\{)/.test(trimmed) ||
      /^\/\*\*\s*@param\s+(?!\{)/.test(trimmed)
    ) {
      violations.push({ line: i + 1, text: trimmed });
    }

    if (trimmed.includes('*/')) {
      inJSDoc = false;
    }
  }

  return violations;
}

/**
 * Find the leading file-level JSDoc heading block.
 *
 * @param {string} content File content
 * @returns Heading JSDoc block and start line when found
 */
function findHeadingJSDoc(
  content: string,
): { block: string; startLine: number } | null {
  const lines = content.split('\n');
  let index = 0;

  while (index < lines.length && lines[index].trim() === '') {
    index += 1;
  }

  if (index < lines.length && lines[index].trim().startsWith('#!')) {
    index += 1;
    while (index < lines.length && lines[index].trim() === '') {
      index += 1;
    }
  }

  if (index >= lines.length || !lines[index].trim().startsWith('/**')) {
    return null;
  }

  const startLine = index + 1;
  const blockLines: string[] = [lines[index]];
  index += 1;

  while (index < lines.length) {
    blockLines.push(lines[index]);
    if (lines[index].includes('*/')) {
      return {
        block: blockLines.join('\n'),
        startLine,
      };
    }
    index += 1;
  }

  return {
    block: blockLines.join('\n'),
    startLine,
  };
}

/**
 * Find missing required heading tags in the file-level JSDoc block.
 *
 * @param {string} content File content
 * @returns Missing tags and the heading start line
 */
function findMissingHeadingTags(content: string): {
  missingTags: string[];
  line: number;
} {
  const heading = findHeadingJSDoc(content);
  if (!heading) {
    return {
      missingTags: [...REQUIRED_HEADING_TAGS],
      line: 1,
    };
  }

  const missingTags = REQUIRED_HEADING_TAGS.filter(
    (tag) => !new RegExp(`${tag}\\b`).test(heading.block),
  );

  return {
    missingTags,
    line: heading.startLine,
  };
}

/**
 * Find color literals in a TSX file.
 *
 * @param {string} content File content
 * @param {string} filePath Relative file path
 * @returns Violations with line numbers
 */
function findColorLiterals(
  content: string,
  filePath: string,
): Array<{ line: number; text: string }> {
  if (!filePath.endsWith('.tsx')) return [];
  return findInTsx(content);
}

/**
 * Find disallowed browser dialog calls in a source file.
 *
 * @param {string} content File content
 * @returns Violations with line numbers
 */
function findDisallowedBrowserDialogCalls(
  content: string,
): Array<{ line: number; text: string }> {
  const dialogCallPattern = new RegExp(
    '\\b' + ['ale', 'rt'].join('') + '\\s*\\(',
  );
  return content
    .split('\n')
    .map((lineText, i) => ({ lineText, i }))
    .filter(({ lineText }) => {
      const trimmed = lineText.trim();
      return (
        dialogCallPattern.test(lineText) &&
        !trimmed.startsWith('*') &&
        !trimmed.startsWith('//')
      );
    })
    .map(({ lineText, i }) => ({ line: i + 1, text: lineText.trim() }));
}

/**
 * Run the jsdoc-quality check and return a structured result.
 *
 * @param {CheckOptions} [options] - Optional execution context from PAW gates
 * @returns Check result with any violations
 */
export async function runCheck(options?: CheckOptions): Promise<CheckResult> {
  const rootDir = options?.rootDir ?? ROOT;
  const readFile =
    options?.readFile ??
    ((rel: string) => fs.readFile(path.join(rootDir, rel), 'utf-8'));

  const files = options?.files ?? listSourceFiles(rootDir, ['.ts', '.tsx']);

  const failures: CheckFailure[] = [];

  for (const rel of files) {
    const content = await readFile(rel);
    const normalizedPath = rel.replace(/\\/g, '/');

    const headingCheck = findMissingHeadingTags(content);
    if (headingCheck.missingTags.length > 0) {
      failures.push({
        file: normalizedPath,
        line: headingCheck.line,
        rule: 'missing-file-heading-tags',
        message: `Missing required file heading tags: ${headingCheck.missingTags.join(', ')}`,
        suggestion:
          'Add file-level JSDoc with @fileoverview, @module, @author Typeir, @version 1.0.0, @since 2.0.0',
        severity: 'critical',
      });
    }

    for (const v of findUntypedParamTags(content)) {
      failures.push({
        file: normalizedPath,
        line: v.line,
        rule: 'typed-param-tags',
        message: `Untyped @param tag: ${v.text}`,
        suggestion:
          'Use @param {Type} name format (for example: @param {string} relativePath)',
        severity: 'critical',
      });
    }

    for (const v of findColorLiterals(content, normalizedPath)) {
      failures.push({
        file: normalizedPath,
        line: v.line,
        rule: 'no-color-literals',
        message: `Color literal: ${v.text}`,
        suggestion: 'Use CSS variable from globals.scss: var(--color-*)',
        severity: 'critical',
      });
    }

    for (const v of findDisallowedBrowserDialogCalls(content)) {
      failures.push({
        file: normalizedPath,
        line: v.line,
        rule: 'no-browser-dialog-calls',
        message: `Disallowed browser dialog call: ${v.text}`,
        suggestion: 'Use NotificationProvider instead',
        severity: 'critical',
      });
    }
  }

  return {
    check: 'jsdoc-quality',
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
    console.error('\u274c Fatal:', err.message);
    process.exit(1);
  });
}
