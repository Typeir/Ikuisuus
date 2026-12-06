/**
 * @fileoverview Contract every lint rule implements, and the settings rules read.
 * @module domain/rule
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import type { Diagnostic, Severity } from './diagnostic.ts';
import type { ScannedDocument } from './document.ts';
import type { Registry } from './registry.ts';

/**
 * Choices a project makes about the house style.
 *
 * @interface LintSettings
 * @property {readonly string[]} lowercaseNamespaces - Namespaces whose tokens must be lowercase
 * @property {readonly string[]} suggestNamespaces - Namespaces whose terms are suggested when written bare
 * @property {readonly string[]} suggestTerms - Single-word bare-namespace terms suggested when written bare
 * @property {readonly string[]} ignoreTerms - Terms never suggested when written bare
 * @property {Readonly<Record<string, string>>} aliases - Inflected word mapped to the reference it stands for
 * @property {Readonly<Record<string, Severity | 'off'>>} severities - Severity override per rule id
 */
export interface LintSettings {
  lowercaseNamespaces: readonly string[];
  suggestNamespaces: readonly string[];
  suggestTerms: readonly string[];
  ignoreTerms: readonly string[];
  aliases: Readonly<Record<string, string>>;
  severities: Readonly<Record<string, Severity | 'off'>>;
}

/** Settings used when a project states none. */
export const DEFAULT_SETTINGS: LintSettings = {
  lowercaseNamespaces: ['condition'],
  suggestNamespaces: ['condition'],
  suggestTerms: [],
  ignoreTerms: [],
  aliases: {},
  severities: {},
};

/**
 * What one rule run may read.
 *
 * @interface RuleContext
 * @property {ScannedDocument} document - File under check
 * @property {Registry} registry - Lookup tables of the whole tree
 * @property {LintSettings} settings - Project choices
 */
export interface RuleContext {
  document: ScannedDocument;
  registry: Registry;
  settings: LintSettings;
}

/**
 * One check over one file.
 *
 * @interface Rule
 * @property {string} id - Stable identifier, `<family>/<name>`
 * @property {Severity} severity - Default severity of its findings
 * @property {string} summary - One sentence stating what it rejects
 * @property {(context: RuleContext) => Diagnostic[]} check - Produces the findings of one file
 */
export interface Rule {
  id: string;
  severity: Severity;
  summary: string;
  check: (context: RuleContext) => Diagnostic[];
}
