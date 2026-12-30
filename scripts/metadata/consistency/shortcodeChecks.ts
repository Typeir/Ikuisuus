/**
 * @fileoverview Finds malformed shortcodes in the raw source.
 *
 * @module scripts/metadata/consistency/shortcodeChecks
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { parseDiceExpression } from '@/lib/md/diceExpressionParser';
import { parseKeywordReference } from '@/lib/md/keywordExpressionParser';
import { parseUnitExpression } from '@/lib/md/unitExpressionParser';
import { keywordKey } from './checkTerms';
import { closestTerm } from './closestTerm';
import type { CheckTerms, Finding } from './types';

/** Correct form of each shortcode. */
const FORMS: Readonly<Record<string, string>> = {
  '%': '[% {dice} {modifier} {damage type} %]',
  '=': '[= {number} {stride|league|burden|volume} =]',
  '#': '[# kw:{namespace}:{keyword} #]',
};

/** Opener of any shortcode. */
const OPENER = /\[([%=#])/g;

/** Closer without its opener. */
const CLOSER = /([%=#])\]/;

/** Line that opens or closes a code block. */
const FENCE = /^\s*(?:```|~~~)/;

/**
 * Checks the content of one closed shortcode.
 *
 * @param {string} mark - Mark of the shortcode
 * @param {string} inner - Its content
 * @param {CheckTerms} terms - Known terms
 * @returns {Omit<Finding, 'line'> | null} What is wrong, or null
 */
function checkContent(
  mark: string,
  inner: string,
  terms: CheckTerms,
): Omit<Finding, 'line'> | null {
  const unknown = {
    miss: 'unknown-shortcode' as const,
    pattern: FORMS[mark],
    reason: `"${inner}" is not a value the page can read`,
  };
  if (mark === '=') return parseUnitExpression(inner) ? null : unknown;
  if (mark === '%') {
    const dice = parseDiceExpression(inner);
    if (!dice) return unknown;
    for (const word of (dice.damageType ?? '').toLowerCase().split(/[^a-z]+/)) {
      const near = closestTerm(word, terms.damageTypes);
      if (near) {
        return {
          miss: 'damage-type',
          pattern: `[% ${dice.dice} ${near} %]`,
          reason: `damage type "${word}" is not known; "${near}" is`,
        };
      }
    }
    return null;
  }
  const reference = parseKeywordReference(inner);
  if (!reference) return unknown;
  const { namespace, value } = reference;
  const key = keywordKey(namespace, value);
  const near = closestTerm(key, terms.keywords);
  return near
    ? {
        miss: 'keyword',
        pattern: `[# kw:${near} #]`,
        reason: `keyword "${key}" is not known; "${near}" is`,
      }
    : null;
}

/**
 * Checks the shortcodes of one line.
 *
 * @param {string} text - Line
 * @param {number} line - Line number
 * @param {CheckTerms} terms - Known terms
 * @returns {Finding[]} Findings
 */
function checkLine(text: string, line: number, terms: CheckTerms): Finding[] {
  const findings: Finding[] = [];
  const openers = [...text.matchAll(OPENER)];
  let rest = text;
  openers.forEach((match, index) => {
    const [opener, mark] = match;
    const from = match.index + opener.length;
    const next = openers[index + 1]?.index ?? text.length;
    const inner = text.slice(from, next);
    const end = inner.indexOf(`${mark}]`);
    if (end === -1) {
      findings.push({
        miss: 'unclosed',
        line,
        pattern: FORMS[mark],
        reason: `"${opener}" has no "${mark}]"`,
      });
      return;
    }
    const whole = text.slice(match.index, from + end + 2);
    rest = rest.replace(whole, '');
    const wrong = checkContent(mark, inner.slice(0, end).trim(), terms);
    if (wrong) findings.push({ ...wrong, line });
  });
  const closer = rest.replace(OPENER, '').match(CLOSER);
  if (closer && !findings.some(({ miss }) => miss === 'unclosed')) {
    findings.push({
      miss: 'unclosed',
      line,
      pattern: FORMS[closer[1]],
      reason: `"${closer[0]}" has no "[${closer[1]}"`,
    });
  }
  return findings;
}

/**
 * Checks every shortcode of a file, code blocks left out.
 *
 * @param {readonly string[]} lines - Lines of the file, frontmatter blank
 * @param {CheckTerms} terms - Known terms
 * @returns {Finding[]} Findings
 */
export function checkShortcodes(
  lines: readonly string[],
  terms: CheckTerms,
): Finding[] {
  let fenced = false;
  return lines.flatMap((text, index) => {
    if (FENCE.test(text)) {
      fenced = !fenced;
      return [];
    }
    return fenced ? [] : checkLine(text, index + 1, terms);
  });
}
