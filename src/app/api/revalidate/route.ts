/**
 * @fileoverview POST endpoint that revalidates ISR paths.
 * @description Authenticates via shared secret and archives active drafts
 * for revalidated locale+slug pairs.
 *
 * @module app/api/revalidate/route
 * @author Typeir
 * @version 1.1.0
 * @since 2.0.0
 */

import {
  CONTENT_TREE_CACHE_TAG,
  contentCacheTag,
} from '@/lib/db/content/contentCacheTags';
import { consumerRoutesFor } from '@/lib/db/content/keywordGraph';
import {
  MAIN_INDEX_SLUG,
  REGEX_CONTENT_SUFFIX,
  stripContentSuffix,
} from '@/lib/constants/content';
import { logger } from '@/lib/logging/logger';
import {
  contentTypeFromFrontmatter,
  storageContentType,
  type ContentType,
} from '@/lib/metadata/contentTypes';
import {
  archiveDraftForPath,
  classifyByListing,
  extractLocale,
  extractSlugPath,
  syncMetadataForLocales,
  type RevalidateTarget,
} from './revalidateHelpers';
import crypto from 'crypto';
import { invalidateEmbedTwin } from '@/lib/cache/embedTwin';
import { cacheInvalidator } from '@/lib/cache/invalidator';
import { clearServerCaches } from '@/lib/cache/registry';
import { ogCardRouteFor } from '@/lib/seo/og/ogPath';
import { NextRequest, NextResponse } from 'next/server';
import { LIBRARY_SEGMENT } from '@/lib/constants/content';

const log = logger.child({ module: 'API:Revalidate' });

/**
 * POST /api/revalidate
 *
 * @description Revalidates one or more library paths via ISR.
 */
