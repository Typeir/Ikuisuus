/**
 * Detects duplicate CSS selectors and property blocks across SCSS/CSS files;
 * reports exact duplicates as warning findings.
 *
 * @module .github/scripts/checkDuplicateCssSelectors
 */

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  CheckFailure,
  CheckOptions,
  CheckResult,
} from './health-check-types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '../..');

const SCAN_DIRS = ['src'];

const EXCLUDED_PATTERNS = [
  /node_modules/,
  /\.next/,
  /globals\.scss$/,
  /\/_mixins/,
];

/**
 * Recursively find SCSS/CSS files under a directory.
 *
 * @param {string} dir Directory to scan
 * @param {string} rootDir Root for relative path calculation
 * @param {string[]} results Accumulator
 * @returns Relative file paths
 */
async function findStyleFiles(
  dir: string,
  rootDir?: string,
  results: string[] = [],
): Promise<string[]> {
  const root = rootDir ?? ROOT;
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await findStyleFiles(full, root, results);
    } else if (/\.(scss|css)$/.test(entry.name)) {
      const rel = path.relative(root, full).replace(/\\/g, '/');
      if (!EXCLUDED_PATTERNS.some((pattern) => pattern.test(rel))) {
        results.push(rel);
      }
    }
  }
  return results;
}

/**
 * Matches keyframe stop selectors
 */
const KEYFRAME_STOP_RE = /^(from|to|\d+(\.\d+)?%)$/;

/**
 * Return true when a parsed selector should be skipped for duplicate detection.
 *
 * @param selector Trimmed, whitespace-collapsed selector string
 * @returns Whether the selector should be excluded
 */
function isExcludedSelector(selector: string): boolean {
  if (KEYFRAME_STOP_RE.test(selector)) {
    return true;
  }
  if (selector.includes(';')) {
    return true;
  }
  return false;
}

/**
 * Extract a selector-to-property-bodies map from CSS/SCSS source.
 *
 * @param content File content
 * @returns Map of CSS selector to list of property block strings
 */
export function extractSelectors(content: string): Map<string, string[]> {
  const selectorMap = new Map<string, string[]>();
  /* Comments are stripped first: a block comment above a rule would otherwise
     be read as part of its selector, so two mixins sharing a doc-comment
     opening are reported as the same rule. Interpolation braces are rewritten
     to parentheses: `#{$name}` would otherwise be read as a rule body. */
  const source = content
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|\s)\/\/[^\n]*/g, '$1')
    .replace(/#\{([^{}]*)\}/g, '#($1)');
  const ruleRegex = /([^{}]+)\{([^{}]+)\}/g;
  let match: RegExpExecArray | null;
  while ((match = ruleRegex.exec(source)) !== null) {
    const selector = match[1].trim().replace(/\s+/g, ' ');
    const body = match[2].trim();
    if (isExcludedSelector(selector)) {
      continue;
    }
    if (!selectorMap.has(selector)) {
      selectorMap.set(selector, []);
    }
    selectorMap.get(selector)!.push(body);
  }
  return selectorMap;
}

/**
 * Normalize a CSS property block string for stable comparison.
 *
 * @param body Raw property block text
 * @returns Sorted, trimmed property string
 */
function normalizeProperties(body: string): string {
  return body
    .split(';')
    .map((prop) => prop.trim())
    .filter(Boolean)
    .sort()
    .join('; ');
}

/**
 * Execute the duplicate-css-selectors check and return a structured result.
 *
 * @param {CheckOptions} [options] - Optional execution context from PAW gates
 * @returns Check result with any violations
 */
export async function runCheck(options?: CheckOptions): Promise<CheckResult> {
  const rootDir = options?.rootDir ?? ROOT;
  const readFile =
    options?.readFile ??
    ((rel: string) => fs.readFile(path.join(rootDir, rel), 'utf-8'));
  const seenRules = new Map<string, string>();
  const violations: CheckFailure[] = [];

  let files: string[];
  if (options?.files) {
    files = options.files;
  } else {
    files = [];
    for (const dir of SCAN_DIRS) {
      files.push(...(await findStyleFiles(path.join(rootDir, dir), rootDir)));
    }
  }

  for (const rel of files) {
    const content = await readFile(rel);
    const normalizedRel = rel.replace(/\\/g, '/');
    const selectors = extractSelectors(content);
    for (const [selector, bodies] of selectors) {
      for (const body of bodies) {
        const normalized = normalizeProperties(body);
        const key = `${selector} { ${normalized} }`;
        if (seenRules.has(key)) {
          violations.push({
            file: normalizedRel,
            rule: 'duplicate-css-selectors',
            message: `Duplicate rule "${selector}" also found in ${seenRules.get(key)}`,
            suggestion:
              'Extract shared styles to a common mixin or shared class',
            severity: 'warning',
          });
        } else {
          seenRules.set(key, normalizedRel);
        }
      }
    }
  }

  return {
    check: 'duplicate-css-selectors',
    severity: violations.length > 0 ? 'warning' : 'info',
    passed: violations.length === 0,
    failures: violations,
    stats: {
      total_selectors_checked: seenRules.size,
      violations_found: violations.length,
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
