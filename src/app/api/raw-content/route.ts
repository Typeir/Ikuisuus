/**
 * @fileoverview Raw Content API Route
 * @description Returns the raw MDX source text for any content file.
 *
 * @module app/api/raw-content/route
 * @version 1.0.0
 * @author Typeir
 * @since 2026-07-20
 */

import {
  CONTENT_SUBDIRS,
  type ContentKind,
} from '@/lib/constants/contentPaths';
import { existsSync } from 'fs';
import { readFile } from 'fs/promises';
import { NextResponse } from 'next/server';
import { resolve, sep } from 'path';

/**
 * Shape of a locale folder name.
 */
const LOCALE_PATTERN = /^[a-z]{2}$/;

function stripFrontmatter(content: string): string {
  if (!content.startsWith('---')) return content;
  const closeIdx = content.indexOf('\n---', 3);
  if (closeIdx === -1) return content;
  return content.slice(closeIdx + 4).trim();
}

/**
 * Resolves a content file, refusing any path outside its type's folder.
 *
 * @param {unknown} locale - Requested locale
 * @param {string} dir - Content folder of the type
 * @param {unknown} slug - Requested slug
 * @returns {string | null} Absolute path, or null when the request leaves the folder
 */
function resolveContentFile(
  locale: unknown,
  dir: string,
  slug: unknown,
): string | null {
  if (typeof locale !== 'string' || !LOCALE_PATTERN.test(locale)) return null;
  if (typeof slug !== 'string' || slug.includes('\\')) return null;
  const folder = resolve(process.cwd(), 'src', 'content', locale, dir);
  const file = resolve(folder, `${slug}.mdx`);
  return file.startsWith(folder + sep) ? file : null;
}

/**
 * Returns the MDX source of one content file without its frontmatter.
 *
 * @param {Request} req - Request whose JSON body holds `type`, `slug` and an optional `locale`
 * @returns {Promise<NextResponse>} Source, 400 on a bad body, 404 when missing, 500 on failure
 */
export async function POST(req: Request) {
  try {
    const { type, slug, locale = 'en' } = await req.json();
    if (!type || !slug)
      return NextResponse.json(
        { error: 'type and slug required' },
        { status: 400 },
      );
    const dir = CONTENT_SUBDIRS[type as ContentKind];
    if (!dir)
      return NextResponse.json(
        { error: `Unknown type: ${type}` },
        { status: 400 },
      );

    const filePath = resolveContentFile(locale, dir, slug);
    if (!filePath)
      return NextResponse.json(
        { error: 'Invalid slug or locale' },
        { status: 400 },
      );
    if (!existsSync(filePath))
      return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const content = await readFile(filePath, 'utf-8');
    const clean = stripFrontmatter(content);
    return NextResponse.json({ content: clean });
  } catch (err) {
    return NextResponse.json(
      { error: 'Failed to read content' },
      { status: 500 },
    );
  }
}
