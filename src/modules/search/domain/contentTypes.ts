/**
 * @fileoverview Search content-type taxonomy
 * @module modules/search/domain/contentTypes
 * @description Canonical union of searchable content types and a display-metadata
 * registry (label, icon name
 *
 * @author Typeir
 * @version 1.0.0
 * @since 2026-07-22
 */

import { CONTENT_SUBDIRS } from '@/lib/constants/contentPaths';
import { ContentType } from '@/lib/metadata/contentTypes';

/**
 * Content kinds that never surface as their own search type.
 *
 * @constant
 */
export const SEARCH_EXCLUDED_TYPES = [
  ContentType.Tools,
  ContentType.Lists,
  ContentType.Boons,
] as const;

/**
 * Union of all searchable content types
 *
 * @typedef {(
 *   | 'monsters' | 'heirlooms' | 'spells' | 'trinkets' | 'materials' | 'bloodlines'
 *   | 'vocations' | 'specializations' | 'feats' | 'world' | 'rules'
 * )} SearchContentType
 */
export type SearchContentType = Exclude<
  `${ContentType}`,
  `${(typeof SEARCH_EXCLUDED_TYPES)[number]}`
>;

/**
 * Display metadata for a content type.
 *
 * @interface ContentTypeMeta
 * @property {string} label - Human-readable singular/collection label
 * @property {string} icon - Lucide icon name
 * @property {string} colorTokenKey - CSS custom-property name for the type accent
 *   (e.g. `--search-type-monster`), defined in `globals.scss`
 * @property {string} urlSegment - URL segment for library links
 *   (e.g. `monsters` → `/{locale}/library/monsters/{slug}`)
 */
export interface ContentTypeMeta {
  label: string;
  icon: string;
  colorTokenKey: string;
  urlSegment: string;
}

/**
 * Registry mapping every {@link SearchContentType} to its display metadata.
 *
 * @type {Record<SearchContentType, ContentTypeMeta>}
 */
export const CONTENT_TYPE_META: Record<SearchContentType, ContentTypeMeta> = {
  monsters: {
    label: 'Monsters',
    icon: 'Skull',
    colorTokenKey: '--search-type-monster',
    urlSegment: CONTENT_SUBDIRS.monsters,
  },
  heirlooms: {
    label: 'Heirlooms',
    icon: 'Gem',
    colorTokenKey: '--search-type-heirloom',
    urlSegment: CONTENT_SUBDIRS.heirlooms,
  },
  spells: {
    label: 'Spells',
    icon: 'Sparkles',
    colorTokenKey: '--search-type-spell',
    urlSegment: CONTENT_SUBDIRS.spells,
  },
  trinkets: {
    label: 'Trinkets',
    icon: 'FlaskConical',
    colorTokenKey: '--search-type-trinket',
    urlSegment: CONTENT_SUBDIRS.trinkets,
  },
  materials: {
    label: 'Materials',
    icon: 'Shapes',
    colorTokenKey: '--search-type-trinket',
    urlSegment: CONTENT_SUBDIRS.materials,
  },
  bloodlines: {
    label: 'Bloodlines',
    icon: 'Droplet',
    colorTokenKey: '--search-type-bloodline',
    urlSegment: CONTENT_SUBDIRS.bloodlines,
  },
  vocations: {
    label: 'Vocations',
    icon: 'Swords',
    colorTokenKey: '--search-type-vocation',
    urlSegment: CONTENT_SUBDIRS.vocations,
  },
  specializations: {
    label: 'Specializations',
    icon: 'Star',
    colorTokenKey: '--search-type-specialization',
    urlSegment: CONTENT_SUBDIRS.specializations,
  },
  feats: {
    label: 'Feats',
    icon: 'Medal',
    colorTokenKey: '--search-type-feat',
    urlSegment: CONTENT_SUBDIRS.feats,
  },
  world: {
    label: 'World & Lore',
    icon: 'ScrollText',
    colorTokenKey: '--search-type-world',
    urlSegment: CONTENT_SUBDIRS.world,
  },
  rules: {
    label: 'Rules',
    icon: 'BookOpen',
    colorTokenKey: '--search-type-rule',
    urlSegment: CONTENT_SUBDIRS.rules,
  },
};

/**
 * Content type → content subdirectory URL segment.
 *
 * @type {Record<SearchContentType, string>}
 */
export const CONTENT_SUBDIR: Record<SearchContentType, string> =
  CONTENT_SUBDIRS;

/**
 * CSS `var()` expression for a content type's accent color, resolved through
 * the `colorTokenKey` registry entry.
 *
 * @param {SearchContentType} type - Content type from the taxonomy
 * @returns {string} CSS var() expression with theme-aware accent fallback
 */
export function typeColorVar(type: SearchContentType): string {
  const meta = CONTENT_TYPE_META[type];
  return meta ? `var(${meta.colorTokenKey})` : 'var(--color-accent)';
}

/**
 * All content types as an array.
 *
 * @type {SearchContentType[]}
 */
export const SEARCH_CONTENT_TYPES = Object.keys(
  CONTENT_TYPE_META,
) as SearchContentType[];
