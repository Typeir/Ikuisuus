/**
 * @fileoverview Reads the fields of a spell from its golden record.
 *
 * @module scripts/metadata/spellSource
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-15
 */

import { toNativeMeasure } from '@/lib/units/nativeMeasure';
import { spellListEntries } from '@/modules/library/domain/spellLists';
import { clean, plain, type SharedData } from '.';
import { findComponents } from './golden/findBlocks';
import type { GoldenRecord, GoldenSlot } from './golden/types';
import { CASTING_TIME, COMPONENTS, DURATION } from './spellPatterns';

/** Slots of the `<Spell>` element. */
type SpellSlots = Readonly<Record<string, GoldenSlot>>;

/**
 * Text of a slot.
 *
 * @param {SpellSlots} slots - Slots of the spell
 * @param {string} name - Slot name
 * @returns {string | undefined} Text, or undefined for an empty or an absent slot
 */
function written(slots: SpellSlots, name: string): string | undefined {
  return slots[name]?.text || undefined;
}

/**
 * Reads the level of a spell.
 *
 * @param {string | undefined} text - Level slot
 * @returns {number | undefined} Level, 0 for a cantrip, undefined when unreadable
 */
function readLevel(text: string | undefined): number | undefined {
  if (!text) return undefined;
  if (/^cantrip$/i.test(text)) return 0;
  const level = Number(text);
  return Number.isInteger(level) ? level : undefined;
}

/**
 * Reads the level and the rarity off the slots.
 *
 * @param {SpellSlots} slots - Slots of the spell
 * @param {SharedData} sharedData - Shared game data
 * @returns {{ level?: number, quality?: string }} Level, and the rarity above common
 */
function readSpellHeader(
  slots: SpellSlots,
  sharedData: SharedData,
): { level?: number; quality?: string } {
  const qualities = sharedData?.spellData?.qualities || [
    'Legendary',
    'Epic',
    'Mythic',
    'Ancient',
  ];
  const level = readLevel(written(slots, 'level'));
  if (level === undefined) return {};
  if (level === 0) return { level };
  const rarity = (written(slots, 'rarity') ?? '').toLowerCase();
  const quality = qualities.find((name) =>
    rarity.startsWith(name.toLowerCase()),
  );
  return { level, quality };
}

/**
 * Reads the components off the slots.
 *
 * @param {SpellSlots} slots - Slots of the spell
 * @returns {{ verbal?: boolean, somatic?: boolean, material?: boolean, materialDescription?: string }} Components, empty when none is written
 */
function readComponents(slots: SpellSlots) {
  const content = written(slots, 'components');
  if (content === undefined) return {};

  const result: {
    verbal: boolean;
    somatic: boolean;
    material: boolean;
    materialDescription?: string;
  } = {
    verbal: COMPONENTS.verbal.test(content),
    somatic: COMPONENTS.somatic.test(content),
    material: COMPONENTS.material.test(content),
  };

  const materialMatch = content.match(COMPONENTS.materialDesc);
  if (materialMatch) {
    result.materialDescription = clean(materialMatch[1]);
  }

  return result;
}

/**
 * Parses casting time string into structured array of action types.
 *
 * @param {string} rawCastingTime - Raw casting time text
 * @returns {string[]} Array of casting time components
 */
function parseCastingTimeToArray(rawCastingTime: string): string[] {
  if (!rawCastingTime) return [];

  const castingTimes: string[] = [];
  const lowerText = rawCastingTime.toLowerCase();

  if (CASTING_TIME.minorAction.test(lowerText)) {
    castingTimes.push('Minor Action');
  }
  if (
    CASTING_TIME.action.test(lowerText) &&
    !castingTimes.includes('Minor Action')
  ) {
    castingTimes.push('action');
  }
  if (CASTING_TIME.reaction.test(lowerText)) {
    castingTimes.push('reaction');
  }

  const timeMatch = rawCastingTime.match(CASTING_TIME.timeDuration);
  if (timeMatch) {
    castingTimes.push(timeMatch[1].toLowerCase());
  }

  if (CASTING_TIME.ritual.test(lowerText)) {
    castingTimes.push('ritual');
  }

  if (castingTimes.length === 0) {
    castingTimes.push(rawCastingTime);
  }

  return castingTimes;
}

/**
 * Reads the casting time, the range and the duration off the slots.
 *
 * @param {SpellSlots} slots - Slots of the spell
 * @returns {{ castingTime?: string[], castingTimeRaw?: string, range?: string, duration?: string, concentration?: boolean }} Properties written as slots
 */
function readSpellProperties(slots: SpellSlots) {
  const result: {
    castingTime?: string[];
    castingTimeRaw?: string;
    range?: string;
    duration?: string;
    concentration?: boolean;
  } = {};

  const cost = written(slots, 'cost');
  if (cost !== undefined) {
    result.castingTimeRaw = plain(cost);
    result.castingTime = parseCastingTimeToArray(result.castingTimeRaw);
  }

  const range = written(slots, 'range');
  if (range !== undefined) result.range = toNativeMeasure(clean(range));

  const duration = written(slots, 'duration');
  if (duration !== undefined) {
    const durationText = clean(duration);
    result.concentration = DURATION.concentration.test(durationText);
    result.duration = durationText
      .replace(DURATION.concentrationPrefix, '')
      .trim();
  }

  return result;
}

/**
 * Reads the spell lists the `<SpellLists>` element names.
 *
 * @param {GoldenRecord} golden - Golden record
 * @returns {Array<{ name: string, link: string, specialization?: string }>} Spell list references
 */
function readSpellLists({ blocks }: GoldenRecord): { name: string; link: string; specialization?: string }[] {
  const members = findComponents(blocks, 'SpellLists')[0]?.attributes.members;
  const slugs =
    typeof members === 'string'
      ? (members.match(/[A-Za-z0-9/-]+/g) ?? [])
      : [];
  return spellListEntries(slugs, 'en').map((entry) => {
    const [, specialization] = entry.slug.split('/');
    return {
      name: entry.name,
      link: entry.link,
      ...(specialization ? { specialization } : {}),
    };
  });
}

/**
 * Fields of a spell.
 *
 * @interface SpellSource
 * @property {{ level?: number, quality?: string }} header - Level, and the rarity above common
 * @property {ReturnType<typeof readSpellProperties>} properties - Casting time, range and duration
 * @property {ReturnType<typeof readComponents>} components - Components, empty when none is written
 * @property {boolean} ritual - Whether the spell carries the ritual flag
 * @property {ReturnType<typeof readSpellLists>} spellLists - Spell list references
 */
export interface SpellSource {
  header: { level?: number; quality?: string };
  properties: ReturnType<typeof readSpellProperties>;
  components: ReturnType<typeof readComponents>;
  ritual: boolean;
  spellLists: ReturnType<typeof readSpellLists>;
}

/**
 * Reads the fields of a spell.
 *
 * @param {GoldenRecord} golden - Golden record
 * @param {SharedData} sharedData - Shared game data
 * @returns {SpellSource} Fields of the slots, and the spell lists
 */
export function readSpellSource(
  golden: GoldenRecord,
  sharedData: SharedData,
): SpellSource {
  const { slots } = golden;
  return {
    header: readSpellHeader(slots, sharedData),
    properties: readSpellProperties(slots),
    components: readComponents(slots),
    ritual: slots.ritual?.text === 'true',
    spellLists: readSpellLists(golden),
  };
}
