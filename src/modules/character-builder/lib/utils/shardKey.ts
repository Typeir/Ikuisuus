/**
 * @fileoverview Shard identity
 * @description Shard identity = anchor slug of the source feature.
 *
 * @module modules/character-builder/lib/utils/shardKey
 * @version 1.0.0
 * @author Typeir
 * @since 2026-08-17
 */

import { toPlainMeasure } from '@/lib/units/nativeMeasure';
import { anchorSlug } from '@/modules/library/domain/anchorSlug';
import type { CharacterShard } from '../../domain/character/characterEntity';

/**
 * Anchor of a heading or feature name.
 *
 * @param {string} text - Heading text or feature name
 * @returns {string} Anchor slug
 */
export function anchorOf(text: string): string {
  return anchorSlug(toPlainMeasure(text));
}

/**
 * Key of a metadata entry
 *
 * @param {{ anchor?: string; heading?: string; name: string }} entry - Boon, feature or option
 * @returns {string} Entry key
 */
export function entryKey(entry: {
  anchor?: string;
  heading?: string;
  name: string;
}): string {
  return entry.anchor ?? anchorOf(entry.heading ?? entry.name);
}

/**
 * Key of a saved shard
 *
 * @param {Pick<CharacterShard, 'key' | 'heading'>} shard - Character shard
 * @returns {string} Shard key
 */
export function shardKey(shard: Pick<CharacterShard, 'key' | 'heading'>): string {
  return shard.key ?? anchorOf(shard.heading);
}

/**
 * Whether a shard is the pick of a metadata entry.
 *
 * @param {Pick<CharacterShard, 'key' | 'heading'>} shard - Character shard
 * @param {{ anchor?: string; heading?: string; name: string }} entry - Metadata entry
 * @returns {boolean} True when they share a key
 */
export function shardIs(
  shard: Pick<CharacterShard, 'key' | 'heading'>,
  entry: { anchor?: string; heading?: string; name: string },
): boolean {
  return shardKey(shard) === entryKey(entry);
}
