/**
 * @fileoverview Runs the rule set over one scanned file.
 * @module application/lintDocument
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import { SEVERITY_ORDER, type Diagnostic } from '../domain/diagnostic.ts';
import type { ScannedDocument } from '../domain/document.ts';
import type { Registry } from '../domain/registry.ts';
import type { LintSettings, Rule } from '../domain/rule.ts';
import { RULES } from './rules/index.ts';

/**
 * Lints one file.
 *
 * @param {ScannedDocument} document - Scanned file
 * @param {Registry} registry - Lookup tables of the whole tree
 * @param {LintSettings} settings - Project choices
 * @param {readonly Rule[]} [rules] - Rules to run, the full set when left out
 * @returns {Diagnostic[]} Findings ordered by position, then by severity
 */
export function lintDocument(document: ScannedDocument, registry: Registry, settings: LintSettings, rules: readonly Rule[] = RULES): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  for (const rule of rules) {
    const override = settings.severities[rule.id];
    if (override === 'off') continue;
    for (const diagnostic of rule.check({ document, registry, settings })) {
      diagnostics.push(override === undefined ? diagnostic : { ...diagnostic, severity: override });
    }
  }
  return diagnostics.sort(
    (left, right) => left.span.start - right.span.start || SEVERITY_ORDER.indexOf(left.severity) - SEVERITY_ORDER.indexOf(right.severity),
  );
}
