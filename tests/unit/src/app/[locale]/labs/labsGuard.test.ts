/**
 * @fileoverview Proof that every labs route file runs the admin guard.
 * @description Lists each `page.tsx`, `layout.tsx` and `route.ts` under the labs segment and fails on one that does not await `requireLabsAdmin`.
 *
 * @module tests/unit/src/app/[locale]/labs/labsGuard.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { readdirSync, readFileSync } from 'fs';
import { join, relative, resolve } from 'path';
import { describe, expect, it } from 'vitest';

const LABS_ROOT = resolve(process.cwd(), 'src/app/[locale]/labs');
const ROUTE_FILES = new Set(['page.tsx', 'layout.tsx', 'route.ts']);
const GUARD_CALL = /await requireLabsAdmin\(/;
const GUARD_IMPORT =
  /import \{[^}]*\brequireLabsAdmin\b[^}]*\} from '@\/lib\/auth\/requireAdmin';/;

const routeFiles = (directory: string): string[] =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return routeFiles(path);
    return ROUTE_FILES.has(entry.name) ? [path] : [];
  });

const files = routeFiles(LABS_ROOT).map((path) =>
  relative(LABS_ROOT, path).replace(/\\/g, '/'),
);

describe('labs admin guard', () => {
  it('finds the segment layout and the index page', () => {
    expect(files).toContain('layout.tsx');
    expect(files).toContain('page.tsx');
  });

  it.each(files)('%s awaits the guard', (file) => {
    const source = readFileSync(join(LABS_ROOT, file), 'utf-8');

    expect(source).toMatch(GUARD_IMPORT);
    expect(source).toMatch(GUARD_CALL);
  });

  it('renders the segment per request', () => {
    const layout = readFileSync(join(LABS_ROOT, 'layout.tsx'), 'utf-8');

    expect(layout).toContain("export const dynamic = 'force-dynamic';");
  });
});
