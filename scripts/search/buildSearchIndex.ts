/**
 * @fileoverview Build-Time Pagefind Search Index
 * @description Collects records for each configured locale, feeds them into
 * Pagefind, and writes bundles to `public/pagefind/{locale}/`.
 * @module scripts/search/buildSearchIndex
 * @version 1.0.0
 * @author Typeir
 * @since 2026-07-22
 */

import { promises as fs } from 'fs';
import path from 'path';
import { collectRecords } from './collectRecords';

/** Locales to index. */
const LOCALES = ['en'];

/** Output root for the generated Pagefind bundles. */
const OUTPUT_ROOT = path.resolve(process.cwd(), 'public', 'pagefind');

/**
 * Main entry point for build-time search index generation.
 *
 * @remarks Removes the previous bundle first, because `writeFiles` leaves stale
 * fragments in place.
 * @remarks Writes the worker URL into pagefind.js in place of `import.meta.url`
 * so that it runs as a classic script.
 *
 * @returns {Promise<void>}
 */
async function main(): Promise<void> {
  const startMs = Date.now();
  process.stdout.write(
    `[search:index] Starting build for locales: ${LOCALES.join(', ')}\n`,
  );

  let totalRecords = 0;

  for (const locale of LOCALES) {
    /** Dynamic import — pagefind is ESM-only with no CJS exports map. */
    const { createIndex } = await import('pagefind');
    const { index } = await createIndex({
      forceLanguage: locale,
    });

    if (!index) {
      console.error(
        `[search:index] Failed to create Pagefind index for locale: ${locale}`,
      );
      continue;
    }

    process.stdout.write(
      `[search:index] Collecting records for locale: ${locale}\n`,
    );
    const records = await collectRecords(locale);
    totalRecords += records.length;
    process.stdout.write(
      `[search:index] Collected ${records.length} records\n`,
    );

    for (const record of records) {
      await index.addCustomRecord({
        url: record.url,
        content: record.content,
        language: record.language,
        meta: record.meta,
        filters: record.filters,
      });
    }

    const outputPath = path.join(OUTPUT_ROOT, locale);
    await fs.rm(outputPath, { recursive: true, force: true });
    process.stdout.write(`[search:index] Writing index to: ${outputPath}\n`);
    await index.writeFiles({ outputPath });

    const pagefindJs = path.join(outputPath, 'pagefind.js');
    const raw = await fs.readFile(pagefindJs, 'utf-8');
    const patched = raw.replace(
      /import\.meta\.url/g,
      JSON.stringify(`/pagefind/${locale}/pagefind.js`),
    );
    if (patched !== raw) {
      await fs.writeFile(pagefindJs, patched, 'utf-8');
      process.stdout.write(
        `[search:index] Patched import.meta.url in pagefind.js\n`,
      );
    }
  }

  const elapsed = ((Date.now() - startMs) / 1000).toFixed(1);
  process.stdout.write(
    `[search:index] Done — indexed ${totalRecords} records across ${LOCALES.length} locale(s) in ${elapsed}s\n`,
  );
}

main().catch((error) => {
  console.error('[search:index] Fatal error:', error);
  process.exit(1);
});
