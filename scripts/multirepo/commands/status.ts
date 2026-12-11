/**
 * @fileoverview `ik status` — Short git status of both repos.
 * @module scripts/multirepo/commands/status
 * @author Typeir
 * @version 1.0.0
 * @since 2026-04-11
 * @deprecated A Glaux TUI over Google `repo` or another multirepo manager replaces the in-house `ik`.
 * @todo Replace `ik` with a Glaux TUI over Google `repo` or another multirepo manager.
 */

import type { CommandMeta } from '../../utils/cli-loader';
import { CONTENT_REPO, MAIN_REPO } from '../constants';
import { git, logRepo } from '../git';

/** Command metadata for the fs-based loader. */
export const meta: CommandMeta = {
  name: 'status',
  aliases: ['st'],
  description: 'Short status of both repos',
};

/**
 * Prints short git status for both repos.
 * @param {string[]} _args - Unused; present for the CliCommand contract.
 */
export function run(_args: string[]): void {
  process.stdout.write('\n');
  logRepo('main', 'status');
  git(MAIN_REPO, ['status', '--short']);
  process.stdout.write('\n');
  logRepo('content', 'status');
  git(CONTENT_REPO, ['status', '--short']);
  process.stdout.write('\n');
}
