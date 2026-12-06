/**
 * @fileoverview Finds prose the corpus has moved past.
 */

import { globSync, readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PATTERNS } from './stale-prose/patterns.mjs';

/**
 * One occurrence of a pattern.
 *
 * @typedef {object} Hit
 * @property {string} file - File path as given
 * @property {number} line - 1-based line number
 * @property {string} id - Pattern id
 * @property {string} excerpt - The line around the match, whitespace collapsed
 */

/**
 * Scans text for every pattern, one hit per line per pattern.
 *
 * @param {string} file - File path, carried into each hit
 * @param {string} text - File contents
 * @param {ReadonlyArray<typeof PATTERNS[number]>} [patterns] - Patterns to apply
 * @returns {Hit[]} Hits in line order
 */
export function scanText(file, text, patterns = PATTERNS) {
  const hits = [];
  const lines = text.split(/\r?\n/);
  lines.forEach((line, index) => {
    for (const pattern of patterns) {
      const match = pattern.regex.exec(line);
      if (!match) continue;
      const from = Math.max(0, match.index - 40);
      const to = Math.min(line.length, match.index + match[0].length + 40);
      hits.push({
        file,
        line: index + 1,
        id: pattern.id,
        excerpt: line.slice(from, to).replace(/\s+/g, ' ').trim(),
      });
    }
  });
  return hits;
}

/**
 * Scans files.
 *
 * @param {string[]} files - File paths
 * @param {ReadonlyArray<typeof PATTERNS[number]>} [patterns] - Patterns to apply
 * @returns {Hit[]} All hits
 */
export function scanFiles(files, patterns = PATTERNS) {
  return files.flatMap((file) =>
    scanText(file, readFileSync(file, 'utf8'), patterns),
  );
}

/**
 * Hits rolled up by pattern.
 *
 * @param {Hit[]} hits - Hits
 * @param {ReadonlyArray<typeof PATTERNS[number]>} [patterns] - Patterns, for order and labels
 * @returns {Array<{id: string, family: string, severity: string, label: string, hint: string, hits: number, files: number, example: Hit|null}>} One row per pattern that hit
 */
export function summarize(hits, patterns = PATTERNS) {
  return patterns
    .map((pattern) => {
      const own = hits.filter((hit) => hit.id === pattern.id);
      return {
        id: pattern.id,
        family: pattern.family,
        severity: pattern.severity,
        label: pattern.label,
        hint: pattern.hint,
        hits: own.length,
        files: new Set(own.map((hit) => hit.file)).size,
        example: own[0] ?? null,
      };
    })
    .filter((row) => row.hits > 0);
}

/**
 * Expands paths and globs into MDX files.
 *
 * @param {string[]} inputs - Paths, directories or globs
 * @returns {string[]} MDX file paths, sorted and unique
 */
export function resolveFiles(inputs) {
  const out = new Set();
  for (const input of inputs) {
    if (input.includes('*')) {
      globSync(input).forEach((file) => out.add(file));
      continue;
    }
    let isDir = false;
    try {
      isDir = statSync(input).isDirectory();
    } catch {
      continue;
    }
    if (isDir) {
      globSync(join(input, '**', '*.mdx')).forEach((file) => out.add(file));
    } else {
      out.add(input);
    }
  }
  return [...out].sort();
}

/**
 * Prints the summary table.
 *
 * @param {ReturnType<typeof summarize>} rows - Summary rows
 * @param {number} fileCount - Files scanned
 */
function printSummary(rows, fileCount) {
  const total = rows.reduce((sum, row) => sum + row.hits, 0);
  const legacy = rows
    .filter((row) => row.severity === 'legacy')
    .reduce((sum, row) => sum + row.hits, 0);
  console.log(
    `${fileCount} files, ${total} hits (${legacy} legacy, ${total - legacy} review)\n`,
  );
  if (rows.length === 0) return;
  const width = Math.max(...rows.map((row) => row.label.length));
  for (const row of rows) {
    const mark = row.severity === 'review' ? '?' : '!';
    const ex = row.example
      ? `${basename(row.example.file)}:${row.example.line}`
      : '';
    console.log(
      `${mark} ${row.family.padEnd(6)} ${row.label.padEnd(width)}  ${String(row.hits).padStart(4)} in ${String(row.files).padStart(3)}   ${ex}`,
    );
  }
  console.log('\n! legacy: wrong on sight   ? review: read before touching');
}

/**
 * Prints every hit, grouped by file.
 *
 * @param {Hit[]} hits - Hits
 * @param {ReadonlyArray<typeof PATTERNS[number]>} patterns - Patterns, for hints
 */
function printList(hits, patterns) {
  const byFile = new Map();
  for (const hit of hits) {
    if (!byFile.has(hit.file)) byFile.set(hit.file, []);
    byFile.get(hit.file).push(hit);
  }
  const hintOf = Object.fromEntries(patterns.map((p) => [p.id, p.hint]));
  for (const [file, own] of byFile) {
    console.log(`\n${file}`);
    for (const hit of own) {
      console.log(`  :${hit.line}  [${hit.id}]  …${hit.excerpt}…`);
      console.log(`         → ${hintOf[hit.id]}`);
    }
  }
}

/**
 * Standalone entry point.
 */
function main() {
  const args = process.argv.slice(2);
  const flags = new Set(args.filter((arg) => arg.startsWith('--')));
  const family = args.find((arg) => arg.startsWith('--family='))?.slice(9);
  const only = args.find((arg) => arg.startsWith('--only='))?.slice(7);
  const inputs = args.filter((arg) => !arg.startsWith('--'));

  if (inputs.length === 0) {
    console.error(
      'usage: check-stale-prose.mjs <path|glob>... [--list] [--json] [--family=<f>] [--only=<id>] [--fail]',
    );
    process.exit(2);
  }

  let patterns = PATTERNS;
  if (family) patterns = patterns.filter((p) => p.family === family);
  if (only) patterns = patterns.filter((p) => p.id === only);

  const files = resolveFiles(inputs);
  const hits = scanFiles(files, patterns);

  if (flags.has('--json')) {
    console.log(JSON.stringify({ files: files.length, hits }, null, 2));
  } else if (flags.has('--list')) {
    printList(hits, patterns);
    console.log(
      `\n${hits.length} hits in ${new Set(hits.map((h) => h.file)).size} files`,
    );
  } else {
    printSummary(summarize(hits, patterns), files.length);
  }

  const legacyHits = hits.filter(
    (hit) => patterns.find((p) => p.id === hit.id)?.severity === 'legacy',
  ).length;
  process.exit(flags.has('--fail') && legacyHits > 0 ? 1 : 0);
}

if (
  process.argv[1] &&
  basename(process.argv[1]) === basename(fileURLToPath(import.meta.url))
) {
  main();
}
