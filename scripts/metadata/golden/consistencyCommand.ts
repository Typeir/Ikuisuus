/**
 * @fileoverview Prints the malformed patterns of the content.
 *
 * @module scripts/metadata/golden/consistencyCommand
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { promises as fs } from 'fs';
import { checkFile } from '../consistency/checkFile';
import { loadCheckTerms } from '../consistency/checkTerms';
import type { Finding } from '../consistency/types';
import { loadSharedData } from '../sharedData';
import { readLines } from '../textUtils';
import { corpusFiles } from './corpus';

/**
 * Writes one finding.
 *
 * @param {string} file - Path of the file
 * @param {string} text - Source line
 * @param {Finding} finding - Finding
 * @returns {string} Finding with its line of source
 */
export function formatFinding(
  file: string,
  text: string,
  { line, miss, pattern, reason }: Finding,
): string {
  return [
    `${file}:${line} [${miss}] ${reason}`,
    `  text:    ${text.trim()}`,
    `  pattern: ${pattern}`,
  ].join('\n');
}

/**
 * Checks files and sets a failing exit code when one has a finding.
 *
 * @param {string[]} args - Files or directories; none means the whole corpus
 * @returns {Promise<void>} Resolves when the findings are printed
 */
export async function run(args: string[]): Promise<void> {
  const sharedData = await loadSharedData();
  const terms = await loadCheckTerms(sharedData);
  const files = await corpusFiles(args);
  const report: string[] = [];
  for (const file of files) {
    const raw = await fs.readFile(file, 'utf8');
    const lines = readLines(raw);
    for (const finding of checkFile(raw, file, sharedData, terms)) {
      report.push(formatFinding(file, lines[finding.line - 1] ?? '', finding));
    }
  }
  const summary = `${report.length} findings in ${files.length} files`;
  process.stdout.write(`${[...report, summary].join('\n')}\n`);
  if (report.length > 0) process.exitCode = 1;
}
