/**
 * @fileoverview Segment layout of the `/[locale]/utils` pages.
 *
 * @module src/app/[locale]/utils/layout
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

/** Renders the route at build time or on its first request, then serves it from the cache. */
export const dynamic = 'force-static';

/**
 * Props of the utils segment layout.
 *
 * @property {React.ReactNode} children - Page content
 */
interface UtilsLayoutProps {
  children: React.ReactNode;
}

/**
 * Utils segment layout.
 *
 * @param {UtilsLayoutProps} props - Layout props
 * @returns {React.ReactNode} The page, unchanged
 */
export default function UtilsLayout({
  children,
}: UtilsLayoutProps): React.ReactNode {
  return children;
}
