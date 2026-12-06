/**
 * Secrets Gate
 *
 * @fileoverview Scans every text file it is given for credentials.
 * @remarks The tracked `secretPatterns.json` says what a credential looks like
 * and which values are accepted as fake.
 * @remarks The git-ignored `.paw/git-hooks/.patterns` may add literal texts as
 * one base64 line each.
 * @remarks A list that cannot be used throws, so the gate fails instead of
 * passing with nothing to look for.
 * @remarks Findings never contain the matched text.
 *
 * @module .paw/gates/secrets
 * @author Typeir
 * @version 2.0.0
 * @since 3.0.0
 */

import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type {
  GateContext,
  GateFinding,
  GateResult,
  QualityGate,
} from '../healthCheckTypes';

/**
 * Tracked list of credential shapes and accepted fakes.
 */
const BUILT_IN_LIST = '.paw/gates/secretPatterns.json';

/**
 * Optional list of extra literal texts, git-ignored.
 */
const EXTRA_LIST = '.paw/git-hooks/.patterns';

/**
 * Suffix every path ends with.
 */
const EVERY_FILE = [''];

/**
 * One entry of the tracked list.
 *
 * @interface ListedPattern
 * @property {string} rule - Rule id the finding carries
 * @property {string} label - What a match is, for the message
 * @property {string} regex - Regular expression source; a `value` group is checked against the accepted fakes
 * @property {boolean} [ignoreCase] - Whether case is ignored
 */
interface ListedPattern {
  rule: string;
  label: string;
  regex: string;
  ignoreCase?: boolean;
}

/**
 * Compiled credential shape.
 *
 * @interface SecretPattern
 * @property {string} rule - Rule id the finding carries
 * @property {string} label - What a match is, for the message
 * @property {RegExp} regex - Global expression over a whole file
 */
interface SecretPattern {
  rule: string;
  label: string;
  regex: RegExp;
}

/**
 * Everything the scan looks for and lets through.
 *
 * @interface SecretRules
 * @property {SecretPattern[]} patterns - Credential shapes
 * @property {RegExp[]} accepted - Values that are plainly fake
 */
interface SecretRules {
  patterns: SecretPattern[];
  accepted: RegExp[];
}

/**
 * Loads the tracked list.
 *
 * @param {string} rootDir - Absolute path to the project root
 * @returns {SecretRules} Compiled rules
 * @throws {Error} When the list is missing, malformed, or has no pattern
 */
function loadBuiltIn(rootDir: string): SecretRules {
  const list = JSON.parse(
    readFileSync(join(rootDir, BUILT_IN_LIST), 'utf-8'),
  ) as { patterns?: ListedPattern[]; accepted?: { regex: string }[] };
  if (!Array.isArray(list.patterns) || list.patterns.length === 0) {
    throw new Error(`${BUILT_IN_LIST} has no patterns`);
  }
  return {
    patterns: list.patterns.map(({ rule, label, regex, ignoreCase }) => {
      if (!rule || !label || !regex) {
        throw new Error(
          `${BUILT_IN_LIST} has a pattern without rule, label or regex`,
        );
      }
      return {
        rule,
        label,
        regex: new RegExp(regex, ignoreCase ? 'gim' : 'gm'),
      };
    }),
    accepted: (list.accepted ?? []).map(({ regex }) => {
      if (!regex) {
        throw new Error(`${BUILT_IN_LIST} has an accepted entry without regex`);
      }
      return new RegExp(regex, 'i');
    }),
  };
}

/**
 * Decodes one line of the extra list.
 *
 * @param {string} encoded - Base64 text
 * @param {number} line - Line number, for the error
 * @returns {string} Decoded text
 * @throws {Error} When the line is not base64 of non-empty UTF-8 text
 */
