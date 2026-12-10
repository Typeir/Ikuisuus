/**
 * @fileoverview Lab route discovery.
 * @description Turns each MDX file of the labs folder into a route.
 *
 * @module app/[locale]/labs/labIndex
 * @version 0.2.0
 * @author Typeir
 * @since 2026-09-04
 */

import { listLabPages } from '@/modules/labs/infrastructure/labsContent';

/**
 * One lab route.
 *
 * @property {string} href - Route below the locale, e.g. `labs/sheets/monster`
 * @property {string} name - Last segment, the lab's own name
 * @property {string[]} segments - Every segment below `labs`
 */
export interface LabRoute {
  href: string;
  name: string;
  segments: string[];
}

/**
 * Lists every lab route.
 *
 * @param {string} [dir] - Folder to scan, the labs folder by default
 * @returns {LabRoute[]} Routes sorted by href
 */
export function labRoutes(dir?: string): LabRoute[] {
  return listLabPages(dir).map((segments) => ({
    href: ['labs', ...segments].join('/'),
    name: segments[segments.length - 1],
    segments,
  }));
}
