/**
 * @fileoverview Tests for the material metadata generator.
 * @module tests/unit/scripts/metadata/generateMaterialMetadata.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-29
 */

import { loadSharedData } from '@scripts/metadata';
import {
  formsOf,
  parseMaterialSource,
} from '@scripts/metadata/generateMaterialMetadata';
import { beforeAll, describe, expect, it } from 'vitest';

let sharedData: Awaited<ReturnType<typeof loadSharedData>>;

beforeAll(async () => {
  sharedData = await loadSharedData();
});

const PATH = 'src/content/en/items/materials/test-material.material.mdx';

const PAGE = `---
source: Ikuisuus
contentType: materials
aspects:
  - form:knife
  - form:seed
---

# Test Material

<Material
  quality="Superior"
  availability="Test place"
  burden="[= 1 burden =]"
  price="100 gp">

First line of the text.
Second line of the text.

Another paragraph.

</Material>
`;

/**
 * Parses a page into a plain record.
 *
 * @param {string} raw - Page text
 * @returns {Record<string, unknown>} Metadata row
 */
const parse = (raw: string): Record<string, unknown> =>
  parseMaterialSource(raw, PATH, sharedData) as Record<string, unknown>;

describe('formsOf', () => {
  it('keeps the form aspects without their prefix', () => {
    expect(formsOf(['form:knife', 'school:evocation', 'form:seed'])).toEqual([
      'knife',
      'seed',
    ]);
  });
});

describe('parseMaterialSource', () => {
  it('reads the identity of the page', () => {
    const row = parse(PAGE);
    expect(row.slug).toBe('test-material');
    expect(row.title).toBe('Test Material');
    expect(row.link).toBe('/library/items/materials/test-material');
  });

  it('reads the forms from the aspects and the slots from the element', () => {
    const row = parse(PAGE);
    expect(row.forms).toEqual(['knife', 'seed']);
    expect(row.quality).toBe('superior');
    expect(row.availability).toBe('Test place');
    expect(row.price).toBe('100 gp');
    expect(row.weight).toBe('1 burden');
    expect(row.tags).toEqual(expect.arrayContaining(['form:knife', 'form:seed']));
  });

  it('takes the first paragraph as the description', () => {
    expect(parse(PAGE).description).toBe(
      'First line of the text.\nSecond line of the text.',
    );
  });

  it('leaves out the slots a page does not write', () => {
    const row = parse('# Bare\n\n<Material>\n\nText.\n\n</Material>\n');
    expect(row.forms).toEqual([]);
    expect(row).not.toHaveProperty('quality');
    expect(row).not.toHaveProperty('price');
    expect(row).not.toHaveProperty('weight');
    expect(row.description).toBe('Text.');
  });
});
