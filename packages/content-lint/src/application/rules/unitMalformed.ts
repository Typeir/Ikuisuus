/**
 * @fileoverview Rejects a unit block the grammar cannot parse.
 * @module application/rules/unitMalformed
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import type { Rule } from '../../domain/rule.ts';
import { finding } from './support.ts';

/** Rule rejecting malformed unit blocks. */
export const unitMalformed: Rule = {
  id: 'unit/malformed',
  severity: 'error',
  summary: 'A unit block is not `<quantity> <stride|league|burden|volume>[;ADJ]`.',
  check: ({ document }) =>
    document.tokens
      .filter((token) => token.kind === 'unit' && token.parsed === null)
      .map((token) => finding(unitMalformed, token.span, `Unit block "${token.inner}" is not "<quantity> <stride|league|burden|volume>[;ADJ]".`)),
};
