/**
 * @fileoverview Applies the fixes of a set of findings to the text of one file.
 * @module application/applyFixes
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import type { Diagnostic, TextEdit } from '../domain/diagnostic.ts';

/**
 * Result of applying fixes to one file.
 *
 * @interface FixResult
 * @property {string} text - Text after the edits
 * @property {number} applied - Count of findings whose fix was applied
 */
export interface FixResult {
  text: string;
  applied: number;
}

/**
 * Applies every fix whose edits overlap no fix applied before it.
 *
 * @param {string} text - Whole file text
 * @param {readonly Diagnostic[]} diagnostics - Findings, with or without fixes
 * @returns {FixResult} New text and the count of applied fixes
 */
export function applyFixes(text: string, diagnostics: readonly Diagnostic[]): FixResult {
  const accepted: TextEdit[] = [];
  let applied = 0;
  for (const diagnostic of diagnostics) {
    const edits = diagnostic.fix?.edits ?? [];
    const clash = edits.some((edit) => accepted.some((taken) => edit.span.start < taken.span.end && taken.span.start < edit.span.end));
    if (edits.length === 0 || clash) continue;
    accepted.push(...edits);
    applied += 1;
  }
  const ordered = accepted.sort((left, right) => right.span.start - left.span.start);
  return { text: ordered.reduce((current, edit) => `${current.slice(0, edit.span.start)}${edit.newText}${current.slice(edit.span.end)}`, text), applied };
}
