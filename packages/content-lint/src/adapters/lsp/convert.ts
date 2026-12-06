/**
 * @fileoverview Converts findings, spans and proposals into Language Server Protocol shapes.
 * @module adapters/lsp/convert
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import { CompletionItemKind, DiagnosticSeverity, type CompletionItem, type Diagnostic as LspDiagnostic, type Range, type TextEdit as LspTextEdit } from 'vscode-languageserver/node';

import type { Suggestion, SuggestionKind } from '../../application/completions.ts';
import { positionAt } from '../../application/positions.ts';
import type { Diagnostic, Severity, Span, TextEdit } from '../../domain/diagnostic.ts';

/** Name findings carry as their source in the editor. */
export const SOURCE = 'content-lint';

/** Protocol severity per lint severity. */
const SEVERITIES: Readonly<Record<Severity, DiagnosticSeverity>> = {
  error: DiagnosticSeverity.Error,
  warning: DiagnosticSeverity.Warning,
  information: DiagnosticSeverity.Information,
  hint: DiagnosticSeverity.Hint,
};

/** Protocol item kind per proposal kind. */
const KINDS: Readonly<Record<SuggestionKind, CompletionItemKind>> = {
  keyword: CompletionItemKind.Reference,
  namespace: CompletionItemKind.Module,
  'damage-type': CompletionItemKind.EnumMember,
  unit: CompletionItemKind.Unit,
  route: CompletionItemKind.File,
  anchor: CompletionItemKind.Reference,
};

/**
 * Converts a span to a protocol range.
 *
 * @param {readonly number[]} starts - Start offset per line
 * @param {Span} span - Character range
 * @returns {Range} Line and column range
 */
export function toRange(starts: readonly number[], span: Span): Range {
  return { start: positionAt(starts, span.start), end: positionAt(starts, span.end) };
}

/**
 * Converts a finding to a protocol diagnostic.
 *
 * @param {readonly number[]} starts - Start offset per line
 * @param {Diagnostic} diagnostic - Finding of a rule
 * @returns {LspDiagnostic} Diagnostic the editor renders
 */
export function toLspDiagnostic(starts: readonly number[], diagnostic: Diagnostic): LspDiagnostic {
  return { range: toRange(starts, diagnostic.span), severity: SEVERITIES[diagnostic.severity], code: diagnostic.ruleId, source: SOURCE, message: diagnostic.message };
}

/**
 * Converts fix edits to protocol edits.
 *
 * @param {readonly number[]} starts - Start offset per line
 * @param {readonly TextEdit[]} edits - Edits of a fix
 * @returns {LspTextEdit[]} Edits the editor applies
 */
export function toLspEdits(starts: readonly number[], edits: readonly TextEdit[]): LspTextEdit[] {
  return edits.map((edit) => ({ range: toRange(starts, edit.span), newText: edit.newText }));
}

/**
 * Converts a proposal to a protocol completion item.
 *
 * @param {readonly number[]} starts - Start offset per line
 * @param {Suggestion} suggestion - Proposal at a cursor
 * @returns {CompletionItem} Item the editor lists
 */
export function toCompletionItem(starts: readonly number[], suggestion: Suggestion): CompletionItem {
  return {
    label: suggestion.label,
    detail: suggestion.detail,
    kind: KINDS[suggestion.kind],
    filterText: suggestion.label,
    textEdit: { range: toRange(starts, suggestion.replace), newText: suggestion.insertText },
  };
}
