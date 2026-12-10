/**
 * @fileoverview Tests for lab route discovery.
 *
 * @module tests/unit/src/app/[locale]/labs/labIndex.test
 * @version 0.3.0
 * @author Typeir
 * @since 2026-09-04
 */

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { labRoutes } from '@/app/[locale]/labs/labIndex';

let root: string;

const addFile = (...segments: string[]) => {
  const file = path.join(root, ...segments);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, '');
};

beforeAll(() => {
  root = mkdtempSync(path.join(tmpdir(), 'labs-'));
  addFile('index.mdx');
  addFile('sheets', 'index.mdx');
  addFile('sheets', 'monster.mdx');
  addFile('trees.mdx');
  addFile('sheets', 'notes.txt');
  mkdirSync(path.join(root, 'empty'));
});

afterAll(() => {
  rmSync(root, { recursive: true, force: true });
});

describe('labRoutes', () => {
  it('finds every lab that has an MDX file', () => {
    const hrefs = labRoutes(root).map((route) => route.href);
    expect(hrefs).toEqual(['labs/sheets', 'labs/sheets/monster', 'labs/trees']);
  });

  it('leaves the index itself out of its own list', () => {
    expect(labRoutes(root).map((route) => route.href)).not.toContain('labs');
  });

  it('names a lab by its last segment', () => {
    const lab = labRoutes(root).find(
      (route) => route.href === 'labs/sheets/monster',
    );
    expect(lab?.name).toBe('monster');
    expect(lab?.segments).toEqual(['sheets', 'monster']);
  });

  it('returns nothing for a missing directory', () => {
    expect(labRoutes(path.join(root, 'missing'))).toEqual([]);
  });

  it('reads the real labs folder by default', () => {
    expect(Array.isArray(labRoutes())).toBe(true);
  });
});
