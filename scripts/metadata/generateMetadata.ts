/**
 * @fileoverview Metadata Generation Orchestrator
 * @description Coordinates metadata generation across all content types.
 *
 * @module scripts/metadata/generateMetadata
 * @version 3.0.0
 * @author Typeir
 * @since 2026-03-14
 */

import { createLogger } from '@/lib/logging/logger';
import { getMatchingFiles } from '@/lib/utils/getMatchingFiles';
import { existsSync } from 'fs';
import path from 'path';
import type { StorageAdapter } from '.';
import { main as generateBloodline } from './generateBloodlineMetadata';
import { main as generateFeat } from './generateFeatMetadata';
import { main as generateHeirloom } from './generateHeirloomMetadata';
import { main as generateMaterial } from './generateMaterialMetadata';
import { main as generateMonster } from './generateMonsterMetadata';
import { main as generateRules } from './generateRulesMetadata';
import { main as generateSpecialization } from './generateSpecializationMetadata';
import { main as generateSpell } from './generateSpellMetadata';
import { main as generateTrinket } from './generateTrinketMetadata';
import { main as generateVocation } from './generateVocationMetadata';
import { main as generateWorld } from './generateWorldMetadata';

const log = createLogger({ component: 'MetadataOrchestrator' });

/**
 * Configuration for a content type generator.
 *
 * @property {string} dir - Relative content directory
 * @property {RegExp} pattern - File matching pattern
 * @property {(options: GeneratorOptions) => Promise<void>} generate - Generator
 * @property {boolean} [optional] - Whether the directory may be absent
 * @property {string} contentType - Content type classification
 * @property {string} subType - Content sub-type
 */
interface ContentTypeConfig {
  dir: string;
  pattern: RegExp;
  generate: (options: GeneratorOptions) => Promise<void>;
  optional?: boolean;
  contentType: string;
  subType: string;
}

const CONTENT_TYPES: Record<string, ContentTypeConfig> = {
  monsters: {
    dir: 'src/content/en/monsters',
    pattern: /\.sheet\.mdx$/,
    generate: generateMonster,
    optional: true,
    contentType: 'monster',
    subType: 'sheet',
  },
  heirlooms: {
    dir: 'src/content/en/items/heirlooms',
    pattern: /\.heirloom\.mdx$/,
    generate: generateHeirloom,
    optional: true,
    contentType: 'item',
    subType: 'heirloom',
  },
  spells: {
    dir: 'src/content/en/spells',
    pattern: /\.spell\.mdx$/,
    generate: generateSpell,
    contentType: 'spell',
    subType: 'standard',
  },
  trinkets: {
    dir: 'src/content/en/items/trinkets',
    pattern: /\.trinket\.mdx$/,
    generate: generateTrinket,
    contentType: 'trinket',
    subType: 'consumable',
  },
  materials: {
    dir: 'src/content/en/items/materials',
    pattern: /\.material\.mdx$/,
    generate: generateMaterial,
    optional: true,
    contentType: 'material',
    subType: 'reagent',
  },
  bloodlines: {
    dir: 'src/content/en/character-creation/bloodlines',
    pattern: /\.bloodline\.mdx$/,
    generate: generateBloodline,
    contentType: 'character-creation',
    subType: 'bloodline',
  },
  vocations: {
    dir: 'src/content/en/character-creation/vocations',
    pattern: /\.vocation\.mdx$/,
    generate: generateVocation,
    contentType: 'character-creation',
    subType: 'vocation',
  },
  specializations: {
    dir: 'src/content/en/character-creation/vocations',
    pattern: /\.specialization\.mdx$/,
    generate: generateSpecialization,
    contentType: 'character-creation',
    subType: 'specialization',
  },
  feats: {
    dir: 'src/content/en/character-creation/feats',
    pattern: /\.feat\.mdx$/,
    generate: generateFeat,
    contentType: 'character-creation',
    subType: 'feat',
  },
  world: {
    dir: 'src/content/en/world',
    pattern: /\.lore\.mdx$/,
    generate: generateWorld,
    contentType: 'world',
    subType: 'lore',
  },
  rules: {
    dir: 'src/content/en/rules',
    pattern: /\.rule\.mdx$/,
    generate: generateRules,
    contentType: 'rules',
    subType: 'rule',
  },
  /**
   * ==========================================================================
   * !!!
   */
  boons: {
    dir: 'src/content/en/character-creation/bloodlines',
    pattern: /\.boon\.mdx$/,
    generate: generateRules,
    contentType: 'rules',
    subType: 'boon',
  },
  'vocation-rules': {
    dir: 'src/content/en/character-creation/vocations',
    pattern: /\.rule\.mdx$/,
    generate: generateRules,
    contentType: 'rules',
    subType: 'rule',
  },
  tools: {
    dir: 'src/content/en/items/tools',
    pattern: /\.tool\.mdx$/,
    generate: generateRules,
    contentType: 'rules',
    subType: 'tool',
  },
};

/**
 * Generator options passed to individual generators.
 *
 * @property {string} [contentDir] - Override content directory
 * @property {RegExp} [filePattern] - Override file pattern
 * @property {StorageAdapter} [storage] - Optional DB storage
 */
interface GeneratorOptions {
  contentDir?: string;
  filePattern?: RegExp;
  storage?: StorageAdapter;
  fileFilter?: string;
}

