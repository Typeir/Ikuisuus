/**
 * @fileoverview Formats findings for a terminal and counts them.
 * @module adapters/cliReport
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import { lineStarts, positionAt } from '../application/positions.ts';
import { SEVERITY_ORDER, type Diagnostic, type Severity } from '../domain/diagnostic.ts';

/**
 * Findings of one file.
 *
 * @interface FileReport
 * @property {string} path - Path shown to the reader
 * @property {string} text - Text the spans refer to
 * @property {readonly Diagnostic[]} diagnostics - Findings of the file
 */
export interface FileReport {
  path: string;
  text: string;
  diagnostics: readonly Diagnostic[];
}

/**
 * Tells whether a severity is at least as loud as a threshold.
 *
 * @param {Severity} severity - Severity of a finding
 * @param {Severity} threshold - Quietest severity still wanted
 * @returns {boolean} True when the finding passes the threshold
 */
export function atLeast(severity: Severity, threshold: Severity): boolean {
  return SEVERITY_ORDER.indexOf(severity) <= SEVERITY_ORDER.indexOf(threshold);
}

/**
 * Formats the findings of one file, one per line.
 *
 * @param {FileReport} report - Findings of the file
 * @returns {string[]} Lines of `path:line:column severity rule message`
 */
export function formatFile(report: FileReport): string[] {
  const starts = lineStarts(report.text);
  return report.diagnostics.map((diagnostic) => {
    const position = positionAt(starts, diagnostic.span.start);
    return `${report.path}:${position.line + 1}:${position.character + 1} ${diagnostic.severity} ${diagnostic.ruleId} ${diagnostic.message}`;
  });
}

/**
 * Counts findings per rule and severity.
 *
 * @param {readonly FileReport[]} reports - Findings of every file
 * @returns {string[]} One line per rule, loudest first, then a total per severity
 */
export function formatSummary(reports: readonly FileReport[]): string[] {
  const perRule = new Map<string, number>();
  const perSeverity = new Map<Severity, number>();
  for (const diagnostic of reports.flatMap((report) => report.diagnostics)) {
    const key = `${diagnostic.severity} ${diagnostic.ruleId}`;
    perRule.set(key, (perRule.get(key) ?? 0) + 1);
    perSeverity.set(diagnostic.severity, (perSeverity.get(diagnostic.severity) ?? 0) + 1);
  }
  const rank = (key: string): number => SEVERITY_ORDER.indexOf(key.split(' ')[0] as Severity);
  const rules = [...perRule.entries()].sort((left, right) => rank(left[0]) - rank(right[0]) || right[1] - left[1]).map(([key, count]) => `${String(count).padStart(6)} ${key}`);
  const totals = SEVERITY_ORDER.map((severity) => `${perSeverity.get(severity) ?? 0} ${severity}`).join(', ');
  return [...rules, `${reports.length} files: ${totals}`];
}
