/**
 * @fileoverview Reads the project configuration file and the vocabulary it points at.
 * @module adapters/config
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

import type { Vocabulary } from '../domain/registry.ts';
import { DEFAULT_SETTINGS, type LintSettings } from '../domain/rule.ts';

/** File name the configuration is read from. */
export const CONFIG_FILE = 'content-lint.config.json';

/**
 * A list stored inside another JSON file.
 *
 * @interface ListSource
 * @property {string} file - Path of the JSON file, from the project root
 * @property {string} pointer - Dot path to the array inside it
 */
interface ListSource {
  file: string;
  pointer: string;
}

/**
 * Configuration resolved against the file system.
 *
 * @interface ProjectConfig
 * @property {string} projectRoot - Folder holding the configuration file
 * @property {string} contentRoot - Absolute path of the content tree
 * @property {LintSettings} settings - Project choices
 * @property {Vocabulary} vocabulary - Closed word lists
 */
export interface ProjectConfig {
  projectRoot: string;
  contentRoot: string;
  settings: LintSettings;
  vocabulary: Vocabulary;
}

/**
 * Finds the nearest folder holding a configuration file.
 *
 * @param {string} from - Folder the search starts in
 * @returns {string | null} Folder path, null when no parent holds one
 */
export function findProjectRoot(from: string): string | null {
  let folder = resolve(from);
  for (;;) {
    if (existsSync(join(folder, CONFIG_FILE))) return folder;
    const parent = dirname(folder);
    if (parent === folder) return null;
    folder = parent;
  }
}

/**
 * Reads a string list out of a JSON file.
 *
 * @param {string} projectRoot - Folder paths are resolved against
 * @param {ListSource | readonly string[] | undefined} source - Inline list or pointer to one
 * @returns {string[]} List values, empty when the source is missing or not a string array
 */
function readList(projectRoot: string, source: ListSource | readonly string[] | undefined): string[] {
  if (source === undefined) return [];
  if (Array.isArray(source)) return source.filter((value): value is string => typeof value === 'string');
  const { file, pointer } = source as ListSource;
  const path = join(projectRoot, file);
  if (!existsSync(path)) return [];
  let node: unknown = JSON.parse(readFileSync(path, 'utf8'));
  for (const key of pointer.split('.')) node = typeof node === 'object' && node !== null ? (node as Record<string, unknown>)[key] : undefined;
  return Array.isArray(node) ? node.filter((value): value is string => typeof value === 'string') : [];
}

/**
 * Loads the configuration of a project.
 *
 * @param {string} projectRoot - Folder holding the configuration file
 * @returns {ProjectConfig} Settings, content root and vocabulary
 */
export function loadConfig(projectRoot: string): ProjectConfig {
  const path = join(projectRoot, CONFIG_FILE);
  const raw = existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>) : {};
  const vocabulary = (raw.vocabulary ?? {}) as Record<string, ListSource | readonly string[] | undefined>;
  const pick = <Key extends keyof LintSettings>(key: Key): LintSettings[Key] => (raw[key] as LintSettings[Key] | undefined) ?? DEFAULT_SETTINGS[key];
  return {
    projectRoot,
    contentRoot: resolve(projectRoot, typeof raw.contentRoot === 'string' ? raw.contentRoot : 'src/content'),
    settings: {
      lowercaseNamespaces: pick('lowercaseNamespaces'),
      suggestNamespaces: pick('suggestNamespaces'),
      suggestTerms: pick('suggestTerms'),
      ignoreTerms: pick('ignoreTerms'),
      aliases: pick('aliases'),
      severities: pick('severities'),
    },
    vocabulary: { damageTypes: new Set(readList(projectRoot, vocabulary.damageTypes)) },
  };
}
