/**
 * @fileoverview Heirloom Metadata Generator
 * @description Projects heirloom pages to metadata records.
 *
 * @module scripts/metadata/generateHeirloomMetadata
 * @version 4.0.0
 * @author Typeir
 * @since 2026-03-14
 */

import { toNativeMeasure } from '@/lib/units/nativeMeasure';
import path from 'path';
import {
  applyAuthoredAspects,
  extractAllTags,
  normalizeWeight,
  parseCharges,
  parseDamageTypesDealt,
  parseSavingThrowTypes,
  plain,
  runGenerator,
  stampAnchors,
  type SharedData,
  type StorageAdapter,
} from '.';
import { GameData, ItemData } from './gameData';
import { goldenReader } from './golden/goldenFile';
import type { GoldenBlock, GoldenRecord } from './golden/types';
import {
  effectsOf,
  findImage,
  pageTitle,
  proseView,
  sentencesOf,
  sourceLines,
  sourceOfRecord,
} from './golden/views';
import {
  readAttributes,
  readBuiltBase,
  readHeirloomDamage,
  readNounBase,
} from './heirloom/base';
import { readCard } from './heirloom/card';
import { typeTags, vocabularyTag } from './heirloom/typeTags';
import { SLUG } from './parsingPatterns';

/** A line that is a heading, quote, table row, list item or emphasis. */
const NOT_PROSE = /^(?:#|_|>|\||-|```)/;

/**
 * Reads the first line of prose under the title.
 *
 * @param {readonly GoldenBlock[]} blocks - Blocks of the page
 * @returns {string | undefined} Line without markup
 */
function readDescription(blocks: readonly GoldenBlock[]): string | undefined {
  const lines = sourceLines(blocks);
  const title = lines.findIndex((line) => line.startsWith('# '));
  if (title === -1) return undefined;
  const first = lines
    .slice(title + 1)
    .find((line) => line.trim() !== '' && !NOT_PROSE.test(line.trim()));
  return first === undefined ? undefined : plain(first);
}

/**
 * Lists the abilities the page asks a save of.
 *
 * @param {GoldenRecord} golden - Golden record
 * @param {string} loose - Text the grammar did not read
 * @param {SharedData} sharedData - Shared game data
 * @returns {string[] | undefined} Full ability names
 */
function readSaveTypes(
  { blocks }: GoldenRecord,
  loose: string,
  sharedData: SharedData,
): string[] | undefined {
  const stats = sentencesOf(blocks).flatMap(({ clause }) =>
    clause
      ? [
          ...(clause.rule === 'save' ? [clause.stat] : []),
          ...effectsOf(clause).flatMap(({ saves }) => saves),
        ]
      : [],
  );
  const names = GameData.getAbilities(sharedData)
    .filter(({ short }) => stats.includes(short.toLowerCase()))
    .map(({ long }) => `${long.charAt(0).toUpperCase()}${long.slice(1)}`);
  const all = new Set([
    ...names,
    ...(parseSavingThrowTypes(loose, sharedData) ?? []),
  ]);
  return all.size > 0 ? [...all].sort() : undefined;
}

/**
 * Lists the damage types the clauses of the page deal.
 *
 * @param {GoldenRecord} golden - Golden record
 * @returns {string[]} Damage types
 */
function readClauseDamage({ blocks }: GoldenRecord): string[] {
  return sentencesOf(blocks)
    .flatMap(({ clause }) => (clause ? effectsOf(clause) : []))
    .flatMap(({ damage }) => damage)
    .flatMap(({ types }) => types);
}

/**
 * Sorts a list without repeats.
 *
 * @param {readonly string[]} list - List
 * @returns {string[] | undefined} The list, undefined when empty
 */
function sorted(list: readonly string[]): string[] | undefined {
  return list.length > 0 ? [...new Set(list)].sort() : undefined;
}

/**
 * Projects a golden record to an heirloom record.
 *
 * @param {GoldenRecord} golden - Golden record
 * @param {string} filePath - Path of the file
 * @param {SharedData} sharedData - Shared game data
 * @returns {Record<string, unknown>} Heirloom metadata
 */
export function projectHeirloom(
  golden: GoldenRecord,
  filePath: string,
  sharedData: SharedData,
): Record<string, unknown> {
  const { slug, blocks, slots, frontmatter } = golden;
  const { header, mastery, entries } = readCard(golden);
  const title = pageTitle(blocks);
  const label = title || slug;
  const view = proseView(blocks);

  const built = header.base ? readBuiltBase(header.base, sharedData) : undefined;
  const noun =
    header.base && !built ? readNounBase(header.base, sharedData) : undefined;
  const itemType = built
    ? 'weapon'
    : ItemData.detectItemType(
        [header.pattern, header.base, header.category].flatMap(
          (value) => value ?? [],
        ),
        sharedData,
      );
  const weaponType = header.pattern ?? noun?.type;
  const authored = readAttributes(header.attributes ?? '');
  const damage = readHeirloomDamage(slots.damage, slots.versatile);
  const modifier = header.enchantment?.match(/\+(\d+)/)?.[1];
  const range = header.range ?? header.reach;
  const rarity =
    ItemData.getRarities(sharedData).find(
      (name) => String(name).toLowerCase() === header.rarity,
    ) ?? header.rarity;
  const description = readDescription(blocks);
  const image = findImage(blocks);
  const features = entries.map((entry) => ({ ...entry }));
  stampAnchors(features);

  const tags = [
    ...extractAllTags(view, filePath, sharedData, {
      contentType: 'item',
      source: sourceOfRecord(golden),
    }),
    ...(noun?.tags ?? []),
    ...vocabularyTag(
      'item',
      itemType,
      [
        ...ItemData.getItemTypes(sharedData),
        ...ItemData.getBaseCategoryTypes(sharedData),
      ],
      label,
    ),
    ...vocabularyTag('rarity', rarity, ItemData.getRarities(sharedData), label),
    ...(weaponType
      ? typeTags(
          weaponType,
          label,
          sharedData,
          !header.pattern && noun?.listed === true,
        )
      : []),
    ...(noun?.properties ?? []).flatMap((name) =>
      vocabularyTag(
        'property',
        name,
        ItemData.getWeaponProperties(sharedData),
        label,
      ),
    ),
    ...mastery.flatMap((name) =>
      vocabularyTag(
        'property',
        name,
        ItemData.getMasteryProperties(sharedData),
        label,
      ),
    ),
    ...(/nonmagical/i.test(view.text) ? ['property:nonmagical'] : []),
  ];

  return {
    slug,
    title:
      title ||
      slug
        .replace(SLUG.hyphensUnderscores, ' ')
        .replace(SLUG.titleCase, (letter) => letter.toUpperCase()),
    file: path.relative(process.cwd(), filePath).replace(SLUG.pathBackslash, '/'),
    link: `/library/items/heirlooms/${slug}`,
    rarity,
    itemType: itemType?.toLowerCase(),
    weaponType: weaponType?.toLowerCase(),
    chassis: built?.chassis,
    finish: built?.finish,
    art: built?.art,
    catalyst: authored.catalyst.length > 0 ? authored.catalyst : undefined,
    requiresAttunement: header.attunement !== undefined,
    attunementRequirements:
      header.attunement === 'required' ? undefined : header.attunement,
    weaponProperties: sorted([
      ...(noun?.properties ?? []),
      ...authored.attributes,
    ]),
    mastery: sorted(mastery),
    weaponDamage: damage?.damage,
    weaponDamageType: damage?.damageType,
    versatileDamage: damage?.versatileDamage,
    hitModifier: modifier === undefined ? undefined : Number(modifier),
    range: range === undefined ? undefined : toNativeMeasure(range),
    ...(header.burden ? normalizeWeight(header.burden) : {}),
    damageTypesDealt: sorted([
      ...(parseDamageTypesDealt(view.loose, sharedData) ?? []),
      ...readClauseDamage(golden),
    ]),
    savingThrowTypes: readSaveTypes(golden, view.loose, sharedData),
    charges: parseCharges(view.text),
    features: features.length > 0 ? features : undefined,
    tags: applyAuthoredAspects([...new Set(tags)].sort(), frontmatter),
    indexVersion: 1,
    ...(description ? { description } : {}),
    ...(image ? { image } : {}),
  };
}

/** Reads the golden record of an heirloom and its projection. */
const readHeirloom = goldenReader('heirloom', projectHeirloom);

/**
 * Reads one heirloom file.
 *
 * @param {string} filePath - Path of the file
 * @param {SharedData} sharedData - Shared game data
 * @returns {Promise<Record<string, unknown>>} Heirloom metadata
 */
export async function parseHeirloomFile(
  filePath: string,
  sharedData: SharedData,
): Promise<Record<string, unknown>> {
  return (await readHeirloom(filePath, sharedData)).metadata;
}

/**
 * Generates the record of every heirloom.
 *
 * @param {object} [options] - Configuration
 * @param {string} [options.contentDir] - Content directory
 * @param {RegExp} [options.filePattern] - File pattern
 * @param {StorageAdapter} [options.storage] - Database storage
 * @param {string} [options.fileFilter] - One file name to read
 * @returns {Promise<void>} Resolves when the files are written
 */
export async function main(
  options: {
    contentDir?: string;
    filePattern?: RegExp;
    storage?: StorageAdapter;
    fileFilter?: string;
  } = {},
): Promise<void> {
  await runGenerator({
    name: 'Heirloom Metadata Generator',
    contentType: 'heirlooms',
    filePattern: options.filePattern || /\.heirloom\.mdx$/i,
    parseFile: readHeirloom,
    contentDir: options.contentDir,
    storage: options.storage,
    fileFilter: options.fileFilter,
    metadataVersion: '4.0.0',
  });
}
