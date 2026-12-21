/**
 * @fileoverview OG image metadata resolver.
 *
 * @module lib/seo/og/data
 * @version 2.0.0
 * @author Typeir
 * @since 2026-04-23
 */

import {
    bloodlineRepository,
    heirloomRepository,
    monsterRepository,
    specializationRepository,
    spellRepository,
    trinketRepository,
    vocationRepository,
} from '@/lib/db/content/repositories';

/**
 * Minimal metadata shape required for OG card rendering.
 *
 * @interface OGCardData
 * @property {string} slug - URL-friendly identifier
 * @property {string} title - Display name
 * @property {string} [file] - Content file path the card belongs to
 * @property {string} [versionHash] - Content hash of the source record
 * @property {string} [rarity] - Rarity tier (heirlooms / trinkets)
 * @property {string} [itemType] - Item category (heirlooms)
 * @property {string} [creatureType] - Creature type (monsters)
 * @property {string} [level] - Spell level as formatted string (spells)
 * @property {string} [subLabel] - Generic secondary label for other types
 * @property {string} [description] - Short flavour / lore text for the card watermark
 */
export interface OGCardData {
  slug: string;
  title: string;
  file?: string;
  versionHash?: string;
  rarity?: string;
  itemType?: string;
  creatureType?: string;
  level?: string;
  subLabel?: string;
  description?: string;
}

export { getSupportedOgTypes } from './ogTypes';

/**
 * Formats a spell level number into a display string.
 *
 * @param {number | undefined} level - Numeric spell level (0 = cantrip)
 * @returns {string | undefined} Formatted level string or undefined
 */
function formatSpellLevel(level: number | undefined): string | undefined {
  if (level === undefined) return undefined;
  return level === 0 ? 'Cantrip' : `Level ${level}`;
}

/**
 * Fetches the OG card data for a single entity identified by type and slug.
 *
 * @param {string} type - Content type key (e.g. `"monsters"`, `"heirlooms"`)
 * @param {string} slug - URL-safe entity identifier
 * @returns {Promise<OGCardData | null>} Resolved card data or null when not found
 */
export async function getOgCardData(
  type: string,
  slug: string,
): Promise<OGCardData | null> {
  switch (type) {
    case 'monsters': {
      const m = await monsterRepository.getBySlug('en', slug);
      if (!m) return null;
      return {
        slug,
        title: m.title,
        file: m.file,
        versionHash: m.versionHash,
        creatureType: m.creatureType,
        description: m.description,
      };
    }
    case 'heirlooms': {
      const h = await heirloomRepository.getBySlug('en', slug);
      if (!h) return null;
      return {
        slug,
        title: h.title,
        file: h.file,
        versionHash: h.versionHash,
        rarity: h.rarity,
        itemType: h.itemType,
        description: h.description,
      };
    }
    case 'spells': {
      const s = await spellRepository.getBySlug('en', slug);
      if (!s) return null;
      return {
        slug,
        title: s.title,
        file: s.file,
        versionHash: s.versionHash,
        level: formatSpellLevel(s.level),
        description: s.description,
      };
    }
    case 'trinkets': {
      const t = await trinketRepository.getBySlug('en', slug);
      if (!t) return null;
      return {
        slug,
        title: t.title,
        file: t.file,
        versionHash: t.versionHash,
        itemType: t.itemType,
        description: t.description,
      };
    }
    case 'bloodlines': {
      const b = await bloodlineRepository.getBySlug('en', slug);
      if (!b) return null;
      return {
        slug,
        title: b.title,
        file: b.file,
        versionHash: b.versionHash,
        subLabel: b.coreFeatures?.creatureTypes?.[0],
        description: b.description,
      };
    }
    case 'vocations': {
      const v = await vocationRepository.getBySlug('en', slug);
      if (!v) return null;
      return {
        slug,
        title: v.title,
        file: v.file,
        versionHash: v.versionHash,
        subLabel: v.archetype,
        description: v.description,
      };
    }
    case 'specializations': {
      const sp = await specializationRepository.getBySlug('en', slug);
      if (!sp) return null;
      return {
        slug,
        title: sp.title,
        file: sp.file,
        versionHash: sp.versionHash,
        subLabel: sp.specializationType,
        description: sp.description,
      };
    }
    default:
      return null;
  }
}