/** Flag names of each type beside its key. */
const FLAG_ALIASES: Readonly<Record<string, string>> = {
  monster: 'monsters',
  heirloom: 'heirlooms',
  spell: 'spells',
  trinket: 'trinkets',
  material: 'materials',
  bloodline: 'bloodlines',
  vocation: 'vocations',
  specialization: 'specializations',
  feat: 'feats',
  lore: 'world',
  rule: 'rules',
  boon: 'boons',
  tool: 'tools',
};

/**
 * Central metadata generation orchestrator.
 */
class MetadataOrchestrator {
  /**
   * Parse CLI arguments to determine which generators to run.
   *
   * @param {string[]} args - Arguments
   * @returns {string[] | null} Content types to generate, or null for all
   * @throws {Error} When an argument is unknown or `--file` has no name
   */
  static parseArgs(args: string[]): string[] | null {
    const types: string[] = [];
    for (let at = 0; at < args.length; at += 1) {
      const arg = args[at];
      if (arg === '--persist') continue;
      if (arg === '--file') {
        at += 1;
        if (!args[at] || args[at].startsWith('--')) {
          throw new Error('--file needs a file name');
        }
        continue;
      }
      const name = arg.replace(/^--/, '');
      const type = FLAG_ALIASES[name] ?? name;
      if (!arg.startsWith('--') || !Object.hasOwn(CONTENT_TYPES, type)) {
        throw new Error(`Unknown argument: ${arg}`);
      }
      types.push(type);
    }
    return types.length > 0 ? types : null;
  }

  /**
   * Run a specific metadata generator.
   *
   * @param {string} contentType - Content type key
   * @param {GeneratorOptions} [options] - Generator options
   * @returns {Promise<void>}
   */
  async runSpecificGenerator(
    contentType: string,
    options: GeneratorOptions = {},
  ): Promise<void> {
    const config = CONTENT_TYPES[contentType];
    if (!config) throw new Error(`Unknown content type: ${contentType}`);
    const contentDir = options.contentDir ?? path.resolve(config.dir);
    if (!existsSync(contentDir)) {
      if (!config.optional) {
        throw new Error(`${contentType}: ${config.dir} does not exist`);
      }
      log.warning(`Skipped ${contentType}: ${config.dir} does not exist`);
      return;
    }

    if (!options.fileFilter && !config.optional) {
      const files = await getMatchingFiles(contentDir, config.pattern, true);
      if (files.length === 0) {
        throw new Error(`${contentType}: ${config.dir} has no file of the type`);
      }
    }

    log.message(`Running ${contentType} generator`);
    await config.generate({
      ...options,
      contentDir,
      filePattern: config.pattern,
    });
  }

  /**
   * Refuses a file name no content type has.
   *
   * @param {string[]} types - Content types
   * @param {string} name - File name
   * @returns {Promise<void>} Resolves when a type has the file
   * @throws {Error} When none has it
   */
  private async requireFile(types: string[], name: string): Promise<void> {
    for (const { dir, pattern } of types.map((type) => CONTENT_TYPES[type])) {
      if (!dir || !existsSync(path.resolve(dir))) continue;
      const files = await getMatchingFiles(path.resolve(dir), pattern, true);
      if (files.some((file) => path.basename(file) === name)) return;
    }
    throw new Error(`No file "${name}" of the type ${types.join(', ')}`);
  }

  /**
   * Generate metadata for specific content types or all types.
   *
   * @param {string[] | null} [contentTypes] - Types to generate, null for all
   * @param {GeneratorOptions} [options] - Generator options
   * @returns {Promise<void>}
   */
  async generate(
    contentTypes: string[] | null = null,
    options: GeneratorOptions = {},
  ): Promise<void> {
    const typesToGenerate = contentTypes || Object.keys(CONTENT_TYPES);

    if (options.fileFilter) {
      await this.requireFile(typesToGenerate, options.fileFilter);
    }

    log.message('Starting metadata generation', {
      contentTypes: typesToGenerate,
    });

    for (const contentType of typesToGenerate) {
      await this.runSpecificGenerator(contentType, options);
    }

    log.message('Metadata generation complete');
  }
}

/**
 * Runs the generators the arguments name.
 *
 * @param {string[]} args - Arguments: type flags, `--file <name>`, `--persist`
 * @returns {Promise<void>} Resolves when every generator is done
 */
export async function run(args: string[]): Promise<void> {
  const orchestrator = new MetadataOrchestrator();
  let storage: StorageAdapter | null = null;
  try {
    if (args.includes('--persist')) {
      const { createStorageFromEnv } = await import('../core/metadataStorage');
      storage = (await createStorageFromEnv()) as unknown as StorageAdapter;
      log.message('Database persistence enabled via --persist flag');
    }
    await orchestrator.generate(MetadataOrchestrator.parseArgs(args), {
      storage: storage ?? undefined,
      fileFilter: args.includes('--file')
        ? args[args.indexOf('--file') + 1]
        : undefined,
    });
  } catch (error) {
    log.error('Fatal error during metadata orchestration', {
      error: (error as Error).message,
      stack: (error as Error).stack,
    });
    process.exitCode = 1;
  } finally {
    if (storage) await storage.close();
  }
}

export { MetadataOrchestrator };
