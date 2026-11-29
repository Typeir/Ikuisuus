/**
 * @fileoverview Rejects a keyword block the grammar cannot split.
 * @module application/rules/keywordMalformed
 */
import type { Rule } from '../../domain/rule.ts';
import { finding } from './support.ts';

/** Rule rejecting malformed keyword blocks. */
export const keywordMalformed: Rule = {
  id: 'keyword/malformed',
  severity: 'error',
  summary: 'A keyword block does not follow `kw:[namespace:]value[;display]`.',
  check: ({ document }) =>
    document.tokens
      .filter((token) => token.kind === 'keyword' && token.reference === null)
      .map((token) => finding(keywordMalformed, token.span, `Keyword block "${token.inner}" is not "kw:[namespace:]value[;display]".`)),
};
