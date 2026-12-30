/**
 * @fileoverview Parse metadata from raw MDX source.
 * @description Route (path, content) to matching parser; no disk access.
 *
 * @module scripts/metadata/sourceParser
 * @version 1.0.0
 * @author Typeir
 * @since 2026-08-15
 */

import matter from 'gray-matter';
import { parseHeirloomSource } from './generateHeirloomMetadata';
import { parseMonsterSource } from './generateMonsterMetadata';
import { projectMaterial } from './generateMaterialMetadata';
import { projectSpell } from './generateSpellMetadata';
import { projectTrinket } from './generateTrinketMetadata';
import { compileGolden } from './golden/compileGolden';
import type { Projection } from './golden/goldenFile';
import type { GoldenRecord } from './golden/types';
import { pageTitle, proseView, sourceOfRecord } from './golden/views';
import type { SharedData } from './sharedData';
import { applyAuthoredAspects, extractAllTags } from './taggingUtils';

/**
 * Content kinds the dispatcher recognizes.
 */
export type SourceContentKind =
  | 'monster'
  | 'heirloom'
  | 'spell'
  | 'trinket'
  | 'material'
  | 'generic';

/**
 * Result of a source parse.
 *
 * @property {SourceContentKind} kind - Parser the path routed to
 * @property {object[]} records - Parsed records; one per stat block for monsters, one otherwise
 */
export interface SourceParseResult {
  kind: SourceContentKind;
  records: object[];
}

/**
 * Extractor names a file may declare in frontmatter (`extractor: spell`),
 * for content living outside its kind's folder (adventures
 */
const DECLARED_EXTRACTORS: Readonly<Record<string, SourceContentKind>> = {
  monster: 'monster',
  heirloom: 'heirloom',
  spell: 'spell',
  trinket: 'trinket',
  material: 'material',
};

/**
 * Frontmatter `contentType:` values (plural site taxonomy) mapped to parser
 * kinds, for buffers with no file path yet.
 */
const CONTENT_TYPE_KINDS: Readonly<Record<string, SourceContentKind>> = {
  monsters: 'monster',
  heirlooms: 'heirloom',
  spells: 'spell',
  trinkets: 'trinket',
  materials: 'material',
};

/**
 * Stand-in paths per kind so slug and org-tag derivation works when the
 * buffer has no destination yet.
 */
const FALLBACK_PATHS: Readonly<Record<SourceContentKind, string>> = {
  monster: 'src/content/en/monsters/untitled.sheet.mdx',
  heirloom: 'src/content/en/heirlooms/untitled.heirloom.mdx',
  spell: 'src/content/en/spells/untitled.mdx',
  trinket: 'src/content/en/trinkets/untitled.trinket.mdx',
  material: 'src/content/en/items/materials/untitled.material.mdx',
  generic: 'src/content/en/untitled.mdx',
};

/**
 * Detects the content kind of a repo path.
 *
 * @param {string} filePath - Repo-relative or absolute content path
 * @returns {SourceContentKind} The kind
 */
export function kindOfPath(filePath: string): SourceContentKind {
  const normalized = filePath.replace(/\\/g, '/').toLowerCase();
  if (normalized.endsWith('.sheet.mdx')) return 'monster';
  if (normalized.endsWith('.heirloom.mdx')) return 'heirloom';
  if (normalized.endsWith('.trinket.mdx')) return 'trinket';
  if (normalized.endsWith('.material.mdx')) return 'material';
  if (normalized.includes('/spells/') && normalized.endsWith('.mdx')) {
    return 'spell';
  }
  return 'generic';
}

/**
 * Resolves the content kind of a source.
 *
 * @param {string} raw - Complete file text including frontmatter
 * @param {string} [filePath] - Repo-relative content path, when known
 * @returns {SourceContentKind} The kind
 */
export function kindOfSource(raw: string, filePath = ''): SourceContentKind {
  const frontmatter = matter(raw).data ?? {};
  const declared = frontmatter.extractor;
  if (typeof declared === 'string') {
    const kind = DECLARED_EXTRACTORS[declared.trim().toLowerCase()];
    if (kind) return kind;
  }
  const contentType = frontmatter.contentType;
  if (typeof contentType === 'string') {
    const kind = CONTENT_TYPE_KINDS[contentType.trim().toLowerCase()];
    if (kind) return kind;
  }
  return filePath ? kindOfPath(filePath) : 'generic';
}

/**
 * Projects a page of no known kind to its title and tags.
 *
 * @param {GoldenRecord} golden - Golden record
 * @param {string} filePath - Path of the file
 * @param {SharedData} sharedData - Shared game data
 * @returns {object} Slug, title and tags
 */
function projectGeneric(
  golden: GoldenRecord,
  filePath: string,
  sharedData: SharedData,
): object {
  const { slug, blocks, frontmatter } = golden;
  return {
    slug,
    title: pageTitle(blocks),
    tags: applyAuthoredAspects(
      extractAllTags(proseView(blocks), filePath, sharedData, {
        source: sourceOfRecord(golden),
      }),
      frontmatter,
    ),
  };
}

/** Projection of each kind. */
const PROJECTIONS: Readonly<
  Record<Exclude<SourceContentKind, 'monster' | 'heirloom'>, Projection<object>>
> = {
  spell: projectSpell,
  trinket: projectTrinket,
  material: projectMaterial,
  generic: projectGeneric,
};

/**
 * Parses metadata records from raw MDX source.
 *
 * @description A source that does not compile is read as plain markdown
 *
 * @param {string} raw - Complete file text including frontmatter
 * @param {string} filePath - Path the source belongs to; '' for unsaved buffers
 * @param {SharedData} sharedData - Shared game data
 * @returns {SourceParseResult} Parsed records and the kind they came from
 */
export function parseMetadataFromSource(
  raw: string,
  filePath: string,
  sharedData: SharedData,
): SourceParseResult {
  const kind = kindOfSource(raw, filePath);
  if (!filePath) filePath = FALLBACK_PATHS[kind];

  switch (kind) {
    case 'monster':
      return { kind, records: parseMonsterSource(raw, filePath, sharedData) };
    case 'heirloom':
      return {
        kind,
        records: [parseHeirloomSource(raw, filePath, sharedData)],
      };
    default: {
      const { record } = compileGolden(raw, filePath, sharedData, {
        kind,
        lenient: true,
      });
      return {
        kind,
        records: [PROJECTIONS[kind](record, filePath, sharedData)],
      };
    }
  }
}
