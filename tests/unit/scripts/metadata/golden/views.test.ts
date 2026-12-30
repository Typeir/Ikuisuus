/**
 * @fileoverview Tests the text views of golden blocks.
 *
 * @module tests/unit/scripts/metadata/golden/views.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import {
  clauseTags,
  findImage,
  pageTitle,
  proseView,
  sourceOfRecord,
  sourceLines,
} from '@scripts/metadata/golden/views';
import { describe, expect, it } from 'vitest';
import { golden } from './goldenFixture';

const PAGE = golden(
  '---\nsource: Test \n---\n\n# **Bolt**\n\n<Spell level="1" range="Touch">\n\nTargets save DEX, halving [% 2d6 fire %].\nIt smells of dark damage.\n\n<BlendedImage src="/a.png" />\n\n</Spell>\n',
);

describe('proseView', () => {
  it('keeps parsed sentences out of the loose text', () => {
    const view = proseView(PAGE.blocks);
    expect(view.stated).toEqual(['save:dex', 'damage:fire']);
    expect(view.loose).toContain('It smells of dark damage.');
    expect(view.loose).not.toContain('halving');
    expect(view.text).toContain('halving [% 2d6 fire %]');
    expect(view.text).toContain('range = Touch');
  });

  it('reads only the lines of a range', () => {
    const view = proseView(PAGE.blocks, { from: 10, to: 10 });
    expect(view).toEqual({
      text: 'It smells of dark damage.',
      loose: 'It smells of dark damage.',
      stated: [],
    });
  });
});

describe('clauseTags', () => {
  it('tags the conditions the targets already have', () => {
    expect(
      clauseTags({
        rule: 'save',
        stat: 'str',
        targets: 'A grappled creature',
        having: ['grappled'],
      }),
    ).toEqual(['save:str', 'condition:grappled']);
  });
});

describe('page facts', () => {
  it('reads the title, the image and the source book', () => {
    expect(pageTitle(PAGE.blocks)).toBe('Bolt');
    expect(findImage(PAGE.blocks)).toBe('/a.png');
    expect(sourceOfRecord(PAGE)).toBe('Test');
  });
});

describe('underlined heading', () => {
  it('stands in the lines as the author wrote it', () => {
    const { blocks } = golden('# Death\n\nLife fades.\n---\n\nMore.\n');
    expect(sourceLines(blocks).slice(2, 4)).toEqual(['Life fades.', '---']);
  });
});
