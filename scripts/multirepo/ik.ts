#!/usr/bin/env tsx
/**
 * @fileoverview ik — Interactive multirepo sync CLI entry point.
 *
 * @module scripts/multirepo/ik
 * @author Typeir
 * @version 1.0.0
 * @since 2026-03-23
 * @deprecated A Glaux TUI over Google `repo` or another multirepo manager replaces the in-house `ik`.
 * @todo Replace `ik` with a Glaux TUI over Google `repo` or another multirepo manager.
 */

import { log } from '@clack/prompts';

import {
  loadCommands,
  resolveCommandsDir,
  type CommandRegistry,
} from '../utils/cli-loader';
import { checkSubmodule, cmdPassthrough } from './git';
import { runInteractive } from './tui';

/**
 * CLI entry point.
 */
async function main(): Promise<void> {
  process.env['IK_RUNNING'] = '1';

  const argv = process.argv.slice(2);
  const command = argv[0];
  const rest = argv.slice(1);

  if (command !== 'setup') {
    checkSubmodule();
  }

  if (!command) {
    await runInteractive();
    return;
  }

  const commandsDir = resolveCommandsDir(import.meta.url);
  const registry: CommandRegistry = await loadCommands(commandsDir);
  const match = registry.commands.get(command);

  if (match) {
    await match.run(rest);
  } else {
    cmdPassthrough(command, rest);
  }
}

main().catch((err) => {
  log.error(String(err));
  process.exit(1);
});
