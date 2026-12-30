/**
 * @fileoverview Reads the stats of a creature or an object from its slots.
 *
 * @module scripts/metadata/monster/statSlots
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { toNativeMeasure } from '@/lib/units/nativeMeasure';
import { GameData } from '../gameData';
import type { GoldenSlot } from '../golden/types';
import {
  parseNumericValue,
  splitList,
  splitListWithGrouping,
} from '../parsingUtils';
import type { SharedData } from '../sharedData';
import { plain } from '../textUtils';

/** Slots of one block. */
export type Slots = Readonly<Record<string, GoldenSlot>>;

/** A number with an optional note in brackets. */
const VALUE_WITH_NOTE = /([\d,]+)\s*(?:\((.*?)\))?/;

/** A signed whole number. */
const SIGNED = /[+-]?\d+/;

/** A list entry that names several damage types from one kind of source. */
const NONMAGICAL =
  /bludgeoning,?\s+piercing,?\s+and\s+slashing\s+from\s+nonmagical\s+[^;,]+/i;

/** Movement modes a speed names. */
const SPEED_MODES = ['climb', 'fly', 'swim', 'burrow'];

/** Ability slots of a creature. */
const SCORES = ['str', 'dex', 'con', 'wis', 'cha'];

/**
 * Text of a slot.
 *
 * @param {Slots} slots - Slots
 * @param {string} name - Slot name
 * @returns {string | undefined} Text, undefined when the slot is empty
 */
export function slotText(slots: Slots, name: string): string | undefined {
  return slots[name]?.text.trim() || undefined;
}

/**
 * Reads the first whole number of a text.
 *
 * @param {string | undefined} text - Text
 * @returns {number | undefined} Number with its sign
 */
export function wholeNumber(text: string | undefined): number | undefined {
  const match = text?.replace('−', '-').match(SIGNED);
  return match ? Number(match[0]) : undefined;
}

/**
 * Drops an object that holds nothing.
 *
 * @param {Record<string, T>} record - Object
 * @returns {Record<string, T> | undefined} The object, undefined when empty
 */
function filled<T>(record: Record<string, T>): Record<string, T> | undefined {
  return Object.keys(record).length > 0 ? record : undefined;
}

/**
 * Lists the measures of a slot with the words beside each; a note in brackets does not count.
 *
 * @param {GoldenSlot} slot - Slot
 * @returns {Array<{ label: string; distance: number }>} Measures in order
 */
function measuredParts({
  text,
  units = [],
}: GoldenSlot): Array<{ label: string; distance: number }> {
  return [...text.matchAll(/\[=.*?=\]/g)].flatMap(({ index, 0: mark }, at) => {
    const before = text.slice(0, index);
    const unit = units[at];
    const inNote = before.split('(').length > before.split(')').length;
    if (!unit || inNote) return [];
    const lead = before.split(/[,;]/).pop() ?? '';
    const tail = text.slice(index + mark.length).split(/[,;]/)[0];
    return [
      {
        label: plain(`${lead} ${tail}`).toLowerCase(),
        distance: unit.value / (unit.denominator ?? 1),
      },
    ];
  });
}

/**
 * Reads the speed slot.
 *
 * @param {Slots} slots - Slots
 * @returns {Record<string, unknown> | undefined} Speed by movement mode
 */
export function readSpeed(slots: Slots): Record<string, unknown> | undefined {
  const text = slotText(slots, 'speed');
  if (!text) return undefined;
  const speed: Record<string, unknown> = { raw: toNativeMeasure(text) };
  for (const { label, distance } of measuredParts(slots.speed)) {
    const hovers = /\bhover\b/.test(label);
    if (hovers) speed.hover = true;
    const named = SPEED_MODES.find((mode) => label.startsWith(mode));
    speed[named ?? (hovers ? 'fly' : 'walk')] = distance;
  }
  return speed;
}

/**
 * Reads the senses slot.
 *
 * @param {Slots} slots - Slots
 * @param {SharedData} sharedData - Shared game data
 * @returns {Record<string, unknown> | undefined} Senses with their distances
 */
