/**
 * @fileoverview Collects the terms the consistency check compares with.
 *
 * @module scripts/metadata/consistency/checkTerms
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { keywordTemplateId } from '@/lib/md/keywordIndex';
import { extractProducedKeys } from '@/lib/md/keywordIndexRegistry';
import { anchorSlug } from '@/modules/library/domain/anchorSlug';
import { promises as fs } from 'fs';
import { corpusFiles } from '../golden/corpus';
import { grammarVocabulary } from '../golden/vocabulary';
import type { SharedData } from '../sharedData';
import type { CheckTerms } from './types';

/** Keywords the sentence templates use. */
const TEMPLATE_KEYWORDS = ['resist', 'briefly'];

/** Key of the index with its namespace and its anchor. */
const INDEX_KEY = /^kw-([^-]*)-(.+)$/;

/** Namespace the index gives a keyword without one. */
const BARE = keywordTemplateId(undefined, '').match(/^kw-(.*)-$/)?.[1];

/**
 * Writes a keyword reference as the check compares it.
 *
 * @param {string | undefined} namespace - Namespace of the reference
 * @param {string} value - Keyword
 * @returns {string} `namespace:anchor`, or the anchor alone
 */
export function keywordKey(
  namespace: string | undefined,
  value: string,
): string {
  const anchor = anchorSlug(value);
  return namespace ? `${namespace}:${anchor}` : anchor;
}

/**
 * Reads a key of the keyword index.
 *
 * @param {string} key - Key
 * @returns {string[]} The keyword as the check compares it, nothing for another form
 */
function readIndexKey(key: string): string[] {
  const [, namespace, anchor] = key.match(INDEX_KEY) ?? [];
  if (!anchor) return [];
  return [keywordKey(namespace === BARE ? undefined : namespace, anchor)];
}

/**
 * Collects the terms from the shared data and the keyword index of the content.
 *
 * @param {SharedData} sharedData - Shared data
 * @returns {Promise<CheckTerms>} Terms
 */
export async function loadCheckTerms(
  sharedData: SharedData,
): Promise<CheckTerms> {
  const files = await corpusFiles([]);
  const keys = await Promise.all(
    files.map(async (file) =>
      extractProducedKeys(await fs.readFile(file, 'utf8')),
    ),
  );
  return {
    ...grammarVocabulary(sharedData),
    keywords: new Set([...TEMPLATE_KEYWORDS, ...keys.flat().flatMap(readIndexKey)]),
  };
}
