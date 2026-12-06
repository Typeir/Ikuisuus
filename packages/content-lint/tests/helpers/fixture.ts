/**
 * @fileoverview In-memory and on-disk content trees for tests.
 * @module tests/helpers/fixture
 */
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { buildRegistry } from '../../src/application/buildRegistry.ts';
import { lintDocument } from '../../src/application/lintDocument.ts';
import { scanDocument } from '../../src/application/scanDocument.ts';
import type { Diagnostic } from '../../src/domain/diagnostic.ts';
import type { ScannedDocument } from '../../src/domain/document.ts';
import type { Registry } from '../../src/domain/registry.ts';
import { DEFAULT_SETTINGS, type LintSettings, type Rule } from '../../src/domain/rule.ts';

/** Conditions page, a namespace index with a title and three sections. */
export const CONDITIONS = ['---', 'keywordIndex: condition', '---', '', '# Conditions', '', '## Blinded', '', '- Cannot see.', '', '---', '', '## Stunned', '', '- Cannot act.', '', '## Banishment', '', '- Gone.', ''].join('\n');

/**
 * Movement page with one declared bare term, and one declared term with no
 * heading.
 */
export const MOVEMENT = ['---', 'keywords:', '  - difficult terrain', '  - ghost term', '---', '', '# Movement', '', '## Difficult Terrain', '', 'Movement costs double.', ''].join('\n');

/** Files every fixture tree starts with. */
export const BASE_FILES: Readonly<Record<string, string>> = {
  'en/rules/conditions.rule.mdx': CONDITIONS,
  'en/rules/movement.rule.mdx': MOVEMENT,
  'en/spells/fly.spell.mdx': '# Fly\n\nThe target flies.\n',
};

/**
 * A scanned in-memory content tree.
 *
 * @interface Fixture
 * @property {readonly ScannedDocument[]} documents - Every scanned file
 * @property {Registry} registry - Lookup tables of the tree
 * @property {LintSettings} settings - Settings the tree is linted with
 * @property {(path: string) => ScannedDocument} get - Scanned file by content path
 * @property {(path: string, rule?: Rule) => Diagnostic[]} lint - Findings of one file, of one rule when given
 */
export interface Fixture {
  documents: readonly ScannedDocument[];
  registry: Registry;
  settings: LintSettings;
  get: (path: string) => ScannedDocument;
  lint: (path: string, rule?: Rule) => Diagnostic[];
}

/**
 * Builds an in-memory content tree on top of the base files.
 *
 * @param {Readonly<Record<string, string>>} [files] - Extra files by content path
 * @param {Partial<LintSettings>} [settings] - Settings overriding the defaults
 * @returns {Fixture} Scanned tree with its registry
 */
export function fixture(files: Readonly<Record<string, string>> = {}, settings: Partial<LintSettings> = {}): Fixture {
  const documents = Object.entries({ ...BASE_FILES, ...files }).map(([path, text]) => scanDocument(path, text));
  const registry = buildRegistry(documents, { damageTypes: new Set(['fire', 'piercing', 'holy']) });
  const merged = { ...DEFAULT_SETTINGS, aliases: { banished: 'condition:banishment' }, ...settings };
  const get = (path: string): ScannedDocument => {
    const document = documents.find((candidate) => candidate.path === path);
    if (!document) throw new Error(`No fixture file ${path}`);
    return document;
  };
  return { documents, registry, settings: merged, get, lint: (path, rule) => lintDocument(get(path), registry, merged, rule ? [rule] : undefined) };
}

/**
 * Lints one body of prose placed in a spell file of the base tree.
 *
 * @param {string} body - Text of the file
 * @param {Rule} [rule] - Only rule to run, all rules when left out
 * @param {Partial<LintSettings>} [settings] - Settings overriding the defaults
 * @returns {Diagnostic[]} Findings of the file
 */
export function lintBody(body: string, rule?: Rule, settings: Partial<LintSettings> = {}): Diagnostic[] {
  return fixture({ 'en/spells/probe.spell.mdx': body }, settings).lint('en/spells/probe.spell.mdx', rule);
}

/**
 * Writes the base tree and a configuration file to a temporary folder.
 *
 * @param {Readonly<Record<string, string>>} [files] - Extra files by content path
 * @returns {string} Absolute path of the project folder
 */
export function diskProject(files: Readonly<Record<string, string>> = {}): string {
  const root = mkdtempSync(join(tmpdir(), 'content-lint-'));
  const write = (path: string, text: string): void => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  };
  write('content-lint.config.json', JSON.stringify({ contentRoot: 'content', vocabulary: { damageTypes: { file: 'vocabulary.json', pointer: 'game.damageTypes' } }, aliases: { banished: 'condition:banishment' } }));
  write('vocabulary.json', JSON.stringify({ game: { damageTypes: ['fire', 'piercing', 'holy'] } }));
  for (const [path, text] of Object.entries({ ...BASE_FILES, ...files })) write(`content/${path}`, text);
  return root;
}
