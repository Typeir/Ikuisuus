/**
 * @fileoverview Monster Feature Metadata Generator
 * @description Reads `.sheet.mdx` monster files, classifies sections, extracts
 * MonsterFeature records, and appends a `features` subsection to each record in
 * existing `.metadata.json` files.
 *
 * @module scripts/metadata/generateFeatureMetadata
 * @version 2.0.0
 * @author Typeir
 * @since 2026-04-14
 */

import { createLogger } from '@/lib/logging/logger';
import type { MonsterFeature } from '@/lib/types/feature';
import { normalizeStatlet } from './extraction/statletNormalizer';
import fs from 'fs/promises';
import path from 'path';
import { getMatchingFiles } from '@/lib/utils/getMatchingFiles';
import {
    blankFrontmatter,
    endTimer,
    filePathToSlug,
    getMetadataBackend,
    readLines,
    runWithCli,
    safeWriteFile,
    startTimer,
} from '.';
import { CLASSIFIER } from './extraction/featurePatterns';
import { applyMetaHandler } from './extraction/metaHandlers';
import { findMetaForFeature, parseMetaTags } from './extraction/metaTagParser';
import { extractDeclaredDeeds } from './extraction/monsterDeclaredDeeds';
import {
    extractDeedActs,
    extractDeedLair,
    extractDeedPhases,
    extractDeedStratagems,
} from './extraction/monsterDeedExtractor';
import {
    extractActions,
    extractSpellcasting,
    extractTraits,
} from './extraction/monsterFeatureExtractor';
import { featureId } from './extraction/monsterMultiattackExtractor';
import {
    classifySections,
    type MonsterSection,
} from './extraction/monsterSectionClassifier';
import { plain } from './textUtils';

const log = createLogger({ component: 'FeatureMetadataGenerator' });

/**
 * Maps a classified section to an extraction function.
 *
 * @param {MonsterSection} section - Classified section
 * @param {string[]} lines - All lines of the sheet, for sections whose numbers
 * live on the enclosing block's opening tag
 * @returns {MonsterFeature[]} Extracted features from this section
 */
function extractFeaturesFromSection(
  section: MonsterSection,
  lines: string[],
): MonsterFeature[] {
  switch (section.type) {
    case 'traits':
      return extractTraits(section);
    case 'actions':
      return extractActions(section, 'action');
    case 'attacks':
      return extractActions(section, 'attack');
    /* A v2 sheet files its Actions and Attacks under Features, and those open
       sections of their own. What is left is whatever was written directly
       beneath the heading, which stands on its own like a trait does. */
    case 'features':
      return extractTraits(section);
    case 'minor_actions':
      return extractActions(section, 'minor_action');
    case 'reactions':
      return extractActions(section, 'reaction');
    case 'deeds':
      return extractDeclaredDeeds(section);
    case 'deed_act':
      return extractDeedActs(section);
    case 'deed_stratagem':
      return extractDeedStratagems(section);
    case 'deed_lair':
      return extractDeedLair(section);
    case 'deed_phase':
      return extractDeedPhases(section);
    case 'spellcasting': {
      const spell = extractSpellcasting(section, lines);
      return spell ? [spell] : [];
    }
    case 'bloodrage':
      return extractActions(section, 'minor_action');
    default:
      return [];
  }
}

/**
 * Resolves multiattack_refs on features that have a multiattack token.
 *
 * @param {MonsterFeature[]} features - All extracted features for one monster
 * @param {string} slug - Monster slug for ID generation
 */
function resolveMultiattackRefs(
  features: MonsterFeature[],
  slug: string,
): void {
  for (const feat of features) {
    if (!feat.multiattack) continue;
    const refs: { id: string; count: number }[] = [];
    for (const atk of feat.multiattack.attacks) {
      const matchedFeat = features.find(
        (f) =>
          f.id !== feat.id &&
          f.name.toLowerCase().includes(atk.name.toLowerCase()),
      );
      if (matchedFeat) {
        refs.push({ id: matchedFeat.id, count: atk.count });
      } else {
        refs.push({ id: featureId(slug, atk.name), count: atk.count });
      }
    }
    if (refs.length > 0) feat.multiattack_refs = refs;
  }
}

/**
 * Extracts all features from a monster .sheet.mdx file.
 *
 * @param {string} filePath - Absolute path to the .sheet.mdx file
 * @returns {Promise<MonsterFeature[]>} Array of extracted features
 */
export async function parseMonsterFeatures(
  filePath: string,
): Promise<MonsterFeature[]> {
  const raw = await fs.readFile(filePath, 'utf8');
  return parseMonsterFeaturesSource(raw, filePathToSlug(filePath));
}

/**
 * Extracts features from raw sheet source, no file read.
 *
 * @param {string} raw - Complete sheet text including frontmatter
 * @param {string} slug - Monster slug for feature IDs
 * @param {{ statlet?: { start: number; end: number } }} [options] - `statlet` normalizes that de-quoted line range into section grammar first
 * @returns {MonsterFeature[]} Extracted features
 */
