/**
 * @fileoverview Segment layout of the `/[locale]/search` page.
 *
 * @module src/app/[locale]/search/layout
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

/** Renders the route at build time or on its first request, then serves it from the cache. */
export const dynamic = 'force-static';

/**
 * Props of the search segment layout.
 *
 * @property {React.ReactNode} children - Page content
 */
interface SearchLayoutProps {
  children: React.ReactNode;
}

/**
 * Search segment layout.
 *
 * @param {SearchLayoutProps} props - Layout props
 * @returns {React.ReactNode} The page, unchanged
 */
export default function SearchLayout({
  children,
}: SearchLayoutProps): React.ReactNode {
  return children;
}
