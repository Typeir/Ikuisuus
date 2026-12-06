/**
 * @fileoverview Gives resistance, vulnerability and immunity their damage reduction values.
 * @description Dry run by default; `--apply` writes, `--out <file>` saves the
 * report.
 * @remarks Ruled 2 Dec 2026; resistance is 1 plus 1 per 10 levels.
 * @remarks Vulnerability is −3 and immunity 6.
 * @remarks Sheets keep the words; the rule gives the numbers.
 * @remarks Not idempotent; a second run throws.
 */

import { pathToFileURL } from 'node:url';
import { emit, parseFlags, readText } from './codemod-io.mjs';
import { run } from './codemod-v2-rules.mjs';

/** Damage page. */
const DAMAGE = 'src/content/en/rules/steel-and-strife/damage.rule.mdx';

/**
 * Damage reduction a resistance gives at a level or lethality.
 *
 * @param {number} level - Level or lethality of whatever has the resistance.
 * @returns {number} Damage reduction.
 */
export function resistanceAt(level) {
  return 1 + Math.floor(level / 10);
}

/**
 * Exact edits, each matching once.
 *
 * @type {ReadonlyArray<{ path: string, ruling: string, from: string, to: string, count: number }>}
 */
export const EDITS = [
  {
    path: DAMAGE,
    ruling: 'resistance is 1, plus 1 per 10 levels of the thing',
    from: '- **Resistance** to a damage type is damage reduction against that type.',
    to: '- **Resistance** to a damage type is damage reduction 1 against that type, plus 1 for every 10 levels (or lethality) of the creature or object that has it.',
    count: 1,
  },
  {
    path: DAMAGE,
    ruling: 'vulnerability is always −3',
    from: '- **Vulnerability** is negative damage reduction: each point steps the dice up one rung, then adds 1 to the total.',
    to: '- **Vulnerability** is damage reduction −3. Negative damage reduction steps the dice up one rung per point, then adds 1 per point to the total.',
    count: 1,
  },
  {
    path: DAMAGE,
    ruling: 'immunity is always 6',
    from: '- **Immunity** is high damage reduction.',
    to: '- **Immunity** is damage reduction 6.',
    count: 1,
  },
];

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const result = run(EDITS, readText);
  emit('codemod-v2-resistance', result.edits, parseFlags(process.argv.slice(2)), [
    '## Rulings applied',
    ...result.applied.map((item) => `- ${item.ruling}`),
  ]);
}
