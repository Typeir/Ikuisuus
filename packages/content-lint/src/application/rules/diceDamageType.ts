/**
 * @fileoverview Rejects a dice block whose damage type is outside the vocabulary.
 * @module application/rules/diceDamageType
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import type { Diagnostic } from '../../domain/diagnostic.ts';
import type { Rule } from '../../domain/rule.ts';
import { finding, replaceWith } from './support.ts';

/** Rule rejecting unknown or miscased damage types. */
export const diceDamageType: Rule = {
  id: 'dice/damage-type',
  severity: 'error',
  summary: 'A dice block names a damage type the vocabulary does not hold.',
  check: ({ document, registry }) => {
    const known = registry.vocabulary.damageTypes;
    const diagnostics: Diagnostic[] = [];
    if (known.size === 0) return diagnostics;
    for (const token of document.tokens) {
      const type = token.kind === 'dice' ? token.parsed?.damageType : null;
      if (!type || known.has(type)) continue;
      const lower = type.toLowerCase();
      if (!known.has(lower)) {
        diagnostics.push(finding(diceDamageType, token.span, `Damage type "${type}" is not in the vocabulary.`));
        continue;
      }
      const text = document.text.slice(token.span.start, token.span.end);
      const at = text.lastIndexOf(type);
      diagnostics.push(
        finding(
          diceDamageType,
          token.span,
          `Damage type "${type}" is written "${lower}" in the vocabulary.`,
          replaceWith('Lowercase the damage type', token.span, `${text.slice(0, at)}${lower}${text.slice(at + type.length)}`),
          'warning',
        ),
      );
    }
    return diagnostics;
  },
};
