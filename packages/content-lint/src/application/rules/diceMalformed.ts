/**
 * @fileoverview Rejects a dice block the grammar cannot parse.
 * @module application/rules/diceMalformed
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import type { Rule } from '../../domain/rule.ts';
import { finding } from './support.ts';

/** Rule rejecting malformed dice blocks. */
export const diceMalformed: Rule = {
  id: 'dice/malformed',
  severity: 'error',
  summary: 'A dice block does not start with a dice expression such as `2d6`.',
  check: ({ document }) =>
    document.tokens
      .filter((token) => token.kind === 'dice' && token.parsed === null)
      .map((token) => finding(diceMalformed, token.span, `Dice block "${token.inner}" does not start with a dice expression such as "2d6".`)),
};
