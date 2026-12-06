/**
 * @fileoverview Renames the awakening tiers and moves the heirloom rarity levels, per the rulings of Oct 2026.
 * @description Dry run by default; `--apply` writes, `--out <file>` saves the
 * report.
 * @remarks Legendary and Mythic awakenings become Twice Awakened and Thrice
 * Awakened.
 * @remarks Rarity tiers start at Uncommon 1, Rare 7, Very Rare 13, Legendary 19
 * and Mythic 25.
 */

import { pathToFileURL } from 'node:url';
import { emit, parseFlags, readText } from './codemod-io.mjs';
import { run } from './codemod-v2-rules.mjs';

/** Heroic Awakening page. */
const AWAKENING = 'src/content/en/rules/creatures-critters-and-characters/heroic-awakening/main.mdx';

/** Heirloom index page. */
const HEIRLOOMS = 'src/content/en/items/heirlooms/main.mdx';

/**
 * Exact edits, each with its ruling and the number of times `from` must match.
 *
 * @type {ReadonlyArray<{ path: string, ruling: string, from: string, to: string, count: number }>}
 */
export const EDITS = [
  {
    path: AWAKENING,
    ruling: 'Legendary awakening becomes Twice Awakened',
    from: 'is considered **Legendary**. A Legendary creature',
    to: 'is **Twice Awakened**. A Twice Awakened creature',
    count: 1,
  },
  {
    path: AWAKENING,
    ruling: 'Mythic awakening becomes Thrice Awakened',
    from: 'becomes **Mythic**. A Mythic creature',
    to: 'becomes **Thrice Awakened**. A Thrice Awakened creature',
    count: 1,
  },
  {
    path: AWAKENING,
    ruling: 'tier names follow',
    from: 'The Legendary and Mythic values do not stack, and no further increases are made beyond Mythic.',
    to: 'The Twice Awakened and Thrice Awakened values do not stack, and no further increases are made beyond Thrice Awakened.',
    count: 1,
  },
  {
    path: HEIRLOOMS,
    ruling: 'Rare runs levels 7 to 12 (28 Oct 2026)',
    from: '- **Rare** _(recommended for adventurers of level 3 or above)_',
    to: '- **Rare** _(recommended for adventurers of level 7 or above)_',
    count: 1,
  },
  {
    path: HEIRLOOMS,
    ruling: 'Very Rare runs levels 13 to 18',
    from: '- **Very Rare** _(recommended for adventurers of level 7 or above)_',
    to: '- **Very Rare** _(recommended for adventurers of level 13 or above)_',
    count: 1,
  },
  {
    path: HEIRLOOMS,
    ruling: 'Legendary runs levels 19 to 24',
    from: '- **Legendary** _(recommended for adventurers of level 15 or above)_',
    to: '- **Legendary** _(recommended for adventurers of level 19 or above)_',
    count: 1,
  },
  {
    path: HEIRLOOMS,
    ruling: 'Mythic runs levels 25 to 30',
    from: '- **Mythic Artifact** _(recommended for adventurers of level 20 or above)_',
    to: '- **Mythic Artifact** _(recommended for adventurers of level 25 or above)_',
    count: 1,
  },
];

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const result = run(EDITS, readText);
  const notes = ['## Rulings applied', ...result.applied.map((item) => `- ${item.path}: ${item.ruling}`)];
  emit('codemod-v2-terms', result.edits, parseFlags(process.argv.slice(2)), notes);
}