export function readSenses(
  slots: Slots,
  sharedData: SharedData,
): Record<string, unknown> | undefined {
  const text = slotText(slots, 'senses');
  if (!text) return undefined;
  const senses: Record<string, unknown> = { raw: toNativeMeasure(text) };
  for (const [name, key] of [
    ['passiveDescry', 'descry'],
    ['passiveDiscern', 'discern'],
  ]) {
    const passive = text.match(new RegExp(`passive\\s+${key}\\s+(\\d+)`, 'i'));
    if (passive) senses[name] = Number(passive[1]);
  }
  const parts = measuredParts(slots.senses);
  for (const sense of GameData.getSenses(sharedData)) {
    const part = parts.find(({ label }) => label.includes(sense.toLowerCase()));
    if (part) senses[sense] = part.distance;
  }
  return senses;
}

/**
 * Reads the defence slots.
 *
 * @param {Slots} slots - Slots
 * @returns {Record<string, unknown> | undefined} Defence with deflect and dodge
 */
export function readDefence(slots: Slots): Record<string, unknown> | undefined {
  const raw = slotText(slots, 'defence');
  const match = raw?.match(VALUE_WITH_NOTE);
  const value = parseNumericValue(match?.[1]);
  if (value === undefined) return undefined;
  return {
    value,
    deflect: slotText(slots, 'deflect'),
    dodge: slotText(slots, 'dodge'),
    notes: match?.[2] || undefined,
    raw,
  };
}

/**
 * Reads the hit points slot.
 *
 * @param {Slots} slots - Slots
 * @returns {Record<string, unknown> | undefined} Average and formula
 */
export function readHitPoints(
  slots: Slots,
): Record<string, unknown> | undefined {
  const raw = slotText(slots, 'hitPoints');
  const match = raw?.match(VALUE_WITH_NOTE);
  const average = parseNumericValue(match?.[1]);
  return average === undefined
    ? undefined
    : { average, formula: match?.[2] || undefined, raw };
}

/**
 * Reads the ability slots.
 *
 * @param {Slots} slots - Slots
 * @returns {Record<string, number> | undefined} Score by ability
 */
export function readScores(slots: Slots): Record<string, number> | undefined {
  return filled(
    Object.fromEntries(
      SCORES.flatMap((name) => {
        const score = wholeNumber(slotText(slots, name));
        return score === undefined ? [] : [[name, score]];
      }),
    ),
  );
}

/**
 * Reads the saves slot.
 *
 * @param {Slots} slots - Slots
 * @returns {Record<string, number> | undefined} Bonus by ability
 */
export function readSaves(slots: Slots): Record<string, number> | undefined {
  return filled(
    Object.fromEntries(
      splitList(slotText(slots, 'saves') ?? '').flatMap((part) => {
        const [ability = '', bonus] = part.split(/\s+(?=[+-]?\d)/);
        const name = ability.toLowerCase();
        return SCORES.includes(name) && bonus !== undefined
          ? [[name, Number(bonus)]]
          : [];
      }),
    ),
  );
}

/**
 * Reads a list slot.
 *
 * @param {Slots} slots - Slots
 * @param {string} name - Slot name
 * @returns {string[]} Entries without markup
 */
export function readList(slots: Slots, name: string): string[] {
  return splitListWithGrouping(slotText(slots, name) ?? '', NONMAGICAL);
}

/**
 * Reads the lethality slot.
 *
 * @param {Slots} slots - Slots
 * @returns {string | undefined} Lethality as a whole number or a fraction
 */
export function readLethality(slots: Slots): string | undefined {
  return slotText(slots, 'lethality')?.match(/\d+(?:\/\d+)?/)?.[0];
}

/**
 * Value of a lethality.
 *
 * @param {string} lethality - Whole number or fraction
 * @returns {number} Value
 */
export function lethalityValue(lethality: string): number {
  const [top, bottom = '1'] = lethality.split('/');
  return Number(top) / Number(bottom);
}

/**
 * Reads the tier bonus, or derives it from the lethality.
 *
 * @param {Slots} slots - Slots
 * @returns {number | undefined} Tier bonus
 */
export function readTierBonus(slots: Slots): number | undefined {
  const lethality = readLethality(slots);
  return (
    wholeNumber(slotText(slots, 'tierBonus')) ??
    (lethality === undefined
      ? undefined
      : Math.max(1, Math.ceil(lethalityValue(lethality) / 3)))
  );
}
