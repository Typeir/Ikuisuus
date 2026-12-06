/**
 * @fileoverview Drops every XP number to a tenth, per the ruling of 21 Oct 2026.
 * @description Dry run by default; `--apply` writes, `--out <file>` saves the
 * report.
 * @remarks Sheets lose a zero on `xp`, and the progression table and the two
 * app tables follow.
 * @remarks A value that does not divide by ten is kept exact and listed.
 * @remarks Not idempotent, run once; a second run divides again.
 */

import { globSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { emit, mapLines, parseFlags, readText } from './codemod-io.mjs';

/** Content glob for sheets. */
export const CONTENT_GLOB = 'src/content/en/**/*.mdx';

/** Progression page with the XP table. */
export const PROGRESSION = 'src/content/en/rules/the-measure-of-the-self/character-progression.rule.mdx';

/** App table of XP by lethality. */
export const DERIVE = 'src/modules/library/domain/derive.ts';

/** App table of XP by level. */
export const THRESHOLDS = 'src/modules/character-builder/lib/utils/xpProgression.ts';

/**
 * A tenth of an XP value, written the way the source wrote it.
 *
 * @param {string} text - XP as written, with or without thousands separators.
 * @returns {string} A tenth, grouped when the source was grouped or the result needs it.
 */
export function tenth(text) {
  const value = Number(text.replace(/,/g, '')) / 10;
  if (!text.includes(',')) {
    return String(value);
  }
  return value.toLocaleString('en-US');
}

/**
 * Rewrites a sheet's `xp` prop.
 *
 * @param {string} line - Source line.
 * @returns {string} Line with a tenth of the XP.
 */
export function sheetLine(line) {
  return line.replace(/\bxp="([\d,]+)"/, (_, xp) => `xp="${tenth(xp)}"`);
}

/**
 * Rewrites a row of the progression table, keeping the column width.
 *
 * @param {string} line - Source line.
 * @returns {string} Row with a tenth of the XP total.
 */
export function progressionLine(line) {
  const row = /^\| ([\d,]+)( *)\| (\d+)( +)\| (\+\d+)( +)\|$/.exec(line);
  if (!row) {
    return line;
  }
  const next = tenth(row[1]);
  const width = row[1].length + row[2].length;
  return `| ${next.padEnd(width)}| ${row[3]}${row[4]}| ${row[5]}${row[6]}|`;
}

/**
 * Rewrites the XP column of the lethality table in the app.
 *
 * @param {string} text - Source of the derive module.
 * @returns {string} Source with a tenth of each XP award.
 */
export function deriveText(text) {
  return mapLines(text, (line) => line.replace(/^(\s*\[[\d.]+, )(\d+)(\],)$/, (_, head, xp, tail) => `${head}${Number(xp) / 10}${tail}`));
}

/**
 * Rewrites the XP thresholds array in the app.
 *
 * @param {string} text - Source of the XP progression module.
 * @returns {string} Source with a tenth of each threshold.
 */
export function thresholdsText(text) {
  return text.replace(/(export const XP_THRESHOLDS: number\[\] = \[)([\s\S]*?)(\];)/, (_, head, body, tail) => {
    return `${head}${body.replace(/\d+/g, (xp) => String(Number(xp) / 10))}${tail}`;
  });
}

/**
 * Runs the codemod.
 *
 * @param {string[]} paths - Content paths.
 * @param {(path: string) => string} read - File reader.
 * @returns {{ edits: Array<{ path: string, before: string, after: string }>, fractional: string[] }} File rewrites and the values that left a fraction.
 */
export function run(paths, read) {
  const edits = [];
  for (const path of paths) {
    const before = read(path);
    const after = mapLines(before, path === PROGRESSION ? progressionLine : sheetLine);
    edits.push({ path, before, after });
  }
  for (const [path, rewrite] of [
    [DERIVE, deriveText],
    [THRESHOLDS, thresholdsText],
  ]) {
    const before = read(path);
    edits.push({ path, before, after: rewrite(before) });
  }
  const fractional = edits.flatMap((edit) =>
    [...edit.after.matchAll(/\[[\d.]+, (\d+\.\d+)\]|\bxp="(\d+\.\d+)"/g)].map((match) => `${edit.path}: ${match[1] ?? match[2]}`),
  );
  return { edits, fractional };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const paths = globSync(CONTENT_GLOB).map((path) => path.replace(/\\/g, '/')).sort();
  const result = run(paths, readText);
  emit('codemod-v2-xp', result.edits, parseFlags(process.argv.slice(2)), [
    `## Values that left a fraction: ${result.fractional.length}`,
    ...result.fractional.map((item) => `- ${item}`),
  ]);
}
