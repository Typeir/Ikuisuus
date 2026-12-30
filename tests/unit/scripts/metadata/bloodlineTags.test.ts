/**
 * @fileoverview Tests the tags of a boon.
 *
 * @module tests/unit/scripts/metadata/bloodlineTags.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import {
  boonTags,
  normalizeForTagging,
} from '@scripts/metadata/bloodlineTags';
import { describe, expect, it } from 'vitest';
import { SHARED_DATA } from './golden/goldenFixture';

/** View whose sentences the grammar did not read. */
const unread = (text: string) => ({ text, loose: text, stated: [] });

describe('normalizeForTagging', () => {
  it('keeps the words of a link and drops its target', () => {
    expect(normalizeForTagging('See [Stealth](/rules/stealth)')).toBe(
      'See Stealth',
    );
  });
});

describe('boonTags', () => {
  it('derives proficiency and rest tags from the text', () => {
    expect(
      boonTags(
        'Sneak',
        '2 BP',
        unread('You are proficient in Stealth. Once per Recovery.'),
        SHARED_DATA,
      ),
    ).toEqual(
      expect.arrayContaining([
        'proficiency:skill',
        'proficiency:stealth',
        'resource:per-recovery',
      ]),
    );
  });

  it('takes the tags the clauses state', () => {
    expect(
      boonTags(
        'Howl',
        '3 BP',
        { text: 'Howl.', loose: '', stated: ['save:wis'] },
        SHARED_DATA,
      ),
    ).toEqual(['save:wis']);
  });
});
