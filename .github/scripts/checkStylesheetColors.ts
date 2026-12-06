/**
 * Stylesheet Colors Check
 *
 * @fileoverview Keeps color literals in `_palette-*.scss` files, and those files to custom properties.
 *
 * @module .github/scripts/check-stylesheet-colors
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-06
 */

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findInStylesheet, findPaletteStrays } from './colorLiterals';
import type {
  CheckFailure,
  CheckOptions,
  CheckResult,
} from './health-check-types';
import { listSourceFiles } from './sourceFiles';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/** Files that may hold color literals, as values of custom properties only. */
const PALETTE_FILE = /(?:^|\/)_palette-[^/]+\.scss$/;

/**
 * Checks one stylesheet.
 *
 * @param {string} file - Root-relative path
 * @param {string} content - File content
 * @returns {CheckFailure[]} Violations in source order
 */
function checkFile(file: string, content: string): CheckFailure[] {
  if (PALETTE_FILE.test(file)) {
    return findPaletteStrays(content).map(({ line, text }) => ({
      file,
      line,
      rule: 'palette-custom-properties-only',
      message: `Not a custom property: ${text}`,
      suggestion: 'A palette file only sets --*; move the rest to another partial',
      severity: 'critical',
    }));
  }
  return findInStylesheet(content).map(({ line, text }) => ({
    file,
    line,
    rule: 'no-stylesheet-colors',
    message: `Color literal: ${text}`,
    suggestion:
      'Use a theme token, var(--color-*), or set a custom property in a _palette-*.scss file',
    severity: 'critical',
  }));
}

/**
 * Execute the stylesheet-colors check and return a structured result.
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
    options?.files ?? listSourceFiles(rootDir, ['.scss', '.css'])
  ).map((file) => file.replace(/\\/g, '/'));
  const contents = await Promise.all(files.map((file) => readFile(file)));
  const failures = files.flatMap((file, index) =>
    checkFile(file, contents[index]),
  );

  return {
    check: 'stylesheet-colors',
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
