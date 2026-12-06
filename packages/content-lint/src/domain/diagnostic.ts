/**
 * @fileoverview Diagnostic, span and fix shapes every rule and front end shares.
 * @module domain/diagnostic
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */

/** How loud a finding is; only `error` fails the command line. */
export type Severity = 'error' | 'warning' | 'information' | 'hint';

/**
 * Half-open character range in a document.
 *
 * @interface Span
 * @property {number} start - Offset of the first character
 * @property {number} end - Offset one past the last character
 */
export interface Span {
  start: number;
  end: number;
}

/**
 * One replacement of a span with new text.
 *
 * @interface TextEdit
 * @property {Span} span - Range to replace
 * @property {string} newText - Replacement text
 */
export interface TextEdit {
  span: Span;
  newText: string;
}

/**
 * A named set of edits that resolves a finding.
 *
 * @interface Fix
 * @property {string} title - Label shown for the quick fix
 * @property {readonly TextEdit[]} edits - Edits applied together
 */
export interface Fix {
  title: string;
  edits: readonly TextEdit[];
}

/**
 * One finding of one rule.
 *
 * @interface Diagnostic
 * @property {string} ruleId - Identifier of the rule that produced it
 * @property {Severity} severity - How loud the finding is
 * @property {string} message - Statement of the defect
 * @property {Span} span - Range the finding covers
 * @property {Fix} [fix] - Edits that resolve it, when one outcome is correct
 */
export interface Diagnostic {
  ruleId: string;
  severity: Severity;
  message: string;
  span: Span;
  fix?: Fix;
}

/** Severities ordered from loudest to quietest. */
export const SEVERITY_ORDER: readonly Severity[] = ['error', 'warning', 'information', 'hint'];