export function parseMonsterFeaturesSource(
  raw: string,
  slug: string,
  options?: { statlet?: { start: number; end: number } },
): MonsterFeature[] {
  const lines = readLines(blankFrontmatter(raw));
  if (options?.statlet) {
    normalizeStatlet(lines, options.statlet.start, options.statlet.end);
  }

  const sections = classifySections(lines);

  const features: MonsterFeature[] = [];
  for (const section of sections) {
    const extracted = extractFeaturesFromSection(section, lines);
    for (const feat of extracted) {
      feat.id = featureId(slug, feat.name);
      if (!feat.source) {
        feat.source = {
          start: section.startLine,
          end: section.endLine,
          archetype: [
            'deed_act',
            'deed_stratagem',
            'deed_lair',
            'deed_phase',
          ].includes(section.type)
            ? 'M'
            : 'H',
        };
      }
      features.push(feat);
    }
  }

  resolveMultiattackRefs(features, slug);

  /* `heading` = rendered heading text when it differs from `name`. */
  for (const feat of features) {
    const line = feat.source ? lines[feat.source.start] : undefined;
    const match = line?.match(CLASSIFIER.heading);
    if (!match) continue;
    const heading = plain(match[2]);
    if (heading && heading !== feat.name) feat.heading = heading;
  }

  const bodyMap = buildFeatureBodyMap(sections, slug, lines);

  const metaDirectives = parseMetaTags(raw);
  if (metaDirectives.length > 0) {
    for (const feat of features) {
      const meta = findMetaForFeature(metaDirectives, feat.id);
      if (meta) {
        feat.meta = meta.attrs;
        const handlerName = meta.attrs.customHandler;
        if (handlerName) {
          applyMetaHandler(
            feat,
            bodyMap.get(feat.id) ?? '',
            handlerName,
            meta.attrs,
          );
        }
      }
    }
  }

  return features;
}

/**
 * Builds a map from feature ID to body text for handler dispatch.
 *
 * @param {MonsterSection[]} sections - Classified sections
 * @param {string} slug - Monster slug for ID generation
 * @param {string[]} lines - All lines of the sheet
 * @returns {Map<string, string>} Feature ID → body text
 */
function buildFeatureBodyMap(
  sections: MonsterSection[],
  slug: string,
  lines: string[],
): Map<string, string> {
  const map = new Map<string, string>();
  for (const section of sections) {
    const extracted = extractFeaturesFromSection(section, lines);
    for (const feat of extracted) {
      const id = featureId(slug, feat.name);
      if (feat.source) {
        const sliceStart = feat.source.start - section.startLine - 1;
        const sliceEnd = feat.source.end - section.startLine - 1;
        map.set(id, section.lines.slice(sliceStart, sliceEnd).join('\n'));
      } else {
        map.set(id, section.lines.join('\n'));
      }
    }
  }
  return map;
}

/**
 * Appends features to all monster .metadata.json files.
 *
 * @param {object} [options] - Optional configuration
 * @param {string} [options.contentDir] - Override content directory
 * @param {string} [options.fileFilter] - Filter to a single .sheet.mdx filename
 * @returns {Promise<void>}
 */
async function main(
  options: { contentDir?: string; fileFilter?: string } = {},
): Promise<void> {
  const timerKey = 'feature-metadata-append';
  startTimer(timerKey);

  const backend = getMetadataBackend();
  const contentDir =
    options.contentDir ||
    (backend === 'pg'
      ? path.resolve(__dirname, '..', '..', '.meta', 'en', 'monsters')
      : path.resolve(
          __dirname,
          '..',
          '..',
          'src',
          'content',
          'en',
          'monsters',
        ));

  let metadataFiles = await getMatchingFiles(contentDir, /\.metadata\.json$/);

  if (options.fileFilter) {
    const sheetName = options.fileFilter.replace(/\.sheet\.mdx$/i, '');
    metadataFiles = metadataFiles.filter((f) =>
      path.basename(f).startsWith(sheetName),
    );
    log.message(
      `Filtered to ${metadataFiles.length} metadata file(s) matching "${options.fileFilter}"`,
    );
  }

  log.message(`Found ${metadataFiles.length} metadata files to enrich`);

  let totalFeatures = 0;
  let filesUpdated = 0;

  const results = await Promise.allSettled(
    metadataFiles.map(async (metaPath) => {
      const metaRaw = await fs.readFile(metaPath, 'utf8');
      const metadata = JSON.parse(metaRaw);
      const metaFile: string = Array.isArray(metadata)
        ? (metadata[0]?.file ?? '')
        : (metadata.file ?? '');
      const sheetPath =
        backend === 'pg' && metaFile
          ? path.resolve(__dirname, '..', '..', metaFile)
          : metaPath.replace(/\.metadata\.json$/, '.sheet.mdx');

      try {
        await fs.access(sheetPath);
      } catch {
        log.debug('No .sheet.mdx found for metadata file', { metaPath });
        return;
      }
      const features = await parseMonsterFeatures(sheetPath);
      totalFeatures += features.length;

      if (Array.isArray(metadata)) {
        for (const record of metadata) {
          const bStart = record.blockStart as number | undefined;
          const bEnd = record.blockEnd as number | undefined;
          if (bStart !== undefined && bEnd !== undefined) {
            record.features = features.filter(
              (f) =>
                f.source && f.source.start >= bStart && f.source.start < bEnd,
            );
          } else {
            record.features = features;
          }
        }
      } else {
        metadata.features = features;
      }

      await safeWriteFile(metaPath, JSON.stringify(metadata, null, 2));
      filesUpdated++;
    }),
  );

  const failures = results.filter((r) => r.status === 'rejected');
  if (failures.length > 0) {
    for (const f of failures) {
      log.error('Feature extraction failed', {
        error: (f as PromiseRejectedResult).reason,
      });
    }
  }

  log.message(
    `✅ Appended ${totalFeatures} features to ${filesUpdated} metadata files`,
  );
  endTimer(timerKey);
}

const isDirectRun =
  import.meta.url === `file://${process.argv[1]}` ||
  import.meta.url === new URL(`file://${process.argv[1]}`).href;

if (isDirectRun) {
  runWithCli(main).catch((error: any) => {
    log.error('Fatal error during feature metadata generation', {
      error: (error as Error).message,
      stack: (error as Error).stack,
    });
    process.exit(1);
  });
}

export { main };

