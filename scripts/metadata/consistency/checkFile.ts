/**
 * @fileoverview Runs every consistency check on one file.
 *
 * @module scripts/metadata/consistency/checkFile
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { compileGolden } from '../golden/compileGolden';
import { kindOfFile } from '../golden/corpus';
import type { SharedData } from '../sharedData';
import { blankFrontmatter } from '@/lib/md/blankFrontmatter';
import { readLines } from '../textUtils';
import { checkBlocks } from './blockChecks';
import { checkShortcodes } from './shortcodeChecks';
import type { CheckTerms, Finding } from './types';

/**
 * Checks one file.
 *
 * @param {string} raw - File contents
 * @param {string} file - Path of the file
 * @param {SharedData} sharedData - Shared data
 * @param {CheckTerms} terms - Known terms
 * @returns {Finding[]} Findings by line, each once
 */
export function checkFile(
  raw: string,
  file: string,
  sharedData: SharedData,
  terms: CheckTerms,
): Finding[] {
  const { record, problems } = compileGolden(raw, file, sharedData, {
    kind: kindOfFile(file),
    lenient: true,
  });
  const findings: Finding[] = [
    ...problems.map(({ line, message }): Finding => {
      const slot = / has no slot | is a slot /.test(message);
      return {
        miss: slot ? 'unknown-slot' : 'not-compiled',
        line,
        pattern: slot ? 'a slot of the component' : 'MDX that compiles',
        reason: message,
      };
    }),
    ...checkShortcodes(readLines(blankFrontmatter(raw)), terms),
    ...checkBlocks(record.blocks, terms),
  ];
  const seen = new Set<string>();
  return findings
    .filter(({ line, miss, reason }) => {
      const key = `${line} ${miss} ${reason}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => a.line - b.line);
}
