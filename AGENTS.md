# Library of Ikuisuus

Next.js site for the Damocles tabletop rules and world. The MDX content is the `src/content` git submodule.

## Rules

| Rule | Documentation | Check |
| ---- | ------------- | ----- |
| Be brief and dry everywhere: chat, docs, JSDoc, commits. Technical terms exact, no filler. If unclear, use ASD-STE100 | [JSDoc](.github/docs/jsdoc.md) | None |
| Gate work, or PAW blocks a tool: read the PAW skill | [PAW](.github/skills/paw/SKILL.md) | None |
| JSDoc on every export, no other comments, one sentence per description and tag | [JSDoc](.github/docs/jsdoc.md) | `health:check` and the commit gate cover it, with file headings and typed `@param`. Nothing checks tone |
| No color literals outside `_palette-*.scss`, and only custom properties in those files | [SCSS](.github/docs/scss-theme-rules.md) | `health:check` and the commit gate cover stylesheets and `.tsx`. Nothing checks `.ts` |
| Zero act() warnings in tests | [Testing](.github/docs/testing-rules.md) | The test that causes one fails. A test that replaces `console.error` hides them |
| No `: any` and no `as any`. Where a type or `unknown` cannot work, put `/* paw:gate:antipatterns:any-type ignore-nextline */` (or `:force-cast`) above the line and the reason in the JSDoc | — | `health:check` and the commit gate. They do not see `any` as a type argument |
| Entities use the `Orm*` decorators from `src/lib/db/orm/schema`, never MikroORM's own: class names are minified | — | The compiler requires `type` and `entity`. `health:check` and the commit gate reject the import |
| A database failure returns an error status, never an empty `200` | — | None |
| Text you write into `src/content` goes inside `<Draft source="...">`, in Simplified Technical English, from a ruling. A rename, deletion, move or listed replacement needs none | [Draft Text](.github/docs/draft-text.md) | None |
| Pre-existing errors? Fix anyway. | — | `health:check` 0 critical |

## Commands

| Command | Note |
| ------- | ---- |
| `npm run dev` | Runs `pre-init` first; `-- --no-preinit` skips it |
| `npm run pre-init` | Generates metadata, locale bundles and images. Tests and lint on a fresh clone need it |
| `npm run test:file -- <path>` | One test file |
| `npm run test:mirror` | The mirrored tests of files changed against HEAD. Runs when an agent stops, and blocks it on a failure |
| `npm test` | Fails first when a source file has no mirrored test, then runs the suite |
| `npm run health:check` | Every repo check, whole codebase |
| `npm run lint:content` | Keyword, dice, unit and link rules for MDX. The tree has known errors |
| `paw gates` | The gates on changed files. Also runs at commit |

Run `npm run health:check` and `npm test` before calling work done; a failure means it is not. The `pre-push` hook runs both, `health:check` first; CI runs both on `v*` tags only.

## Docs

Read the row before changing that area. Full list: [.github/docs](.github/docs/README.md).

| Area | Doc |
| ---- | --- |
| `scripts/build`, `scripts/assets`, `pre-init` | [Build Pipeline](.github/docs/build-pipeline.md) |
| `scripts/metadata`, `src/app/api` | [Metadata Generation](.github/docs/metadata-generation.md), [Metadata Table](.github/docs/metadata-table.md) |
| `src/content`, `messages`, routing | [Content System](.github/docs/content-system.md), [MDX Format](.github/instructions/mdx-content.instructions.md), [Damocles Authoring](.github/instructions/damocles-authoring.instructions.md), [Draft Text](.github/docs/draft-text.md) |
| Keywords, content linter | [Keywords](.github/docs/keyword-system.md), [Content Lint](.github/docs/content-lint.md) |
| `globals.scss`, themes | [Theme System](.github/docs/theme-system.md) |
| `src/modules/world-sim` | [World Sim](.github/docs/world-sim-module.md) |
| `src/modules/encounter-planner` | [Encounter](.github/docs/encounter-module.md), [Phase Deeds](.github/docs/phase-deeds.md) |
| `src/modules/navigation-sidebar` | [Sidebar Scaling](.github/docs/navigation-sidebar-scaling.md) |
| Character builder tests, `window.ik.builder` | [Builder Dev API](.github/docs/builder-dev-api.md) |
| Other debug handles on `window.ik` | [src/lib/debug/ik.ts](src/lib/debug/ik.ts) |
| `src/lib/raster`, image output | [Raster](.github/docs/raster-module.md) |
| `foundry` | [Foundry](.github/docs/foundry-module.md) |
| `src/lib/auth`, `src/lib/db/auth`, `labs` routes | [Auth](.github/docs/auth.md) |
| `labs`, `src/modules/labs*` | [Labs](.github/docs/labs.md) |
| CI, deploy | [GitHub Actions](.github/docs/github-actions.md), [Hetzner](.github/docs/deploy-hetzner.md) |

Skills are in `.github/skills/`. Claude Code reads copies in `.claude/skills/`, which is git-ignored: edit the original, then run `npm run skills:sync`. `npm install` runs it too.

## Components

Reuse before you build. `src/lib/components/ui` has `Tooltip`, `DetachableTooltip`, `Draggable`, `FilterSelect` for dropdowns and `DataTable`; content tables are in `src/modules/metadata-tables`. Icons come from `lucide-react`.

## Motion and Floating Elements

- CSS-only motion for HTML. Enter and exit use transitions plus `@starting-style`. `@keyframes` restart from their own `from` value and snap the element, so keep them for looping motion.
- Per-frame visual state stays out of React state: a `setState` from a native scroll listener commits one frame late. Use `useRef` plus rAF and write `transform`, never `left`/`top`.
- Tooltips, dropdowns and comboboxes use CSS anchor positioning, with `useAnchoredPosition` as the fallback. Hold `visibility: hidden` until the first position write, else the element paints at the viewport origin.

## Markdown

No new markdown in the root or `src/`. Docs go in `.github/docs/`, task notes in `.ignore/tasks/`, test docs in `.ignore/tests/`, examples in JSDoc.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
