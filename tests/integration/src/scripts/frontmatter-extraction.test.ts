/**
 * Frontmatter Isolation Integration Tests
 *
 * @fileoverview Guards the shared frontmatter handling used by every metadata
 * generator
 *
 * @module tests/integration/frontmatter-extraction
 * @version 1.0.0
 * @author Typeir
 * @since 2026-08-15
 *
 * @requires vitest Testing framework
 * @requires @scripts/metadata/sourceParser Source parser
 *
 * @example
 * // Run these tests
 * npm run test:file tests/integration/src/scripts/frontmatter-extraction.test.ts
 */

import { compileGolden } from '@scripts/metadata/golden/compileGolden';
import { blankFrontmatter } from '@/lib/md/blankFrontmatter';
import { pageTitle } from '@scripts/metadata/golden/views';
import { parseMetadataFromSource } from '@scripts/metadata/sourceParser';
import { readFileSync } from 'fs';
import path from 'path';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  loadSharedData,
  parseDescription,
} from '../../../../scripts/metadata';

/**
 * Fixture carrying a `source` / `contentType` frontmatter block.
 * @constant {string}
 */
const TRINKET_FIXTURE = path.resolve(
  process.cwd(),
  'tests/fixtures/trinkets/frontmatter-trinket.mdx',
);

/**
 * MDX sample used for the pure line-fidelity assertions.
 * @constant {string}
 */
const SAMPLE = [
  '---',
  'source: Ikuisuus',
  'contentType: trinkets',
  '---',
  '',
  '# Signal Whistle',
  '',
  'A carved bone whistle.',
  '',
  '---',
  '',
  'Trailing prose.',
].join('\n');

/**
 * Shared data loaded once before all tests
 * @type {Object}
 */
let sharedData: Awaited<ReturnType<typeof loadSharedData>>;

describe('Frontmatter isolation', () => {
  beforeAll(async () => {
    sharedData = await loadSharedData();
  });

  describe('blankFrontmatter', () => {
    it('empties the frontmatter block without moving any line', () => {
      const blanked = blankFrontmatter(SAMPLE);
      const before = SAMPLE.split('\n');
      const after = blanked.split('\n');

      expect(after).toHaveLength(before.length);
      expect(after.slice(0, 4)).toEqual(['', '', '', '']);
      expect(after[5]).toBe('# Signal Whistle');
      expect(blanked).not.toContain('source:');
      expect(blanked).not.toContain('contentType:');
    });

    it('leaves content without frontmatter untouched', () => {
      const body = '# Title\n\nProse.\n';

      expect(blankFrontmatter(body)).toBe(body);
    });

    it('keeps a thematic break below the body', () => {
      expect(blankFrontmatter(SAMPLE).split('\n')[9]).toBe('---');
    });
  });

  describe('shared parsers on raw file content', () => {
    it('reads the title from below the frontmatter', () => {
      const { record } = compileGolden(SAMPLE, TRINKET_FIXTURE, sharedData, {
        kind: 'trinket',
      });
      expect(pageTitle(record.blocks)).toBe('Signal Whistle');
    });

    it('describes the prose rather than the YAML fields', () => {
      const description = parseDescription(SAMPLE);

      expect(description).toBe('A carved bone whistle.');
    });
  });

  describe('trinket generator', () => {
    it('extracts the item type from below the title', async () => {
      const result = parseMetadataFromSource(
        readFileSync(TRINKET_FIXTURE, 'utf8'),
        TRINKET_FIXTURE,
        sharedData,
      ).records[0] as Record<string, unknown>;

      expect(result.itemType).toBe('Adventuring Gear');
    });

    it('extracts prose as the description', async () => {
      const result = parseMetadataFromSource(
        readFileSync(TRINKET_FIXTURE, 'utf8'),
        TRINKET_FIXTURE,
        sharedData,
      ).records[0] as Record<string, unknown>;

      expect(result.description).toContain('carved bone whistle');
      expect(String(result.description)).not.toContain('contentType');
    });

    it('leaks no frontmatter field into any value', async () => {
      const result = parseMetadataFromSource(
        readFileSync(TRINKET_FIXTURE, 'utf8'),
        TRINKET_FIXTURE,
        sharedData,
      ).records[0] as Record<string, unknown>;

      expect(JSON.stringify(result)).not.toContain('source: Ikuisuus');
    });
  });
});