function decodeExtra(encoded: string, line: number): string {
  const bytes = Buffer.from(encoded, 'base64');
  const unpadded = (text: string) => text.replace(/=+$/, '');
  if (unpadded(bytes.toString('base64')) !== unpadded(encoded)) {
    throw new Error(`${EXTRA_LIST}:${line} is not base64`);
  }
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes).trim();
    if (text) return text;
  } catch {
    throw new Error(`${EXTRA_LIST}:${line} is not UTF-8 text`);
  }
  throw new Error(`${EXTRA_LIST}:${line} decodes to nothing`);
}

/**
 * Builds an expression that finds a text as a whole word.
 *
 * @param {string} text - Literal text
 * @returns {RegExp} Case-insensitive global expression
 */
function wholeWord(text: string): RegExp {
  const escaped = text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const before = /^\w/.test(text) ? '(?<!\\w)' : '';
  const after = /\w$/.test(text) ? '(?!\\w)' : '';
  return new RegExp(`${before}${escaped}${after}`, 'gi');
}

/**
 * Loads the optional extra texts.
 *
 * @param {string} rootDir - Absolute path to the project root
 * @returns {SecretPattern[]} One pattern per line, none without the file
 * @throws {Error} When the file exists but cannot be read or decoded
 */
function loadExtra(rootDir: string): SecretPattern[] {
  const path = join(rootDir, EXTRA_LIST);
  if (!existsSync(path)) return [];
  return readFileSync(path, 'utf-8')
    .split('\n')
    .map((text, index) => ({ text: text.trim(), line: index + 1 }))
    .filter(({ text }) => text.length > 0)
    .map(({ text, line }) => ({
      rule: 'restricted-pattern',
      label: `text listed in ${EXTRA_LIST}`,
      regex: wholeWord(decodeExtra(text, line)),
    }));
}

/**
 * Scans one file.
 *
 * @param {string} file - Relative file path
 * @param {string} content - File content
 * @param {SecretRules} rules - What to look for and what to let through
 * @returns {GateFinding[]} One finding per rule and line
 */
function scan(
  file: string,
  content: string,
  rules: SecretRules,
): GateFinding[] {
  const findings = new Map<string, GateFinding>();
  for (const { rule, label, regex } of rules.patterns) {
    for (const match of content.matchAll(regex)) {
      const value = match.groups?.value;
      if (
        value !== undefined &&
        rules.accepted.some((fake) => fake.test(value))
      ) {
        continue;
      }
      const offset = value === undefined ? 0 : match[0].lastIndexOf(value);
      const line = content.slice(0, match.index + offset).split('\n').length;
      findings.set(`${rule}:${line}`, {
        file,
        line,
        rule,
        message: `Possible secret: ${label}`,
        suggestion:
          'Remove it and rotate it if it was real; mark a test value with a fake- prefix',
        severity: 'critical',
      });
    }
  }
  return [...findings.values()];
}

export const gate: QualityGate = {
  id: 'secrets',
  name: 'Secrets Scanner',
  port: 'code-quality',
  severity: 'critical',
  appliesTo: EVERY_FILE,

  async check(context: GateContext): Promise<GateResult> {
    const start = performance.now();
    const builtIn = loadBuiltIn(context.rootDir);
    const rules = {
      ...builtIn,
      patterns: [...builtIn.patterns, ...loadExtra(context.rootDir)],
    };
    const findings: GateFinding[] = [];
    let filesChecked = 0;

    for (const file of await context.targetFiles(this.appliesTo, ['.'])) {
      if (!statSync(join(context.rootDir, file)).isFile()) continue;
      const content = await context.readFile(file);
      if (content.includes('\0')) continue;
      filesChecked += 1;
      findings.push(...scan(file, content, rules));
    }

    return {
      gate: this.id,
      passed: findings.length === 0,
      severity: findings.length > 0 ? 'critical' : 'info',
      findings,
      stats: {
        filesChecked,
        findingsCount: findings.length,
        durationMs: Math.round(performance.now() - start),
      },
    };
  },
};
