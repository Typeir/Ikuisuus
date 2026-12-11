/**
 * @fileoverview Reads the vocations, spells and snapshot note authored in the labs trees MDX pages.
 *
 * @module modules/labs-trees/infrastructure/treesSource
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import 'server-only';

import { existsSync, readdirSync, readFileSync, statSync } from 'fs';
import path from 'path';
import { LABS_CONTENT_DIR } from '@/modules/labs/infrastructure/labsContent';
import type { TreesCorpus } from '../domain/types';
import { findElements, parseMdxElements, type MdxElement } from './mdxElements';
import { readOvercast, readSpell } from './spellElements';
import { readVocation } from './vocationElements';
import { textAttr } from './elementAttrs';

/**
 * Folder of the trees pages.
 *
 * @type {string}
 */
export const TREES_DIR = path.join(LABS_CONTENT_DIR, 'trees');

/**
 * Subfolder that holds the spell pages.
 *
 * @type {string}
 */
const SPELLS_SUBDIR = 'spells';

/**
 * Subfolder of the spell pages that holds the spell data files, which are not routes.
 *
 * @type {string}
 */
const SPELL_DATA_SUBDIR = '_data';

/**
 * Corpus last read, with the file stamp it was read at.
 *
 * @type {{ stamp: string; corpus: TreesCorpus } | null}
 */
let cached: { stamp: string; corpus: TreesCorpus } | null = null;

/**
 * Lists the MDX files directly inside a folder, sorted by name.
 *
 * @param {string} dir - Folder.
 * @returns {string[]} Absolute file paths; empty when the folder is missing.
 */
function mdxFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.mdx'))
    .sort()
    .map((f) => path.join(dir, f));
}

/**
 * Lists every trees page, spells page and spell data file.
 *
 * @param {string} dir - Trees folder.
 * @returns {string[]} Absolute file paths.
 */
function corpusFiles(dir: string): string[] {
  const spells = path.join(dir, SPELLS_SUBDIR);
  return [
    ...mdxFiles(dir),
    ...mdxFiles(spells),
    ...mdxFiles(path.join(spells, SPELL_DATA_SUBDIR)),
  ];
}

/**
 * Builds the corpus from the parsed elements of every page.
 *
 * @param {readonly MdxElement[]} elements - Outermost elements of every page, in file order.
 * @returns {TreesCorpus} The corpus.
 */
export function corpusFromElements(
  elements: readonly MdxElement[],
): TreesCorpus {
  const [snapshot] = findElements(elements, 'TreesSnapshot');
  const spells = findElements(elements, 'TierSpell')
    .map(readSpell)
    .sort((a, b) => a.catalogue - b.catalogue)
    .map((s) => s.spell);
  return {
    generated: snapshot ? textAttr(snapshot, 'generated') : '',
    footer: snapshot ? snapshot.text : '',
    vocations: findElements(elements, 'TreeVocation').map(readVocation),
    spells,
    overcasts: findElements(elements, 'SpellOvercast').map(readOvercast),
  };
}

/**
 * Reads and parses every page of the trees folder.
 *
 * @param {string} [dir] - Trees folder.
 * @returns {TreesCorpus} The corpus.
 */
export function readTreesCorpus(dir: string = TREES_DIR): TreesCorpus {
  return corpusFromElements(
    corpusFiles(dir).flatMap((file) =>
      parseMdxElements(readFileSync(file, 'utf-8')),
    ),
  );
}

/**
 * Returns the corpus, read again only when a page file changed.
 *
 * @param {string} [dir] - Trees folder.
 * @returns {TreesCorpus} The corpus.
 */
export function loadTreesCorpus(dir: string = TREES_DIR): TreesCorpus {
  const stamp = corpusFiles(dir)
    .map((file) => `${file}:${statSync(file).mtimeMs}`)
    .join('|');
  if (cached?.stamp !== stamp) cached = { stamp, corpus: readTreesCorpus(dir) };
  return cached.corpus;
}
