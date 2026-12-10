/**
 * @fileoverview View models of the labs Overview and Aspects screens.
 *
 * @module modules/labs-trees/domain/trees/overview
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { Vocation } from '../types';
import { pickLevelsLabel, range } from './model';

/**
 * One row of the Overview table.
 *
 * @interface OverviewRow
 * @property {string} slug - Vocation slug.
 * @property {string} name - Vocation name.
 * @property {number} trees - Tree count.
 * @property {number} talents - Talent count.
 * @property {string} pickLevels - Pick levels label.
 * @property {string} own - Range of one-tree build counts.
 * @property {string} ownFree - Range of one-tree builds with free picks.
 * @property {string} cross - Any-tree build count with English grouping.
 * @property {number} stuck - Trees that cannot fill their own picks.
 * @property {string} loose - Loose capstones over trees, as `n/m`.
 */
export interface OverviewRow {
  slug: string;
  name: string;
  trees: number;
  talents: number;
  pickLevels: string;
  own: string;
  ownFree: string;
  cross: string;
  stuck: number;
  loose: string;
}

/**
 * One row of the Aspects table.
 *
 * @interface AspectRow
 * @property {string} slug - Vocation slug.
 * @property {string} name - Vocation name.
 * @property {string[]} groups - Candidate aspect groups.
 * @property {string[]} whys - Evidence per candidate.
 */
export interface AspectRow {
  slug: string;
  name: string;
  groups: string[];
  whys: string[];
}

/**
 * Returns the Overview table rows for vocations with trees.
 *
 * @function overviewRows
 * @param {readonly Vocation[]} vocations - Vocations in page order.
 * @returns {OverviewRow[]} One row per vocation with trees.
 */
export function overviewRows(vocations: readonly Vocation[]): OverviewRow[] {
  return vocations
    .filter((v) => v.specs.length)
    .map((v) => ({
      slug: v.slug,
      name: v.name,
      trees: v.specs.length,
      talents: v.specs.reduce((a, s) => a + s.talents.length, 0),
      pickLevels: pickLevelsLabel(v),
      own: range(v.specs.map((s) => s.builds.own)),
      ownFree: range(v.specs.map((s) => s.builds.ownFree)),
      cross: v.stats.cross.toLocaleString('en'),
      stuck: v.specs.filter((s) => s.builds.own === 0).length,
      loose: `${v.standaloneCaps.length}/${v.specs.length}`,
    }));
}

/**
 * Returns the Aspects table rows for vocations with aspect candidates.
 *
 * @function aspectRows
 * @param {readonly Vocation[]} vocations - Vocations in page order.
 * @returns {AspectRow[]} One row per vocation with candidates.
 */
export function aspectRows(vocations: readonly Vocation[]): AspectRow[] {
  return vocations
    .filter((v) => v.aspects.length)
    .map((v) => ({
      slug: v.slug,
      name: v.name,
      groups: v.aspects.map((a) => a.group),
      whys: v.aspects.map((a) => a.why),
    }));
}
