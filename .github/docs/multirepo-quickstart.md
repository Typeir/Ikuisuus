# Multirepo Sync - Quick Reference

## TL;DR

You now have a **wrapper + validation** system for syncing commits across your main wiki and content submodule.

### One-Time Setup

```bash
npm run setup
```

### Use It

```bash
# Instead of `git add/commit/push`, use `ik`:
ik add .
ik commit -m "Add monsters"
ik push origin main
```

---

## What Was Created

```
scripts/multirepo/
├── ik.ts                  ← Entry point of the `ik` command
├── commands/              ← One file per subcommand
├── pre-commit-warn.ts     ← Reminds you to use ik (before commit)
├── validate-sync.ts       ← Validates after commits
└── setup-hooks.ts         ← Installs hooks in the content repo
```

Plus:

- `.github/docs/multirepo-setup.md` — Setup guide
- `.github/docs/multirepo-sync-analysis.md` — Why this approach
- npm scripts in package.json

---

## How It Works

**You run:**

```bash
ik commit -m "message"
```

**Behind the scenes:**

1. `ik` runs `git commit` in main repo ✓
2. `ik` runs `git commit` in content repo ✓
3. Post-commit hook validates they're in sync ✓

**If you slip up:**

```bash
git commit -m "oops"        # Forgot to use `ik`
# Post-commit hook warns: ⚠️  MULTIREPO OUT OF SYNC

git reset --soft HEAD~1     # Undo (keeps staging)
ik commit -m "message"      # Do it right
```

---

## All Commands

| Command               | What It Does         |
| --------------------- | -------------------- |
| `ik add .`            | Stage in both repos  |
| `ik commit -m "msg"`  | Commit in both repos |
| `ik push origin main` | Push both repos      |
| `ik status`           | Show status of both  |
| `ik diff --cached`    | Show diffs           |
| `ik log`              | Last 10 commits      |
| `ik validate`         | Check sync status    |
| `ik help`             | Show help            |

---

## What's Next?

1. **Test it:**

   ```bash
   npm run setup
   ik status
   ```

2. **Start using `ik` instead of `git` for commits**

That's it!

---

## Why This Approach?

- ✅ Simple to use (just add `ik` prefix)
- ✅ No prompts or friction
- ✅ Validation catches mistakes
- ✅ ~140 lines of code, easy to debug
- ✅ You can still use `git` directly if needed (hook warns)

## See Also

- Why this over other options: `.github/docs/multirepo-sync-analysis.md`
- Setup details: `.github/docs/multirepo-setup.md`
