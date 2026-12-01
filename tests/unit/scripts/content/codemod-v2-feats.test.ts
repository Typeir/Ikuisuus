/**
 * @fileoverview Tests for the feat ability score codemod.
 * @description The `ability` prop and score-gain prose go, and vocation offers of the deleted feat offer a feat.
 *
 * @module tests/unit/scripts/content/codemod-v2-feats.test
 * @version 0.1.0
 * @author Typeir
 * @since 2026-12-01
 */

import { describe, expect, it } from 'vitest';
import {
  DELETED_FEAT,
  EXACT,
  PARAGRAPHS,
  dropAbilityProp,
  dropParagraph,
  run,
} from '../../../../scripts/content/codemod-v2-feats.mjs';

const VOCATION = 'src/content/en/character-creation/vocations/probe/main.mdx';

describe('dropAbilityProp', () => {
  it('moves the closing `>` up when the prop line ends the tag', () => {
    const text = '<Feat\n  name="Lucky"\n  ability="Any">\nBody\n</Feat>';
    expect(dropAbilityProp(text)).toEqual({ text: '<Feat\n  name="Lucky">\nBody\n</Feat>', removed: 1 });
  });

  it('drops the prop line when another prop follows', () => {
    const text = '<Feat\n  name="Lucky"\n  ability="Any"\n  category="general"\n>';
    expect(dropAbilityProp(text)).toEqual({ text: '<Feat\n  name="Lucky"\n  category="general"\n>', removed: 1 });
  });

  it('drops an inline prop', () => {
    expect(dropAbilityProp('<Feat ability="STR" name="Brute">')).toEqual({ text: '<Feat name="Brute">', removed: 1 });
  });

  it('drops an inline prop after a category', () => {
    expect(dropAbilityProp('<Feat category="fighting style" ability="DEX">')).toEqual({
      text: '<Feat category="fighting style">',
      removed: 1,
    });
  });

  it('counts every removal', () => {
    const text = '<Feat ability="STR">\n</Feat>\n<Feat\n  ability="DEX"\n>';
    expect(dropAbilityProp(text).removed).toBe(2);
  });

  it('leaves text without the prop', () => {
    const text = '<Feat name="Lucky">\nIncrease your ability score.\n</Feat>';
    expect(dropAbilityProp(text)).toEqual({ text, removed: 0 });
  });
});

describe('dropParagraph', () => {
  it('removes the paragraph and one blank line after it', () => {
    const text = 'Intro.\n\n**Half-Feats**: grant a score.\n\n\nNext.';
    expect(dropParagraph(text, '**Half-Feats**:')).toBe('Intro.\n\n\nNext.');
  });

  it('removes a final paragraph with no blank line after it', () => {
    expect(dropParagraph('Intro.\n\n**Half-Feats**: x', '**Half-Feats**:')).toBe('Intro.\n');
  });

  it('throws when the paragraph is missing', () => {
    expect(() => dropParagraph('Intro.\n', '**Half-Feats**:')).toThrow(/missing paragraph: \*\*Half-Feats\*\*:/);
  });
});

describe('EXACT and PARAGRAPHS', () => {
  it('targets character creation pages other than the deleted feat', () => {
    for (const item of [...EXACT, ...PARAGRAPHS]) {
      expect(item.path.startsWith('src/content/en/character-creation/')).toBe(true);
      expect(item.path).not.toBe(DELETED_FEAT);
    }
  });
});

describe('run', () => {
  it.each([
    [
      'bold-linked',
      'You gain the **[Ability Score Improvement feat](/en/feats/asi)** or another feat of your choice.',
    ],
    ['plain-linked', 'You gain an [Ability Score Improvement feat](/en/feats/asi) or another feat of your choice.'],
    ['unlinked', 'You gain the Ability Score Improvement feat or another feat of your choice.'],
  ])('rewrites the %s offer to a feat', (_, line) => {
    const result = run([VOCATION], () => `${line}\n`);
    expect(result.edits[0].after).toBe('You gain a feat of your choice.\n');
    expect(result.offers).toBe(1);
  });

  it('removes the no-gain clause and keeps the rest of the line', () => {
    const text = 'You learn a Fighting Style. When you gain a Fighting Style this way, you do not increase an ability score.\r\n';
    const result = run([VOCATION], () => text);
    expect(result.edits[0].after).toBe('You learn a Fighting Style.\r\n');
    expect(result.clauses).toBe(1);
  });

  it('deletes the line when the clause was the whole line', () => {
    const text = 'Intro.\nWhen you gain a Fighting Style this way, you do not increase an ability score.\nNext.\n';
    const result = run([VOCATION], () => text);
    expect(result.edits[0].after).toBe('Intro.\nNext.\n');
    expect(result.clauses).toBe(1);
  });

  it('drops ability props and counts them', () => {
    const result = run([VOCATION], () => '<Feat ability="STR" name="Brute">\n');
    expect(result.edits[0].after).toBe('<Feat name="Brute">\n');
    expect(result.props).toBe(1);
  });

  it('skips the deleted feat without reading it', () => {
    const reads: string[] = [];
    const result = run([DELETED_FEAT, VOCATION], (path: string) => {
      reads.push(path);
      return 'Text.\n';
    });
    expect(reads).toEqual([VOCATION]);
    expect(result.edits.map((edit) => edit.path)).toEqual([VOCATION]);
  });

  it('applies an exact edit on its page', () => {
    const edit = EXACT.find((item) => item.to === '');
    if (!edit) {
      throw new Error('no deleting edit');
    }
    const result = run([edit.path], () => `Head.\n\n${edit.from}Tail.\n`);
    expect(result.edits[0].after).toBe('Head.\n\nTail.\n');
  });

  it('throws when an exact edit is missing', () => {
    expect(() => run([EXACT[0].path], () => 'Nothing.\n')).toThrow(/expected 1 of/);
  });
});
