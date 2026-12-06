/**
 * @fileoverview Adds the health check and the full test suite to the git
 * `pre-push` hook and keeps the Git LFS lines.
 *
 * @module scripts/bootstrap/installPrePush
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-06
 */

import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { join, relative, resolve } from 'node:path';

/** First line of the block this module owns. */
const START = '# >>> ikuisuus full suite >>>';

/** Last line of the block this module owns. */
const END = '# <<< ikuisuus full suite <<<';

/**
 * Runs the health check and the suite unless every pushed ref is a deletion and
 * then gives stdin back to the hook.
 */
const BLOCK = `${START}
# Written by scripts/bootstrap/installPrePush.ts.
ik_refs=$(cat)
if printf '%s\\n' "$ik_refs" | grep -qE '^[^ ]+ 0*[1-9a-f]'; then
  ik_root=$(git rev-parse --show-toplevel)
  for ik_step in 'run health:check' test; do
    if ! (unset $(git rev-parse --local-env-vars) && cd / && cd "$ik_root" && npm $ik_step </dev/null >&2); then
      echo "pre-push: npm $ik_step failed, nothing was pushed." >&2
      exit 1
    fi
  done
fi
exec <<IK_REFS
$ik_refs
IK_REFS
${END}`;

/** Body of the hook that `git lfs install` writes. */
const LFS_BODY = `command -v git-lfs >/dev/null 2>&1 || { printf >&2 "\\n%s\\n\\n" "This repository is configured for Git LFS but 'git-lfs' was not found on your path."; exit 2; }
git lfs pre-push "$@"`;

/** Lines a hook may hold and still count as the one Git LFS wrote. */
const LFS_LINE = /^(#!.*\bsh|command -v git-lfs .*|git lfs pre-push "\$@")?$/;

/**
 * Removes this module's block from a hook.
 *
 * @param {string} hook - Hook text.
 * @returns {string} Text without the block.
 */
function withoutBlock(hook: string): string {
  const start = hook.indexOf(START);
  const end = hook.indexOf(END);
  return start === -1 || end < start
    ? hook
    : hook.slice(0, start) + hook.slice(end + END.length).replace(/^\n/, '');
}

/**
 * Builds the hook text.
 *
 * @param {string | null} current - Text of the installed hook, or null when there is none.
 * @returns {string | null} New text, or null when someone else wrote the hook.
 */
export function prePushHook(current: string | null): string | null {
  const rest = withoutBlock(
    (current ?? `#!/bin/sh\n${LFS_BODY}\n`).replaceAll('\r\n', '\n'),
  );
  const lines = rest.split('\n');
  if (!lines.every((line) => LFS_LINE.test(line.trim()))) return null;
  const [shebang, ...body] = lines;
  return shebang.startsWith('#!')
    ? [shebang, BLOCK, ...body].join('\n')
    : null;
}

/**
 * Asks git for a path.
 *
 * @param {string} repoRoot - Absolute path to the repository root.
 * @param {string[]} args - Arguments of `git rev-parse`.
 * @returns {string | null} Absolute path, or null when git gives none.
 */
function gitPath(repoRoot: string, args: string[]): string | null {
  const result = spawnSync('git', ['rev-parse', ...args], {
    cwd: repoRoot,
    encoding: 'utf8',
    windowsHide: true,
  });
  return result.status === 0 ? resolve(repoRoot, result.stdout.trim()) : null;
}

/**
 * Installs or updates the hook.
 *
 * @param {string} repoRoot - Absolute path to the repository root.
 * @returns {string | null} Warning when the hook was left alone or failed, null on success.
 */
export function installPrePush(repoRoot: string): string | null {
  try {
    const gitDir = gitPath(repoRoot, ['--git-common-dir']);
    const hooks = gitPath(repoRoot, ['--git-path', 'hooks']);
    if (!gitDir || !hooks) return 'pre-push hook skipped: not a git repository.';
    if (relative(gitDir, hooks) !== 'hooks') {
      return `pre-push hook skipped: core.hooksPath points at ${hooks}.`;
    }
    const file = join(hooks, 'pre-push');
    const current = existsSync(file) ? readFileSync(file, 'utf8') : null;
    const next = prePushHook(current);
    if (next === null) {
      return `pre-push hook left alone: ${file} has commands of its own. Add \`npm run health:check\` and \`npm test\` to it by hand.`;
    }
    if (next !== current) {
      mkdirSync(hooks, { recursive: true });
      writeFileSync(file, next);
      chmodSync(file, 0o755);
    }
    return null;
  } catch (error) {
    return `pre-push hook not installed: ${error instanceof Error ? error.message : String(error)}`;
  }
}
