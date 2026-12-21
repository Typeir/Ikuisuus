/**
 * @fileoverview Spell Metadata Generator
 * @description Parses Damocles spell entries in MDX format.
 *
 * @module scripts/metadata/generateSpellMetadata
 * @version 2.0.0
 * @author Typeir
 * @since 2026-03-14
 */

import { createLogger } from '@/lib/logging/logger';
import { promises as fs } from 'fs';
import matter from 'gray-matter';
import path from 'path';
import {
  GameData,
  filePathToSlug,
  parseDescription,
  parseTitle,
  runGenerator,
  runWithCli,
  type SharedData,
  type StorageAdapter,
} from '.';
import { extractDerivedAspects, extractStrataTags } from './aspectExtractors';
import { readSpellSource } from './spellSource';
import { MONSTER_MECHANICS } from './taggingPatterns';
import {
  applyAuthoredAspects,
  extractDamageTags,
  extractOrganizationalTags,
  stripCitations,
} from './taggingUtils';
import { SPELL_TAGS } from './spellPatterns';

const log = createLogger({ component: 'SpellMetadataGenerator' });

/**
 * Generates gameplay tags from spell content.
 *
 * @param {string} fullText - Complete spell text
 * @param {object} metadata - Parsed spell metadata
 * @param {SharedData} sharedData - Shared game data
 * @returns {string[]} Deduplicated tag array
 */
function generateSpellTags(
  fullText: string,
  metadata: Record<string, unknown>,
  sharedData: SharedData,
): string[] {
  const tags: string[] = [];
  const prose = stripCitations(fullText).replace(/[*_]+/g, ' ');
  const lowerText = prose.toLowerCase();

  if (metadata.level !== undefined) {
    tags.push(
      metadata.level === 0 ? 'level:cantrip' : `level:${metadata.level}`,
    );
  }
  /* `school:` is authored in frontmatter, not derived. */
  if (metadata.quality)
    tags.push(`rarity:${(metadata.quality as string).toLowerCase()}`);
  if (metadata.concentration) tags.push('tempo:sustained');
  if (
    metadata.duration &&
    !/instant/i.test(String(metadata.duration)) &&
    !metadata.concentration
  ) {
    tags.push('tempo:persistent');
  }
  if (metadata.verbal) tags.push('component:verbal');
  if (metadata.somatic) tags.push('component:somatic');
  if (metadata.material) tags.push('component:material');

  tags.push(...extractDamageTags(prose, sharedData));

  const conditions = GameData.getConditions(sharedData);
  for (const condition of conditions) {
    if (new RegExp(`\\b${condition}\\b`, 'i').test(lowerText))
      tags.push(`condition:${condition.toLowerCase()}`);
  }

  const mechanics = GameData.getMechanicTypes(sharedData);
  for (const mechanic of mechanics) {
    if (new RegExp(`\\b${mechanic}\\b`, 'i').test(lowerText))
      tags.push(`mechanic:${mechanic.toLowerCase()}`);
  }

  if (MONSTER_MECHANICS.shapeshifting.test(prose)) {
    tags.push('mechanic:shapeshifting');
  }

  if (metadata.ritual || SPELL_TAGS.ritual.test(prose))
    tags.push('tempo:ritual');
  if (SPELL_TAGS.aoeShape.test(prose)) tags.push('delivery:area');

  tags.push(...extractDerivedAspects(prose, sharedData));
  tags.push(...extractStrataTags(tags, sharedData));

  const abilities = GameData.getAbilities(sharedData);
  for (const ability of abilities) {
    if (
      new RegExp(
        `\\b(?:${ability.long}|${ability.short})\\s+saving\\s+throw\\b`,
        'i',
      ).test(fullText)
    ) {
      tags.push(`save:${ability.short.toLowerCase()}`);
    }
  }

  return Array.from(new Set(tags));
}

/**
 * Parses a single spell MDX file and extracts metadata.
 *
 * @param {string} filePath - Path to spell .mdx file
 * @param {SharedData} sharedData - Shared game data
 * @returns {Promise<object>} Parsed spell metadata
 */
async function parseSpellFile(
  filePath: string,
  sharedData: SharedData,
): Promise<object> {
  return parseSpellSource(
    await fs.readFile(filePath, 'utf8'),
    filePath,
    sharedData,
  );
}

/**
 * Parses spell metadata from raw MDX source, no file read.
 *
 * @param {string} raw - Complete file text including frontmatter
 * @param {string} filePath - Path the source belongs to, for slug and org tags
 * @param {SharedData} sharedData - Shared game data
 * @returns {object} Parsed spell metadata
 */
export function parseSpellSource(
  raw: string,
  filePath: string,
  sharedData: SharedData,
): object {
  const { data: frontmatter, content: authored } = matter(raw);
  const read = readSpellSource(authored, sharedData);
  const content = read.prose;
  const lines = content.split('\n');
  const source =
    typeof frontmatter.source === 'string' ? frontmatter.source : undefined;

  const slug = filePathToSlug(filePath);
  const title = parseTitle(lines);

  const {
    header: headerData,
    properties,
    components,
    spellLists,
    ritual,
  } = read;
  const description = parseDescription(content);

  const tags = applyAuthoredAspects(
    Array.from(
      new Set([
        ...generateSpellTags(
          content,
          {
            ...headerData,
            ...properties,
            ...components,
            ritual,
          },
          sharedData,
        ),
        ...extractOrganizationalTags(filePath, process.cwd(), source),
      ]),
    ).sort(),
    frontmatter,
  );

  const relativePath = path
    .relative(process.cwd(), filePath)
    .replace(/\\/g, '/');

  const metadata: Record<string, unknown> = {
    slug,
    title,
    file: relativePath,
    link: `/library/spells/${slug}`,
    ...headerData,
    ...properties,
    components: Object.keys(components).length ? components : undefined,
    tags,
    ...(source && { source }),
  };

  if (spellLists.length > 0) {
    metadata.spellLists = spellLists;
  }

  if (description) {
    metadata.description = description;
  }

  return metadata;
}

/**
 * Main generator function.
 *
 * @param {object} [options] - Configuration
 * @param {string} [options.contentDir] - Override content directory
 * @param {RegExp} [options.filePattern] - Override file pattern
 * @param {StorageAdapter} [options.storage] - Optional DB storage
 * @returns {Promise<void>}
 */
async function generateSpellMetadata(
  options: {
    contentDir?: string;
    filePattern?: RegExp;
    storage?: StorageAdapter;
  } = {},
): Promise<void> {
  await runGenerator({
    name: 'Spell Metadata Generator',
    contentType: 'spells',
    filePattern: options.filePattern || /\.spell\.mdx$/i,
    parseFile: parseSpellFile,
    contentDir: options.contentDir,
    storage: options.storage,
    metadataVersion: '2.0.1',
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runWithCli(generateSpellMetadata).catch((error) => {
    log.error('Fatal error during spell metadata generation', {
      error: (error as Error).message,
      stack: (error as Error).stack,
    });
    process.exit(1);
  });
}

export { generateSpellMetadata, generateSpellMetadata as main, parseSpellFile };
