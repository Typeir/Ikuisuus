/**
 * @fileoverview Interactive TUI for the ik multirepo CLI.
 * @module scripts/multirepo/tui
 * @author Typeir
 * @version 2.0.0
 * @since 2026-03-23
 * @deprecated A Glaux TUI over Google `repo` or another multirepo manager replaces the in-house `ik`.
 * @todo Replace `ik` with a Glaux TUI over Google `repo` or another multirepo manager.
 */

import { cancel, intro, isCancel, note, outro, select } from '@clack/prompts';

import { C, LOGO, type MenuOption } from './constants';
import { repoSummaryLine } from './git';
import { TUI_HANDLERS } from './tui-handlers';

/**
 * Exits the process when the prompt returns the cancel symbol.
 * @param {unknown} value - Value returned by a clack prompt (may be a cancel symbol).
 * @returns {void}
 */
export function guardCancel(
  value: unknown,
): asserts value is NonNullable<typeof value> {
  if (isCancel(value)) {
    cancel('Cancelled.');
    process.exit(0);
  }
}

/**
 * Menu definition for the top-level selector.
 *
 * @interface MenuEntry
 * @property {MenuOption} value - Dispatch key for `TUI_HANDLERS`.
 * @property {string} label - Human-readable label with emoji.
 */
interface MenuEntry {
  value: MenuOption;
  label: string;
}

/** Ordered list of menu entries shown to the user. */
const MENU_ENTRIES: MenuEntry[] = [
  {
    value: 'status',
    label: '📋  status       — show dirty files in both repos',
  },
  { value: 'add', label: '➕  add          — stage files' },
  { value: 'commit', label: '✅  commit       — commit both repos' },
  { value: 'push', label: '🚀  push         — push both repos' },
  { value: 'pull', label: '⬇️   pull         — pull both repos' },
  { value: 'fetch', label: '🔄  fetch        — fetch remotes' },
  { value: 'log', label: '📜  log          — recent commits' },
  { value: 'diff', label: '🔍  diff         — show changes' },
  { value: 'stash', label: '📦  stash        — stash / pop' },
  { value: 'branch', label: '🌿  branch       — list / manage branches' },
  { value: 'passthrough', label: '⚙️   passthrough  — run any git command' },
  { value: 'quit', label: '🚪  quit         — exit ik' },
];

/**
 * Runs the interactive CLI loop starting with a repo-state note and a menu select
 * @returns {Promise<void>} Resolves when the user chooses `quit`.
 */
export async function runInteractive(): Promise<void> {
  process.stdout.write(`${C.cyan}${LOGO}${C.reset}\n`);
  intro(`${C.cyan}ik${C.reset}  — multirepo workspace CLI`);

  while (true) {
    note(repoSummaryLine(), 'repo state');

    const action = await select<MenuOption>({
      message: 'What do you want to do?',
      options: MENU_ENTRIES,
    });
    guardCancel(action);

    if (action === 'quit') {
      break;
    }

    await TUI_HANDLERS[action as Exclude<MenuOption, 'quit'>]();
  }

  outro('Bye');
}
