---
name: paw
description: >
  PAW (Portable Agentic Workflow) quality-enforcement framework. Enforcement
  loop, violation lifecycle, gates, hooks, paw CLI, deadlock avoidance.
  Load before PAW config, violation debugging, or gate work.
---

# PAW Framework

## What

Quality-enforcement layer between agent + codebase. Runs gates (checks) on
every edit. Blocks until violations fixed. Real-time linter at agent level.

## Layout

PAW is a global CLI. Source: [github.com/Typeir/paw](https://github.com/Typeir/paw).
This repo is a consumer: it holds its own gates and config, and calls `paw` from
PATH. No PAW source or compiled hook lives here.

Install: clone the PAW repo, install its packages, run `node bin/paw-setup.mjs path`
there, open a new shell, check with `paw help`.

```
.paw/
  config.json          ← Tracked. Gates dir, host connector, models, roles
  gates/*.gate.ts      ← Tracked. Quality gates
  healthCheckTypes.ts  ← Tracked. Types the gates import
  tsconfig.json        ← Tracked. Typecheck for gates and git-hooks
  git-hooks/           ← Tracked. Scripts for this repo's git hooks
  .gitignore           ← Tracked. Runtime state and credential files
  paw.sqlite           ← Ignored. Violations DB
  approvals.json       ← Ignored. Refused commits and the user's approvals
  daemon.*             ← Ignored. pawd token and log

.pawignore               ← Tracked. Files only the secrets gate checks
.github/hooks/hooks.json ← Hook commands VS Code reads: `paw hook --copilot <event>`
.claude/settings.json    ← Tracked. Hook commands Claude Code reads: `paw hook --claude <event>`
.git/hooks/pre-commit    ← Written by `paw sync`: `paw gates --staged`
```

## Enforcement Loop

1. Agent edits file
2. PostToolUse fires → `pawd` runs gates on that file
3. Critical violations found? → write to DB, tell agent
4. Next tool call → PreToolUse fires → checks DB
5. Violations on THIS file? → ALLOWED (fix it). Other file? → gates re-run on the violated files; still failing → DENIED.
6. File fixed → PostToolUse re-runs → resolved. All unblocked.

`paw hook` starts `pawd` when none serves this repo, and replaces one that runs older PAW code. Changed
a file a gate imports, such as `.github/scripts/*`? `paw daemon restart`. `pawd` unreachable → the hook
allows the tool. `paw` missing from PATH → no enforcement.

## Deadlock Rules

**1. Fix immediately.** Violations block all writing tools until file clean.

**2. Session-scoped until the session ends.** See [Sessions](#sessions). Project-scope violations block everyone.

**3. Read-only tools never blocked** by violations (read, search, list, get_errors, memory, todo list).

**4. `.env` files always denied**, read-only tools included.

**5. Built-in skips:** `.paw/`, `.git/`, `node_modules/`, `dist/`, `coverage/`, `.next/`, `.claude/worktrees/`. Editable unless [protected](#protected-paths), no gates except secrets. Same for files `.pawignore` covers.

**6. Indirect-fix unblocks all.** If every violation is marked `indirectFix: true` (fix needs new file, not current), tools pass with a nudge.

**7. Last resort: prune.** `paw violations prune [file]` clears recorded violations. Ask the user first.

**Blocked?** `paw daemon status`, then `paw violations` for file and rule. Fix the file; never disable PAW.

## Protected Paths

`protectedPaths` in `.paw/config.json`: globs, same rules as [.pawignore](#pawignore). Agents may not edit
the checks that judge them: gates, check scripts, `.paw/git-hooks/`, the hook files of Copilot and Claude Code
(`.claude/settings.local.json` included), `.pawignore`, the config itself. `.paw/approvals.json` is always protected.

- Edit, rename or delete → denied, in Copilot and Claude Code, violations or not. Reading is allowed
- Denied → tell the user what you wanted to change and why. No shell workaround: PAW does not see what a command writes, the rule still holds
- Violation in a protected file → you cannot fix it. Tell the user
- Only the user changes the list

## Sessions

`escalateViolations` in `.paw/config.json`, boolean, PAW default `false`, **`true` in this repo**. A
change applies at once, no `pawd` restart. Ask the user before changing it.

- Session ends → its unresolved blocking violations escalate: they block every other session too
- No session id → nothing escalates. Indirect-fix and linter findings never do
- Clears when any session fixes the file. Fixed, deleted or ignored outside a session → clears at the next tool call it would block
- Switch off → escalated violations stop blocking other sessions. They stay recorded and still block the session that made them
- Switch on again → the ones still unfixed block every session again
- Violations resolved over 30 days ago are deleted at session end, switch on or off

A finished turn (`Stop`, `agentStop`) is never a session end. What is:

| Where | Session end |
| --- | --- |
| VS Code "Copilot" session, Copilot CLI, Copilot app | `SessionEnd` with reason `user_exit`. Other reasons are ignored: VS Code's Copilot Chat extension sends `complete` after every turn |
| VS Code "Local" session (deprecated) | Never. The host has no such event, so nothing escalates |
| Claude Code | `SessionEnd`, any reason |

## .pawignore

`pawd` and `paw gates` (`--staged` included) read the root `.pawignore`. An edit applies at
once, no `pawd` restart. `npm run health:check` does not use PAW.

- One glob per line. `#` starts a comment. No `!` negation
- Matching a directory covers everything below it: `dir`, `dir/`, `dir/*` all cover nested files
- No inner `/` → matches at any depth. Inner `/` → anchored at the repo root
- `*` and `?` stop at `/`. `**` does not
- Every gate skips the file **except `secrets`**. `.env` denial still applies
- `secrets` checks every file git does not ignore, tracked files in `.paw/` included. Way out for a false positive: an inline directive, see [Ignore Directives](#ignore-directives)
- Recorded violations on the file stop blocking, unless `secrets` still reports them

Do not add a pattern to unblock a file. Ask the user first.

## Gates

`.paw/gates/*.gate.ts` auto-discovered, imported by `pawd`. Each exports
`const gate: QualityGate`; types come from `../healthCheckTypes`.

- `id`, `name`, `port`, `severity` (critical|warning), `appliesTo` (extensions), `check(context)`
- Every finding sets its own `severity`; the type requires it. `critical`: must block an agent and a commit, for rules AGENTS.md or a linked doc states as hard. `warning`: worth telling, work goes on. The gate's own `severity` is the highest its findings use.
- A warning beside a critical finding of the same gate blocks too.
- Findings with `indirectFix: true` don't block when sole violations remain.
- `secrets.gate.ts`: see [Secrets Gate](#secrets-gate)
- `adaptResult.ts` turns a `.github/scripts/` check result into a gate result. It drops `info` failures.

Typecheck: `npx tsc --noEmit -p .paw/tsconfig.json`.

### Commit Approval

A gate with `noDirectives: true` ignores directives. With `approvable: true` too, the user can let one refused
commit through. `secrets` never qualifies.

- Commit refused and PAW says the user can approve it → keep the change staged, tell the user what it removes and why, wait
- User: `paw tui` → approvals, or `paw ui` → Gates and answer in its terminal. Then commit again
- Covers that gate and exactly the staged content, once, for 15 minutes. Anything else staged → new approval
- Only the user approves. Never answer the prompt, write `.paw/approvals.json`, or use `--no-verify`

## Secrets Gate

Scans every text file it gets, any extension. Findings name file, line and rule, never the value.

- `.paw/gates/secretPatterns.json`, tracked: `patterns` (provider keys and tokens, private key blocks, URLs with a password, password hashes, password and secret literals) and `accepted` (plainly fake values)
- Accepted: prefix `test-`, `fake-` or `example-`; one character repeated; `<placeholder>` or `${...}`. URLs to `localhost`, `127.0.0.1` and `[::1]` may hold a password
- Password literals under 6 characters and secret literals under 8 are not reported. Keys that name UI text (`passwordPlaceholder`, `passwordLabel`) are not either
- `.paw/git-hooks/.patterns`, git-ignored, optional: extra literal texts, one base64 line each
- Tracked list missing, empty or broken → gate fails. `.patterns` there but unreadable or not base64 → gate fails
- Never loosen a pattern without user approval
- Test value reported → mark it fake. Inline directive only when the value cannot be marked, such as a digest a test checks
- Real value reported → remove it, rotate it, tell the user. It is in git history if it was ever committed

## Hooks

`.github/hooks/hooks.json` maps host events to `paw hook --copilot <event>`:

| Host event | PAW event | Does |
| --- | --- | --- |
| PreToolUse | `tool.pre` | Allow or deny the tool |
| PostToolUse | `tool.post` | Run gates, record violations |
| UserPromptSubmit | `prompt.submitted` | Nothing yet |
| SessionEnd | `session.end` | Escalate violations, delete old resolved ones |

PascalCase event names only: they decide the payload format.

`.claude/settings.json` maps the same events, without UserPromptSubmit, to `paw hook --claude <event>`:

- SessionStart: starts `pawd` in the background, so the first edit does not wait
- PreToolUse: Edit, Write, NotebookEdit, Bash, PowerShell, Grep, and Read of `.env` files. PostToolUse: Edit, Write, NotebookEdit
- `paw` not on PATH → the hook does nothing
- Subagents share the parent's session: one open violation blocks parent and siblings. Any of them may fix the file
- Open violation → every Bash and PowerShell call is denied too, `ls` included. Fix the file with Edit
- Files a shell command writes are not gated until the next Edit of that file or the commit. Use Edit and Write

`paw sync` writes neither file.

PAW has no plugin loader and no per-repo hook scripts.

## paw sync

`npm install` (outside CI) and `npm run setup` run it. Safe to repeat. `paw sync --dry-run` prints and writes nothing.

- Adds missing keys to `.paw/config.json`, keeps the rest, `escalateViolations` and `protectedPaths` included
- Adds missing lines to `.paw/.gitignore`
- Writes `.git/hooks/pre-commit`, replacing an existing one
- Removes files an older PAW copied into `.paw/`: `hooks/`, `gateWrapper.ts`, `gateContext.ts`, `sdk-session.ts`, `node_modules/sql.js`, and the `runners` config key
- Keeps and reports files it did not write

## Commands

| Cmd | Purpose |
| --- | --- |
| `paw help` | Full command list |
| `paw daemon status` | Is `pawd` serving this repo |
| `paw daemon stop` | Stop `pawd` |
| `paw violations` | List recorded violations (needs `pawd`) |
| `paw violations prune [file]` | Clear violations, one file or all |
| `paw gates` | Run every gate on changed files |
| `paw gates --staged` | Run every gate on staged files |
| `paw sync` | Re-apply PAW to this repo |
| `paw tui` | Menu for the user, [commit approvals](#commit-approval) included |
| `paw doctor .paw/config.json` | Check role and model bindings |

Whole-repo check: `npm run health:check`.

## Extend

**New gate:** .paw/gates/{name}.gate.ts → export `gate: QualityGate`
**Skip files:** `.pawignore`, user approval first
**New hook behaviour or plugin:** change the PAW repo

## Ignore Directives

`pawd` and `paw gates` drop the findings a directive covers. The directive goes in the file
itself, on one line, in a `/* */`, `{/* */}` or `<!-- -->` comment:

| Directive | Covers |
| --- | --- |
| `paw:gate:{id} ignore` | Whole file, every rule of the gate |
| `paw:gate:{id}:{rule} ignore` | Whole file, one rule |
| `paw:gate:{id} ignore-nextline` | Next line, every rule of the gate |
| `paw:gate:{id}:{rule} ignore-nextline` | Next line, one rule |
| `paw:gate:* ignore` | Whole file, every gate, secrets included |

```ts
/* paw:gate:file-length:max-file-length ignore */
```

`ignore-nextline` needs a finding with a line number. A gate that throws (`gate-error`) cannot
be ignored.

### Rules

- Fix the violation first. A directive is for content that is right as written.
- **Never suppress `missing-test`** — create the test file instead.
- `health:check-ignore` is **deprecated**. Do not use it in new files.
