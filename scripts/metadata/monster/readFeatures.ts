/**
 * @fileoverview Turns the outline of a stat block into its feature records.
 *
 * @module scripts/metadata/monster/readFeatures
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import type { MonsterFeature } from '@/lib/types/feature';
import { applyMetaHandler } from '../extraction/metaHandlers';
import { extractFeatureAspects } from '../featureAspects';
import { findBlocks, findComponents } from '../golden/findBlocks';
import type { GoldenBlock } from '../golden/types';
import { proseView, sentencesOf } from '../golden/views';
import { SLUG } from '../parsingPatterns';
import type { SharedData } from '../sharedData';
import {
  fillFeature,
  readRecharge,
  readSpellcasting,
  type FeatureText,
} from './featureFields';
import { outlineOf, type DeedKind, type FeatureEntry } from './outline';
import { MONSTER } from './patterns';
import {
  recognizeDeclareResolve,
  recognizeMultiattack,
  recognizePhaseThreshold,
} from './prose';
import { wholeNumber } from './statSlots';

/** Name of a caster's feature. */
const SPELLCASTING = /^spellcasting/i;

/** Trigger of each kind of deed. */
const DEED_TRIGGERS: Readonly<Record<DeedKind, string>> = {
  act: 'action',
  stratagem: 'action',
  lair: 'action',
  phase: 'passive',
};

/**
 * Page a stat block stands on.
 *
 * @property {string} slug - Slug of the file
 * @property {readonly GoldenBlock[]} blocks - Blocks of the page
 * @property {readonly string[]} lines - Headings and prose of the page by line
 * @property {readonly number[]} boundaries - Lines at which a feature ends
 * @property {SharedData} sharedData - Shared game data
 */
export interface MonsterPage {
  slug: string;
  blocks: readonly GoldenBlock[];
  lines: readonly string[];
  boundaries: readonly number[];
  sharedData: SharedData;
}

/**
 * Builds the stable id of a feature.
 *
 * @param {string} slug - Slug of the file
 * @param {string} name - Feature name
 * @returns {string} Id
 */
export function featureId(slug: string, name: string): string {
  const kebab = name
    .toLowerCase()
    .replace(SLUG.nonAlpha, '-')
    .replace(SLUG.singleEdgeHyphens, '');
  return `${slug}/${kebab}`;
}

/**
 * Reads the deed data of an entry.
 *
 * @param {FeatureEntry} entry - Entry with a deed kind
 * @param {string} text - Its text
 * @returns {Partial<MonsterFeature>} Name, trigger and deed
 */
function readDeed(
  { name, deed, block }: FeatureEntry,
  text: string,
): Partial<MonsterFeature> {
  if (!deed) return {};
  const legendary: MonsterFeature['legendary_deed'] = { category: deed };
  if (deed === 'act') {
    const stated =
      name.match(MONSTER.deedCost)?.[1] ??
      block?.slots.cost?.text ??
      text.match(MONSTER.deedCost)?.[1];
    legendary.cost = wholeNumber(stated) ?? 1;
  }
  if (deed === 'stratagem') {
    legendary.declare_resolve = recognizeDeclareResolve(text) !== null;
  }
  return {
    name: name.replace(MONSTER.deedCost, '').trim(),
    trigger: DEED_TRIGGERS[deed],
    legendary_deed: legendary,
  };
}

/**
 * Marks each phase and the features it adds.
 *
 * @param {MonsterFeature[]} features - Features of the stat block, changed in place
 */
function linkPhases(features: MonsterFeature[]): void {
  let open: MonsterFeature | undefined;
  for (const feature of features) {
    if (feature.legendary_deed?.category !== 'phase') {
      open = undefined;
      continue;
    }
    const phase = recognizePhaseThreshold(feature.name);
    if (phase) {
      open = feature;
      feature.phase = {
        hp_threshold: phase.threshold,
        name: phase.name,
        features_added: [],
        features_modified: [],
      };
      feature.flags.push('nested_feature');
    } else if (open?.phase) {
      open.phase.features_added.push(feature.name);
      feature.trigger = 'action';
      feature.flags.push('phase_added');
    }
  }
}

/**
 * Links each multiattack to the attacks it names.
 *
 * @param {MonsterFeature[]} features - Features of the stat block, changed in place
 * @param {string} slug - Slug of the file
 */
