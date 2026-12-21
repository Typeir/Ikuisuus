/**
 * @fileoverview Module for src/app/[locale]/[...rest]/page.tsx
 * @module src/app/[locale]/[...rest]/page
 * @author Typeir
 * @version 1.0.0
 * @since 2026-01-17
 */
import {notFound} from 'next/navigation';
 
/**
 * Answers every unmatched path with the localized not-found page.
 *
 * @returns {never} Always throws through `notFound()`
 */
export default function CatchAllPage() {
  notFound();
}

/** Renders the route at build time or on its first request, then serves it from the cache. */
export const dynamic = 'force-static';
