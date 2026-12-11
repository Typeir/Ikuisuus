/**
 * @fileoverview `ik diff` — Show changes in both repos.
 * @module scripts/multirepo/commands/diff
 * @author Typeir
 * @version 1.0.0
 * @since 2026-04-11
 * @deprecated A Glaux TUI over Google `repo` or another multirepo manager replaces the in-house `ik`.
 * @todo Replace `ik` with a Glaux TUI over Google `repo` or another multirepo manager.
 */

import type { CommandMeta } from '../../utils/cli-loader';
import { cmdPassthrough } from '../git';

/** Command metadata for the fs-based loader. */
export const meta: CommandMeta = {
  name: 'diff',
  description: 'Diff both repos',
};

/**
 * Runs `git diff` in both repos.
 * @param {string[]} args - Arguments forwarded verbatim to `git diff`.
 */
export function run(args: string[]): void {
  cmdPassthrough('diff', args);
}
