/**
 * @fileoverview Rejects a shortcode opener with no closer on its line.
 * @module application/rules/tokenUnterminated
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import type { Rule } from '../../domain/rule.ts';
import { finding } from './support.ts';

/** Closer each opener expects. */
const CLOSERS: Readonly<Record<string, string>> = { '[#': '#]', '[%': '%]', '[=': '=]' };

/** Rule rejecting unterminated shortcode blocks. */
export const tokenUnterminated: Rule = {
  id: 'token/unterminated',
  severity: 'error',
  summary: 'A shortcode opener has no matching closer on its line.',
  check: ({ document }) =>
    document.unterminated.map((span) => {
      const opener = document.text.slice(span.start, span.end);
      return finding(tokenUnterminated, span, `Shortcode opened with "${opener}" has no "${CLOSERS[opener] ?? ''}" on this line.`);
    }),
};
