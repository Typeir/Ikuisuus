/**
 * @fileoverview Reads the grants a vocation or a specialization declares.
 *
 * @module scripts/metadata/vocationGrants
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

/**
 * Reads the `grants` map of the frontmatter.
 *
 * @param {Record<string, unknown>} frontmatter - Frontmatter
 * @returns {Record<string, string[]> | undefined} Grants by feature name
 */
export function declaredGrants(
  frontmatter: Record<string, unknown>,
): Record<string, string[]> | undefined {
  const grants = frontmatter.grants ?? frontmatter.Grants;
  return grants && typeof grants === 'object' && !Array.isArray(grants)
    ? (grants as Record<string, string[]>)
    : undefined;
}