function linkMultiattacks(features: MonsterFeature[], slug: string): void {
  for (const feature of features) {
    const attacks = feature.multiattack?.attacks ?? [];
    if (attacks.length === 0) continue;
    feature.multiattack_refs = attacks.map(({ name, count }) => ({
      id:
        features.find(
          (other) =>
            other.id !== feature.id &&
            other.name.toLowerCase().includes(name.toLowerCase()),
        )?.id ?? featureId(slug, name),
      count,
    }));
  }
}

/**
 * Copies the data of a feature's `<Meta>` directive.
 *
 * @param {MonsterFeature} feature - Feature, changed in place
 * @param {string} text - Its text
 * @param {readonly GoldenBlock[]} blocks - Blocks of the page
 * @param {GoldenBlock} [block] - Component of the feature
 */
function applyDirective(
  feature: MonsterFeature,
  text: string,
  blocks: readonly GoldenBlock[],
  block?: GoldenBlock,
): void {
  const directive = findComponents(blocks, 'Meta').find(
    ({ attributes }) =>
      attributes.target === 'generator' &&
      attributes.type === 'feature' &&
      attributes.featureId === feature.id,
  );
  if (!directive) return;
  const attributes = Object.fromEntries(
    Object.entries(directive.attributes)
      .filter(([name]) => !['target', 'type', 'featureId'].includes(name))
      .map(([name, value]) => [name, String(value)]),
  );
  feature.meta = attributes;
  if (attributes.customHandler) {
    applyMetaHandler(
      feature,
      text,
      attributes.customHandler,
      attributes,
      findComponents(block?.blocks ?? [], 'Statlet')[0]?.slots,
    );
  }
}

/**
 * Gathers what a feature states, with the slots of its unnamed inner components.
 *
 * @param {FeatureEntry} entry - Entry of the outline
 * @param {MonsterPage} page - Page it stands on
 * @returns {FeatureText} Slots, text and clauses
 */
function readText(
  { block, range }: FeatureEntry,
  { blocks, lines }: MonsterPage,
): FeatureText {
  const inside = ({ line }: { line: number }): boolean =>
    line >= range.from && line <= range.to;
  const inner = findBlocks(
    blocks,
    (candidate) => inside(candidate) && !candidate.heading,
  );
  return {
    own: block?.slots ?? {},
    slots: Object.assign(
      {},
      ...inner.map(({ slots }) => slots).reverse(),
      block?.slots,
    ),
    text: lines.slice(range.from - 1, range.to).join('\n'),
    clauses: sentencesOf(blocks)
      .filter(inside)
      .sort((a, b) => a.line - b.line)
      .flatMap(({ clause }) => (clause ? [clause] : [])),
  };
}

/**
 * Builds the record of one feature.
 *
 * @param {FeatureEntry} entry - Entry of the outline
 * @param {MonsterPage} page - Page it stands on
 * @returns {MonsterFeature} Feature
 */
function readFeature(entry: FeatureEntry, page: MonsterPage): MonsterFeature {
  const { slug, blocks, sharedData } = page;
  const { name, range, titleLine } = entry;
  const stated = readText(entry, page);
  const { text } = stated;
  const feature: MonsterFeature = {
    id: '',
    name,
    flags: [],
    trigger: entry.trigger,
    source: {
      start: titleLine - 1,
      end: range.to,
      archetype: entry.deed ? 'M' : 'H',
    },
    ...readDeed(entry, text),
  };
  feature.id = featureId(slug, feature.name);
  if (name !== feature.name) feature.heading = name;

  const recharge = readRecharge(name, stated.slots);
  if (recharge) feature.recharge = recharge;
  if (MONSTER.multiattack.test(feature.name)) {
    const multiattack = recognizeMultiattack(text);
    if (multiattack) feature.multiattack = multiattack;
  } else if (SPELLCASTING.test(feature.name)) {
    const spellcasting = readSpellcasting(stated);
    if (spellcasting) feature.spellcasting = spellcasting;
  } else fillFeature(feature, stated);
  applyDirective(feature, text, blocks, entry.block);

  const tags = extractFeatureAspects(
    feature,
    proseView(blocks, range),
    sharedData,
  );
  if (tags.length > 0) feature.tags = tags;
  return feature;
}

/**
 * Reads the features of a stat block.
 *
 * @param {GoldenBlock} block - Monster or statlet
 * @param {MonsterPage} page - Page it stands on
 * @returns {MonsterFeature[]} Features in reading order
 */
export function readFeatures(
  block: GoldenBlock,
  page: MonsterPage,
): MonsterFeature[] {
  const features = outlineOf(block, page.boundaries).map((entry) =>
    readFeature(entry, page),
  );
  linkPhases(features);
  linkMultiattacks(features, page.slug);
  return features;
}
