/**
 * @fileoverview Compiles a labs MDX page on the server.
 * @description Uses the library's static compiler, so labs pages share its plugins, and keeps one result per file version.
 *
 * @module modules/labs/application/compileLabPage
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import 'server-only';

import { compileStatic } from '@/modules/library/infrastructure/compile/compileStatic';
import type { ReactNode } from 'react';
import { pathToFileURL } from 'url';
import { readLabPage, type LabPageSource } from '../infrastructure/labsContent';
import { labsComponents } from '../presentation/labsComponents';

/**
 * A compiled labs page.
 *
 * @property {ReactNode} content - Rendered MDX
 * @property {string | null} title - Frontmatter title, or null when absent
 */
export interface CompiledLabPage {
  content: ReactNode;
  title: string | null;
}

/**
 * Compiled pages by file path and change time.
 *
 * @type {Map<string, Promise<CompiledLabPage>>}
 */
const compiled = new Map<string, Promise<CompiledLabPage>>();

/**
 * Compiles one page and raises the compiler's error instead of rendering it.
 *
 * @param {LabPageSource} page - Page read from disk
 * @param {string} locale - Locale that shorthand links expand into
 * @returns {Promise<CompiledLabPage>} The compiled page
 */
async function compilePage(
  page: LabPageSource,
  locale: string,
): Promise<CompiledLabPage> {
  const result = await compileStatic({
    source: page.source,
    components: labsComponents,
    baseUrl: pathToFileURL(page.file).toString(),
    parseFrontmatter: true,
    locale,
  });
  if (result.error) throw result.error;

  const title = (result.frontmatter as { title?: unknown }).title;
  return {
    content: result.content,
    title: typeof title === 'string' ? title : null,
  };
}

/**
 * Compiles the labs page of a route.
 *
 * @param {string[]} segments - Route segments below `labs`
 * @param {string} locale - Locale of the request
 * @param {string} [root] - Folder that holds the pages
 * @returns {Promise<CompiledLabPage | null>} The page, or null when the route has none
 */
export async function compileLabPage(
  segments: string[],
  locale: string,
  root?: string,
): Promise<CompiledLabPage | null> {
  const page = readLabPage(segments, root);
  if (!page) return null;

  const key = `${locale}:${page.file}:${page.modified}`;
  const cached = compiled.get(key);
  if (cached) return cached;

  const pending = compilePage(page, locale);
  compiled.set(key, pending);
  pending.catch(() => compiled.delete(key));
  return pending;
}

/**
 * Drops every compiled page.
 *
 * @returns {void}
 */
export function clearLabPageCache(): void {
  compiled.clear();
}