export async function POST(req: NextRequest) {
  const secret = process.env.REVALIDATION_SECRET;

  if (!secret) {
    return NextResponse.json(
      { error: 'Revalidation is not configured' },
      { status: 503 },
    );
  }

  const provided = req.headers.get('x-revalidation-secret');
  if (
    !provided ||
    provided.length !== secret.length ||
    !crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(secret))
  ) {
    return NextResponse.json({ error: 'Invalid secret' }, { status: 401 });
  }

  let body: { paths?: (string | RevalidateTarget)[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { paths } = body;
  if (!Array.isArray(paths) || paths.length === 0) {
    return NextResponse.json(
      { error: 'Missing or empty: paths' },
      { status: 400 },
    );
  }

  if (paths.length > 50) {
    return NextResponse.json(
      { error: 'Too many paths (max 50)' },
      { status: 400 },
    );
  }

  const results: { path: string; status: 'ok' | 'error'; error?: string }[] =
    [];

  /* Any push can add or rename files, so the repo tree listing goes stale
     with the content. Busted — and the in-memory caches cleared — before the
     loop, because this same request classifies paths by directory listing and
     must not classify against the tree cached before the push. */
  cacheInvalidator.invalidateTag(CONTENT_TREE_CACHE_TAG);
  clearServerCaches();

  const pendingSync = new Map<string, Set<ContentType>>();

  for (const target of paths) {
    const p = typeof target === 'string' ? target : target?.path;
    const declared =
      typeof target === 'string' ? undefined : target?.contentType;

    if (typeof p !== 'string' || !p.startsWith('/')) {
      results.push({ path: String(p), status: 'error', error: 'Invalid path' });
      continue;
    }

    try {
      const variants: string[] = [];
      const pushVariant = (v: string) => {
        const normalized = v.replace(/\/+$|\s+/g, '');
        if (!variants.includes(normalized)) variants.push(normalized);
      };

      pushVariant(p);

      const parts = p.split('/').filter(Boolean);
      if (parts.length > 0) {
        const last = parts[parts.length - 1];
        if (REGEX_CONTENT_SUFFIX.test(last)) {
          const withoutSuffix =
            '/' + parts.slice(0, -1).concat(stripContentSuffix(last)).join('/');
          pushVariant(withoutSuffix);
        }
        pushVariant(
          p.endsWith(`/${MAIN_INDEX_SLUG}`) ? p : `${p}/${MAIN_INDEX_SLUG}`,
        );
      }

      const locale = extractLocale(p);
      const slugPath = extractSlugPath(p);

      /* The fetch registers its tag under the suffix-stripped slug `getFile`
         normalises to, so the tag busted here must drop the suffix too. */
      const slugSegments = slugPath.split('/').filter(Boolean);
      if (slugSegments.length > 0) {
        slugSegments[slugSegments.length - 1] = stripContentSuffix(
          slugSegments[slugSegments.length - 1],
        );
      }
      const canonicalSlug = slugSegments.join('/');
      const fetchTag =
        locale && canonicalSlug ? contentCacheTag(locale, canonicalSlug) : null;

      log.message('Revalidating path variants', {
        path: p,
        variants,
        locale,
        slugPath,
        fetchTag,
      });

      if (fetchTag) {
        cacheInvalidator.invalidateTag(fetchTag);
        log.message('Invalidated fetch cache tag', { tag: fetchTag });
      }

      /* A folder-named index (`scion/scion.vocation.mdx`) and `main.mdx` both
         answer for their folder's route, and the fetch for that route is
         tagged under the folder slug, so the folder page outlives the push
         unless its tag and route are busted as well. */
      const leaf = slugSegments[slugSegments.length - 1];
      const folderSegments = slugSegments.slice(0, -1);
      const isFolderIndex =
        folderSegments.length > 0 &&
        (leaf === MAIN_INDEX_SLUG ||
          leaf === folderSegments[folderSegments.length - 1]);
      if (isFolderIndex) {
        const folderSlug = folderSegments.join('/');
        if (locale) {
          const folderTag = contentCacheTag(locale, folderSlug);
          cacheInvalidator.invalidateTag(folderTag);
          log.message('Invalidated folder fetch cache tag', { tag: folderTag });
        }
        pushVariant('/' + parts.slice(0, -1).join('/'));
      }

      for (const v of variants) {
        try {
          cacheInvalidator.invalidateRoute(v, 'page');
          cacheInvalidator.invalidateRoute(v, 'layout');
          invalidateEmbedTwin(v);
          log.message('Revalidated', { path: v });
        } catch (err) {
          log.warning('Failed to revalidate variant', {
            path: v,
            error: err instanceof Error ? err.message : String(err),
          });
        }
      }

      const cardSlugs = isFolderIndex
        ? [canonicalSlug, folderSegments.join('/')]
        : [canonicalSlug];
      for (const cardSlug of cardSlugs) {
        const ogRoute = ogCardRouteFor(cardSlug);
        if (!ogRoute) continue;
        cacheInvalidator.invalidateRoute(ogRoute);
        log.message('Revalidated OG card', { route: ogRoute });
      }

      /* A shard is copied into every consuming page at compile, so the pages
         holding this file's prose go stale with it. */
      if (locale) {
        try {
          const consumers = await consumerRoutesFor(locale, p);
          for (const route of consumers) {
            cacheInvalidator.invalidateRoute(route, 'page');
            invalidateEmbedTwin(route);
          }
          if (consumers.length > 0) {
            log.message('Revalidated keyword consumers', {
              producer: p,
              count: consumers.length,
            });
          }
        } catch (err) {
          log.warning('Consumer revalidation failed', {
            path: p,
            error: err instanceof Error ? err.message : String(err),
          });
        }
      }

      results.push({ path: p, status: 'ok' });

      await archiveDraftForPath(locale, slugPath);

      const contentType =
        contentTypeFromFrontmatter(declared) ??
        (locale ? await classifyByListing(locale, slugPath) : null);
      if (locale && contentType) {
        const forLocale = pendingSync.get(locale) ?? new Set<ContentType>();
        forLocale.add(storageContentType(contentType));
        pendingSync.set(locale, forLocale);
      }
    } catch (err) {
      results.push({
        path: p,
        status: 'error',
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  const metadata = await syncMetadataForLocales(pendingSync);

  /* The sync rewrote metadata, so every cache built from it — the keyword
     graph above all — is now stale. Without this, consumer-page revalidation
     reads a graph frozen at the first request of the process's life. */
  clearServerCaches();

  log.message('ISR revalidation completed', {
    total: paths.length,
    ok: results.filter((r) => r.status === 'ok').length,
    errors: results.filter((r) => r.status === 'error').length,
    metadataSynced: metadata.filter((m) => m.status === 'ok').length,
    metadataErrors: metadata.filter((m) => m.status === 'error').length,
  });

  return NextResponse.json({ results, metadata }, { status: 200 });
}
