# Multirepo Sync Implementation Summary

## What You Now Have

A **hybrid wrapper + validation** system for syncing commits across your main wiki repo and content submodule. This is the **Option 2 (Wrappers) + validation hooks** from the analysis.

### Files Created

```
scripts/multirepo/
├── ik.ts                  ← Entry point of the `ik` command
├── commands/              ← One file per subcommand
├── pre-commit-warn.ts     ← Reminds you to use ik (before commit)
├── validate-sync.ts       ← Validates after commits
└── setup-hooks.ts         ← Installs hooks in the content repo

.github/docs/
└── multirepo-sync-analysis.md (Detailed analysis of all 3 approaches)
```

---

## Getting Started (3 Steps)

### Step 1: Install Hooks

```bash
npm run setup
```

This installs the hooks in the content repo, adds an `ik` function to your shell startup file, syncs PAW, copies the skills to `.claude/skills` and adds the health check and the test suite to the `pre-push` hook. Run it once, then open a new shell.

### Step 2: Test the Wrapper

```bash
ik help
ik status
```

You should see the status of both repos side-by-side.

### Step 3: Start Using `ik` Commands

```bash
# Instead of: git add .
ik add .

# Instead of: git commit -m "message"
ik commit -m "Add new monsters"

# Instead of: git push
ik push origin main

# Check status
ik status
```

---

## How It Works

### Normal Workflow ✅

```bash
# Stage changes
ik add .

# See what you're committing
ik diff --cached

# Commit (runs in both repos automatically)
ik commit -m "Add encounters"

# Pre-commit hook shows tip (if you used git commit)
# Post-commit hook validates sync automatically

# Push (to both repos)
ik push origin main
```

### If You Slip Up ⚠️

```bash
# You accidentally do:
git commit -m "oops"

# Post-commit hook warns only if BOTH repos have changes:
# ⚠️  BOTH REPOS HAVE CHANGES AND ARE OUT OF SYNC
# Both main repo and content submodule have changes but are at different commits.
# SOLUTION: ik commit -m "your message"

# Fix it:
git reset --soft HEAD~1    # Undo main commit (keeps staging)
ik commit -m "Add encounters"  # Now sync properly
```

**Note**: If only one repo has changes, there's no warning — repos can be at different commits without issue. No need for empty sync commits.

---

## Available Commands

| Command               | Purpose               | Example               |
| --------------------- | --------------------- | --------------------- |
| `ik add [files...]`   | Stage in both repos   | `ik add .`            |
| `ik commit [opts]`    | Commit in both repos  | `ik commit -m "msg"`  |
| `ik push [opts]`      | Push both repos       | `ik push origin main` |
| `ik status` / `ik st` | Show both repo status | `ik status`           |
| `ik diff [opts]`      | Show diffs            | `ik diff --cached`    |
| `ik log`              | Last 10 commits       | `ik log`              |
| `ik validate`         | Manual sync check     | `ik validate`         |
| `ik help`             | Show help             | `ik help`             |

---

## Why This Approach?

### Pros

- ✅ **Familiar**: Just like `git` but with `ik` prefix
- ✅ **Fast**: No prompts, no friction
- ✅ **Safe**: Validation hook catches mistakes
- ✅ **Simple**: ~140 lines total, easy to debug
- ✅ **Fallback**: You can still use `git` directly if needed

### Cons (Minimal)

- ⚠️ **Easy to forget**: Must remember to use `ik` instead of `git`
  - **Mitigated by**: Post-commit hook warns you
- ⚠️ **Repo-specific**: Only works for this project (unless you make shell alias)
  - **Mitigated by**: Optional shell alias makes it global

---

## Comparison to Other Approaches

See [.github/docs/multirepo-sync-analysis.md](./multirepo-sync-analysis.md) for:

- **Option 1: Interactive CLI** — More control, but slow + you don't like CLIs
- **Option 3: Pure Git Hooks** — Transparent but fragile and hard to debug

---

## Troubleshooting

### "bash: ik: command not found"

Run `npm run setup` and open a new shell.

### "Content submodule not found"

The submodule isn't initialized. Restore it:

```bash
git submodule update --init src/content
```

### "run_command returned non-zero status"

The content submodule might be in a weird state. Check:

```bash
cd src/content
git status
git log -1
cd ../..
```

### Both repos have changes but one didn't commit

You can check what happened:

```bash
ik validate
ik status
```

Both commands show what's out of sync so you can fix manually.

---

## For Your Team

If others work with this repo, make sure they:

1. **First clone** includes the submodule:

   ```bash
   git clone --recurse-submodules https://github.com/Typeir/ikuisuus.git
   ```

2. **Install hooks** (one-time):

   ```bash
   npm run setup
   ```

3. **Use `ik` wrapper** for commits:
   ```bash
   ik add .
   ik commit -m "..."
   ik push
   ```

---

## What's Next?

1. **Test it now:**

   ```bash
   npm run setup
   ik status
   ```

2. **Use `ik` instead of `git commit/push`** — that's it!

The validation hook will remind you if you ever slip up.

---

## Questions?

- **How does it work?** See `scripts/multirepo/ik.ts`
- **Why this approach?** See `.github/docs/multirepo-sync-analysis.md`
