/**
 * @fileoverview Feat metadata domain schema.
 * @description Canonical types for feat metadata from generators.
 *
 * @module lib/db/content/schemas/featMetadata
 * @version 1.1.0
 * @author Typeir
 * @since 2026-05-08
 */

import type { BaseMetadata } from './baseMetadata';

/**
 * A named mechanic within a feat, parsed from a bold bullet item
 * (`- **Name.** description`).
 *
 * @interface FeatFeature
 * @property {string} name - Mechanic display name (text between `**` and `.**`)
 * @property {number} [startLine] - 1-indexed start line of the bullet block in the source MDX
 * @property {number} [endLine] - 1-indexed last line of the bullet block in the source MDX
 * @property {string} [anchor] - Anchor slug of the rendered heading; the stable shard key
 */
export interface FeatFeature {
  name: string;
  anchor?: string;
  startLine?: number;
  endLine?: number;
  tags: string[];
}

/**
 * Optional ability score increase granted by a feat.
 *
 * @interface FeatAbilityIncrease
 * @property {string[]} abilities - Ability score keys (`str`, `dex`, ...)
 * @property {number} amount - Amount applied (typically `1`)
 * @property {number} [maximum] - Cap on the resulting score (typically `20`)
 */
export interface FeatAbilityIncrease {
  abilities: string[];
  amount: number;
  maximum?: number;
}

/**
 * Complete feat metadata record as emitted by the generator.
 *
 * @interface FeatMetadata
 * @property {string} [category] - Declared feat category (`general`, `origin`, `epic boon`, `fighting style`)
 * @property {string} [prerequisite] - Raw prerequisite text (italics line)
 * @property {boolean} hasPrerequisite - True when a non-trivial prerequisite is parsed
 * @property {FeatAbilityIncrease} [abilityIncrease] - Parsed ability score increase
 * @property {FeatFeature[]} [features] - Named mechanics parsed from bold bullet items
 * @property {string[]} [grants] - Tag-based proficiency grants (e.g. `weapon:martial`, `skill:persuasion:expertise`)
 * @property {boolean} [repeatable] - When true, the feat may be selected more than once (e.g. Ability Score Improvement).
 */
export interface FeatMetadata extends BaseMetadata {
  category?: string;
  prerequisite?: string;
  hasPrerequisite: boolean;
  abilityIncrease?: FeatAbilityIncrease;
  features?: FeatFeature[];
  grants?: string[];
  repeatable?: boolean;
  tags: string[];
  indexVersion?: number;
}
