/**
 * @fileoverview Reads the header and the entries of an heirloom.
 *
 * @module scripts/metadata/heirloom/card
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import {
  FEATURE_SLOT_NAMES,
  HEIRLOOM_SLOT_NAMES,
} from '@/modules/library/domain/slots';
import type { GoldenBlock, GoldenRecord } from '../golden/types';
import { findComponents } from '../golden/findBlocks';
import { plain } from '../textUtils';

/** Components that are entries of an heirloom. */
const ENTRIES = ['Feature', 'Trait', 'Curse'];

/** Ornament before the name in a heading. */
const ORNAMENT = /^[^\p{L}\p{N}]+/u;

/**
 * One entry of an heirloom.
 *
 * @property {string} name - Name
 * @property {string} kind - Component in lower case
 * @property {string} [tag] - Text beside the name
 * @property {string} [anchor] - Anchor on the page
 */
export interface HeirloomEntry {
  name: string;
  kind: string;
  tag?: string;
  anchor?: string;
  [slot: string]: string | undefined;
}

/**
 * Header and entries of an heirloom.
 *
 * @property {Record<string, string>} header - Slot text by name
 * @property {string[]} mastery - Mastery names in lower case
 * @property {HeirloomEntry[]} entries - Entries in reading order
 */
export interface HeirloomCard {
  header: Record<string, string | undefined>;
  mastery: string[];
  entries: HeirloomEntry[];
}

/**
 * Reads one entry.
 *
 * @param {GoldenBlock} block - Component with a heading
 * @returns {HeirloomEntry[]} The entry, or none without a heading
 */
function readEntry({ component, heading, slots }: GoldenBlock): HeirloomEntry[] {
  if (!heading) return [];
  const entry: HeirloomEntry = {
    name: plain(heading.text).replace(ORNAMENT, '').trim(),
    kind: (component ?? '').toLowerCase(),
    ...(heading.aside ? { tag: plain(heading.aside) } : {}),
  };
  for (const name of FEATURE_SLOT_NAMES) {
    const text = slots[name]?.text.trim();
    if (text && !(name === 'targets' && text === '—')) entry[name] = text;
  }
  return [entry];
}

/**
 * Finds the entries that stand directly in the heirloom, under any page heading.
 *
 * @param {readonly GoldenBlock[]} blocks - Blocks inside the heirloom
 * @returns {GoldenBlock[]} Entry components in reading order
 */
function directEntries(blocks: readonly GoldenBlock[]): GoldenBlock[] {
  return blocks.flatMap((block) => {
    if (ENTRIES.includes(block.component ?? '')) return [block];
    return block.component === null ? directEntries(block.blocks) : [];
  });
}

/**
 * Reads the card of an heirloom.
 *
 * @param {GoldenRecord} golden - Golden record
 * @returns {HeirloomCard} Header and entries, empty for a page with no heirloom
 */
export function readCard({ slots, blocks }: GoldenRecord): HeirloomCard {
  const [host] = findComponents(blocks, 'Heirloom');
  const header: HeirloomCard['header'] = {};
  for (const name of HEIRLOOM_SLOT_NAMES) {
    const text = slots[name]?.text.trim();
    if (text) header[name] = text;
  }
  if (header.rarity) {
    header.rarity = header.rarity.replace(/\s+heirloom$/i, '').toLowerCase();
  }
  return {
    header,
    mastery: (header.mastery ?? '')
      .replace(/\s+—.*$/, '')
      .split(/[,;]|\s+or\s+/)
      .map((name) => plain(name).toLowerCase())
      .filter((name) => name !== '' && name !== 'none'),
    entries: directEntries(host?.blocks ?? []).flatMap(readEntry),
  };
}
