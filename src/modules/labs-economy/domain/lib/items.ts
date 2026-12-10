/**
 * @fileoverview Search text, filtering, count label and trade slugs of the every-item table.
 *
 * @module modules/labs-economy/domain/lib/items
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

/**
 * Item fields the search text is built from.
 *
 * @property {string} name - Item name.
 * @property {string} group - Item group.
 * @property {string} [trade] - Trade that makes it.
 * @property {string} [makers] - Other makers, space separated.
 * @property {string} [how] - How the price is built.
 * @property {string} [note] - Note.
 */
export interface SearchFields {
  name: string;
  group: string;
  trade?: string;
  makers?: string;
  how?: string;
  note?: string;
}

/**
 * Builds the lower-case text the search box matches, as the artifact built it.
 *
 * @param {SearchFields} item - Item fields.
 * @returns {string} Search text.
 */
export function searchText(item: SearchFields): string {
  return `${item.name} ${item.group} ${item.trade ?? ''} ${item.makers ?? ''} ${item.how ?? ''} ${item.note ?? ''}`.toLowerCase();
}

/**
 * Tells whether a row passes the search text and every set filter.
 *
 * @param {Record<string, string | undefined>} row - Row data by field, with `text` for the search text.
 * @param {string} query - Search box value.
 * @param {Record<string, string>} filters - Chosen value by field.
 * @returns {boolean} True when the row stays visible.
 */
export function rowMatches(
  row: Record<string, string | undefined>,
  query: string,
  filters: Record<string, string>,
): boolean {
  const t = query.trim().toLowerCase();
  if (t && !(row.text ?? '').includes(t)) return false;
  return Object.entries(filters).every(
    ([field, value]) => !value || row[field] === value,
  );
}

/**
 * Labels a row count with the singular or plural noun.
 *
 * @param {number} n - Row count.
 * @param {string} one - Singular noun.
 * @param {string} many - Plural noun.
 * @returns {string} Count label.
 */
export function countLabel(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/**
 * Turns a trade name into its page slug, as the artifact did.
 *
 * @param {string} s - Trade name.
 * @returns {string} Slug.
 */
export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
