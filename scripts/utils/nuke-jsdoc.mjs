/**
 * @fileoverview Cuts every JSDoc block and stylesheet comment in the corpus to its first sentence.
 * @see scripts/utils/comments for the rules, which the source-comments check shares.
 *
 * @module scripts/utils/nuke-jsdoc
 * @version 2.0.0
 * @author Typeir
 * @since 2026-09-06
 */

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { cutComments, isBudgeted, SOURCE_EXTENSIONS, STYLE_EXTENSIONS } from './comments/lengthBudget.mjs';
import { WORD_BUDGET } from './comments/sentences.mjs';

/**
 * Tracked and untracked source files git does not ignore, minus the content submodule and world sim.
 *
 * @param {string[]} [inputs] - Paths or directories; empty means the whole repo
 * @returns {string[]} Repo-relative files
 */
export function corpusFiles(inputs = []) {
  const out = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z', '--', ...inputs], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  return out.split('\0').filter((file) => isBudgeted(file) && existsSync(file));
}

/**
 * Runs the command line.
 */
function main() {
  const args = process.argv.slice(2);
  const write = args.includes('--write');
  const quiet = args.includes('--quiet');
  const only =
    (args.includes('--styles') && STYLE_EXTENSIONS) ||
    (args.includes('--code') && SOURCE_EXTENSIONS) ||
    null;
  const words = Number(args.find((arg) => arg.startsWith('--words='))?.slice(8) ?? WORD_BUDGET);
  const inputs = args.filter((arg) => !arg.startsWith('--'));
  const files = corpusFiles(inputs).filter((file) => !only || only.includes(extname(file)));
  let blocks = 0;
  let changedFiles = 0;
  for (const file of files) {
    const result = cutComments(readFileSync(file, 'utf8'), file, { words });
    if (!result.changed) continue;
    blocks += result.count;
    changedFiles += 1;
    if (!quiet) console.log(`${file}: ${result.count}`);
    if (write) writeFileSync(file, result.text);
  }
  const mode = write ? 'written' : 'to cut (dry run, pass --write)';
  console.log(`${blocks} comments in ${changedFiles} of ${files.length} files ${mode}`);
}

if (process.argv[1] && basename(process.argv[1]) === basename(fileURLToPath(import.meta.url))) {
  main();
}
