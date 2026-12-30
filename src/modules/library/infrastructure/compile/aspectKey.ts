/**
 * @fileoverview Finds the aspects a page title wears.
 *
 * @module modules/library/infrastructure/compile/aspectKey
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

/**
 * Aspects of one page.
 *
 * @property {string[]} [keys] - Section keys that carry aspects (`slug` or `record/slug`)
 * @property {string[]} [records] - Anchors of the document's stat block titles, file order
 */
export interface AspectIndex {
  keys?: string[];
  records?: string[];
}

/**
 * Finds the key of a title.
 *
 * @param {string} slug - Slug of the title
 * @param {string} trail - Slugs of the titles before it, divided by spaces
 * @param {AspectIndex} [index] - Aspect index
 * @returns {string | null} Section key, or null when the title carries no aspects
 */
export function aspectKeyOf(
  slug: string,
  trail: string,
  { keys = [], records = [] }: AspectIndex = {},
): string | null {
  const bare = keys.includes(slug) ? slug : null;
  if (records.includes(slug)) return bare;
  const record =
    trail.split(' ').findLast((title) => records.includes(title)) ?? records[0];
  const scoped = `${record}/${slug}`;
  return record && keys.includes(scoped) ? scoped : bare;
}
