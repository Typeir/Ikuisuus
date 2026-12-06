/**
 * @fileoverview Module for src/app/[locale]/[...rest]/page.tsx
 * @module src/app/[locale]/[...rest]/page
 * @author Typeir
 * @version 1.0.0
 * @since 2.0.0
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