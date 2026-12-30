/**
 * @fileoverview Material metadata schema.
 * @description Types of the rows `scripts/metadata/generateMaterialMetadata.ts` emits.
 *
 * @module lib/db/content/schemas/materialMetadata
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-29
 */

import type { BaseMetadata } from './baseMetadata';

/**
 * One material row as the generator emits it.
 *
 * @interface MaterialMetadata
 * @property {string[]} forms - Forms the material has, without the `form:` prefix
 * @property {string} [quality] - Quality rung in lower case
 * @property {string} [availability] - Where the material is found
 * @property {string} [price] - Price as the page writes it
 * @property {string} [weight] - Burden in its native unit
 * @property {number} [weightPer] - Count the burden is stated for
 * @property {string} [description] - First paragraph of the page
 */
export interface MaterialMetadata extends BaseMetadata {
  forms: string[];
  quality?: string;
  availability?: string;
  price?: string;
  weight?: string;
  weightPer?: number;
  description?: string;
}

/**
 * Projection of a material for a table row.
 *
 * @interface MaterialIndexEntry
 * @property {string} slug - Page slug
 * @property {string} title - Material name
 * @property {string[]} forms - Forms the material has
 * @property {string} [quality] - Quality rung
 */
export interface MaterialIndexEntry {
  slug: string;
  title: string;
  forms: string[];
  quality?: string;
}
