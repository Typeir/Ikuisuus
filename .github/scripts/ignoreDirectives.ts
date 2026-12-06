/**
 * Ignore Directives
 *
 * @fileoverview Reads `paw:gate:{gate}[:{rule}] ignore|ignore-nextline` comments the way PAW reads them.
 *
 * @module .github/scripts/ignore-directives
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-06
 */

import type { CheckFailure } from './health-check-types';

/** One directive, alone in a block, JSX or HTML comment on one line. */
const DIRECTIVE =
  /(?:\/\*|<!--)\s*paw:gate:([\w*-]+)(?::([\w*-]+))?\s+(ignore(?:-nextline)?)\s*(?:\*\/|-->)/gi;

/**
 * One parsed directive.
 *
 * @interface IgnoreDirective
 * @property {string} gate - Gate id without dashes, or `*`
 * @property {string} rule - Rule id, or `*`
 * @property {number} [line] - The one line it covers, or every line when absent
 */
export interface IgnoreDirective {
  gate: string;
  rule: string;
  line?: number;
}

/**
 * Brings a gate id to the form directives are compared in.
 *
 * @param {string} id - Gate id
 * @returns {string} Lower-case id without dashes
 */
function normalizeGate(id: string): string {
  return id.replace(/-/g, '').toLowerCase();
}

/**
 * Reads the directives of a file.
 *
 * @param {string} content - File content
 * @returns {IgnoreDirective[]} Directives in source order
 */
export function parseIgnoreDirectives(content: string): IgnoreDirective[] {
  return content.split('\n').flatMap((text, index) =>
    [...text.matchAll(DIRECTIVE)].map(([, gate, rule, mode]) => ({
      gate: normalizeGate(gate),
      rule: (rule ?? '*').toLowerCase(),
      ...(mode.toLowerCase() === 'ignore' ? {} : { line: index + 2 }),
    })),
  );
}

/**
 * Tells whether a directive covers a finding.
 *
 * @param {IgnoreDirective[]} directives - Directives of the file it is in
 * @param {string} gate - Id of the gate that reports it
 * @param {CheckFailure} failure - The finding
 * @returns {boolean} True when the finding is dropped
 */
export function isIgnored(
  directives: IgnoreDirective[],
  gate: string,
  failure: Pick<CheckFailure, 'rule' | 'line'>,
): boolean {
  return directives.some(
    (directive) =>
      (directive.gate === '*' || directive.gate === normalizeGate(gate)) &&
      (directive.rule === '*' ||
        directive.rule === failure.rule.toLowerCase()) &&
      (directive.line === undefined || directive.line === failure.line),
  );
}
