/**
 * Anti-Pattern Check
 *
 * @fileoverview Scans source code for common anti-patterns
 *
 * @module .github/scripts/check-antipatterns
 * @author Typeir
 * @version 2.0.0
 * @since 2.0.0
 */

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  CheckFailure,
  CheckOptions,
  CheckResult,
} from './health-check-types';
import { listSourceFiles } from './sourceFiles';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '../..');

/**
 * A single anti-pattern rule definition.
 */
interface PatternRule {
  /** Rule identifier */
  name: string;
  /** Pattern to search for per line */
  pattern: RegExp;
  /** Violation message */
  message: string;
  /** Fix suggestion */
  suggestion: string;
}

const RULES: PatternRule[] = [
  {
    name: 'console-log',
    pattern: /\bconsole\.log\s*\(/,
    message: 'console.log() found — use logger or remove',
    suggestion:
      'Replace with project logger or remove. console.warn/error are acceptable.',
  },
  {
    name: 'hardcoded-timeout',
    pattern: /setTimeout\s*\([^,]+,\s*\d{2,}/,
    message: 'Hardcoded setTimeout delay — use named constant',
    suggestion: 'Extract delay to a named constant in a constants file',
  },
  {
    name: 'any-type',
    pattern: /:\s*any\b(?!-)/,
    message: 'Explicit `any` type — prefer specific types',
    suggestion: 'Replace with a specific type, generic',
  },
  {
    name: 'force-cast',
    pattern: /as\s+any\b/,
    message: 'Force cast to `any` — unsafe type assertion',
    suggestion: 'Use proper type narrowing or type guards instead',
  },
];

/**
 * Execute the antipatterns check and return a structured result.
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
    const lines = content.split('\n');
    const normalizedPath = rel.replace(/\\/g, '/');

    for (const rule of RULES) {
      for (let i = 0; i < lines.length; i++) {
        const lineText = lines[i];
        const trimmed = lineText.trim();
        if (trimmed.startsWith('*') || trimmed.startsWith('//')) continue;
        if (rule.pattern.test(lineText)) {
          failures.push({
            file: normalizedPath,
            line: i + 1,
            rule: rule.name,
            message: rule.message,
            suggestion: rule.suggestion,
            severity: 'critical',
          });
        }
      }
    }
  }

  return {
    check: 'antipatterns',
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
