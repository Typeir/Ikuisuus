/**
 * @fileoverview Unit tests for the labs folder reader.
 *
 * @module tests/unit/src/modules/labs/infrastructure/labsContent.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import {
  LABS_CONTENT_DIR,
  listLabPages,
  readLabPage,
} from '@/modules/labs/infrastructure/labsContent';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

let root: string;

const addFile = (text: string, ...segments: string[]) => {
  const file = path.join(root, ...segments);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
};

beforeAll(() => {
  root = mkdtempSync(path.join(tmpdir(), 'labs-content-'));
  addFile('# Root', 'index.mdx');
  addFile('# Trees', 'trees.mdx');
  addFile('# Economy', 'economy', 'index.mdx');
  addFile('# Alchemy', 'economy', 'trades', 'alchemy.mdx');
  addFile('not a page', 'economy', 'notes.txt');
  addFile('# Data', 'economy', '_data', 'rows.mdx');
  addFile('# Draft', 'economy', '_draft.mdx');
  addFile('outside', '..', `${path.basename(root)}-outside.mdx`);
});

afterAll(() => {
  rmSync(root, { recursive: true, force: true });
  rmSync(`${root}-outside.mdx`, { force: true });
});

describe('listLabPages', () => {
  it('lists files and folder indexes as routes, sorted', () => {
    expect(listLabPages(root)).toEqual([
      ['economy'],
      ['economy', 'trades', 'alchemy'],
      ['trees'],
    ]);
  });

  it('returns nothing for a missing folder', () => {
    expect(listLabPages(path.join(root, 'missing'))).toEqual([]);
  });

  it('scans the labs folder beside src by default', () => {
    expect(LABS_CONTENT_DIR).toBe(path.resolve(process.cwd(), 'src/labs'));
    expect(Array.isArray(listLabPages())).toBe(true);
  });
});

describe('readLabPage', () => {
  it('reads a page file', () => {
    const page = readLabPage(['trees'], root);

    expect(page?.source).toBe('# Trees');
    expect(page?.file).toBe(path.join(root, 'trees.mdx'));
    expect(page?.segments).toEqual(['trees']);
    expect(page?.modified).toBeGreaterThan(0);
  });

  it('reads a folder index', () => {
    expect(readLabPage(['economy'], root)?.source).toBe('# Economy');
  });

  it('reads a nested page', () => {
    expect(readLabPage(['economy', 'trades', 'alchemy'], root)?.source).toBe(
      '# Alchemy',
    );
  });

  it('returns null for a route with no file', () => {
    expect(readLabPage(['economy', 'missing'], root)).toBeNull();
  });

  it('returns null for an empty route', () => {
    expect(readLabPage([], root)).toBeNull();
  });

  it.each([
    [['..', `${'x'}-outside`]],
    [['economy', '..', '..', 'etc']],
    [['economy/trades/alchemy']],
    [['economy\\trades']],
    [['Trees']],
    [['trees.mdx']],
    [['-trees']],
    [['']],
    [['%2e%2e']],
  ])('refuses the unsafe route %j', (segments) => {
    expect(readLabPage(segments, root)).toBeNull();
  });

  it('never leaves the folder', () => {
    const outside = `${path.basename(root)}-outside`;

    expect(readLabPage(['..', outside], root)).toBeNull();
  });

  it('reads the labs folder beside src by default', () => {
    expect(readLabPage(['test-no-such-lab'])).toBeNull();
  });
});
