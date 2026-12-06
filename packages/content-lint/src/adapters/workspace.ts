/**
 * @fileoverview Reads the content tree from disk and keeps its scanned files and registry current.
 * @module adapters/workspace
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

import { buildRegistry } from '../application/buildRegistry.ts';
import { lintDocument } from '../application/lintDocument.ts';
import { scanDocument } from '../application/scanDocument.ts';
import type { Diagnostic } from '../domain/diagnostic.ts';
import type { ScannedDocument } from '../domain/document.ts';
import type { Registry } from '../domain/registry.ts';
import type { ProjectConfig } from './config.ts';

/** Matches the files the linter reads. */
const CONTENT_FILE = /\.mdx?$/i;

/**
 * Lists the content files under a folder.
 *
 * @param {string} folder - Folder to walk
 * @returns {string[]} Absolute file paths, in directory order
 */
export function listContentFiles(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') return [];
    const full = join(folder, entry.name);
    if (entry.isDirectory()) return listContentFiles(full);
    return CONTENT_FILE.test(entry.name) ? [full] : [];
  });
}

/**
 * The scanned content tree of one project.
 *
 * @interface Workspace
 * @property {ProjectConfig} config - Configuration the workspace was opened with
 * @property {() => Registry} registry - Current lookup tables
 * @property {() => readonly ScannedDocument[]} documents - Every scanned file
 * @property {(absolutePath: string) => string | null} toContentPath - Content path of a file, null when outside the tree
 * @property {(contentPath: string) => string} toAbsolutePath - Absolute path of a content path
 * @property {(contentPath: string, text: string) => ScannedDocument} update - Rescans one file from new text
 * @property {(contentPath: string) => void} remove - Forgets one file
 * @property {(contentPath: string) => Diagnostic[]} lint - Findings of one file
 * @property {(contentPath: string) => ScannedDocument | undefined} get - Scanned file by content path
 */
export interface Workspace {
  config: ProjectConfig;
  registry: () => Registry;
  documents: () => readonly ScannedDocument[];
  toContentPath: (absolutePath: string) => string | null;
  toAbsolutePath: (contentPath: string) => string;
  update: (contentPath: string, text: string) => ScannedDocument;
  remove: (contentPath: string) => void;
  lint: (contentPath: string) => Diagnostic[];
  get: (contentPath: string) => ScannedDocument | undefined;
}

/**
 * Opens the content tree of a project.
 *
 * @param {ProjectConfig} config - Resolved project configuration
 * @returns {Workspace} Scanned tree with a registry rebuilt after every change
 */
export function openWorkspace(config: ProjectConfig): Workspace {
  const scanned = new Map<string, ScannedDocument>();
  let registry: Registry | null = null;
  const toContentPath = (absolutePath: string): string | null => {
    const path = relative(config.contentRoot, absolutePath).replaceAll('\\', '/');
    return path === '' || path.startsWith('..') || /^[a-zA-Z]:/.test(path) ? null : path;
  };
  for (const file of listContentFiles(config.contentRoot)) {
    const path = toContentPath(file);
    if (path !== null) scanned.set(path, scanDocument(path, readFileSync(file, 'utf8')));
  }
  const current = (): Registry => (registry ??= buildRegistry([...scanned.values()], config.vocabulary));
  return {
    config,
    registry: current,
    documents: () => [...scanned.values()],
    toContentPath,
    toAbsolutePath: (contentPath) => join(config.contentRoot, contentPath),
    update: (contentPath, text) => {
      const document = scanDocument(contentPath, text);
      scanned.set(contentPath, document);
      registry = null;
      return document;
    },
    remove: (contentPath) => {
      scanned.delete(contentPath);
      registry = null;
    },
    lint: (contentPath) => {
      const document = scanned.get(contentPath);
      return document ? lintDocument(document, current(), config.settings) : [];
    },
    get: (contentPath) => scanned.get(contentPath),
  };
}
