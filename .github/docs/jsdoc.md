# JSDoc Standards

JSDoc is a technical manual entry. It states what a thing is and what it does. Nothing else.

---

## Tone: Dry. Nothing Else.

> **HARD RULE**: JSDoc is **dry technical description**. Nothing else. Nothing more.

**FORBIDDEN in all JSDoc**: philosophy, literary prose, poetry, poetic allegory, bible-style writing, storytelling, narrative flourish, metaphors, filler.

**Rule**: shortest description that says what the thing does, in code terms.
If that is unclear, use **strict ASD-STE100** (Simplified Technical English: one meaning per word, short sentences, approved word list).

---

## Length Budget — Hard Limit

| Block           | Budget                                                                              |
| --------------- | ----------------------------------------------------------------------------------- |
| `@fileoverview` | 1 sentence                                                                          |
| Function / hook | 1 sentence, plus `@param` / `@returns`                                              |
| Component       | 1 sentence, plus per-prop `@param` lines                                            |
| Interface       | 1 sentence, plus `@property` lines                                                  |
| Constant        | 1 sentence                                                                          |
| Any tag text    | 1 sentence                                                                          |
| `@remarks`      | 1 sentence each, repeatable. For a constraint or reason the code does not show      |
| `@description`  | Do not author one. See [When @description Is Allowed](#when-description-is-allowed) |

Over budget fails `health:check` and the commit gate. If a function description needs a second sentence, the code needs a better name or a smaller function.

`npm run jsdoc:nuke -- --write` cuts every block and every tag in the corpus to its first sentence (`@example`, `@license`, `@copyright` and `@preserve` stay whole). The check and the script share `scripts/utils/comments/`, so the check rejects what the script would cut. Reword before you run it: it drops the rest of the text. Dry run without `--write`; pass paths to limit it. `--code` and `--styles` limit it to source files or stylesheets.

A sentence ends at the earliest of three things.

| Break                         | Kept | Why                                                              |
| ----------------------------- | ---- | ---------------------------------------------------------------- |
| `.` `!` `?`                   | Yes  | The sentence ended                                               |
| `:`                           | No   | A colon buys a second clause; the clause is the padding          |
| `,` past `--words=N` (def 12) | No   | A chain of commas is a second sentence wearing a disguise        |

The budget counts prose words only — `@param {string} name -` does not spend it. A break needs whitespace after it to count, which spares `::before`, `10:30` and `1,024`; a break inside a code span or a `{type}` never counts.

Stylesheets take the same three rules, plus two of their own. A run of adjacent `//` lines at one indent is cut as a single comment. Commented-out declarations, the ones ending in `;`, `{` or `}`, are left alone.

Every rule runs to a fixed point: a second pass over a nuked file cuts nothing.

The world sim is exempt, source and tests alike — its comments carry the math, and without them the module is unreadable. `EXCLUDED_DIRS` in `scripts/utils/comments/lengthBudget.mjs` holds the directory names, and neither the script nor the check reads a file under one for length. The other rules apply there. The content submodule is exempt for the same mechanical reason it always was.

Never leave a JSDoc block empty. One dry sentence is the floor.

Trimming an existing block rewrites the prose after a tag. It never deletes the tag line.

---

## Sentence Form

Write **"X is Y"** and **"Does Z"**. Declarative, present tense, no subject pronoun.

```typescript
/** Resolves a slug to its content path, or null when the slug is unknown. */
/** Registry of DM tools shown in the sidebar menu. */
/** True when the viewport is below the `lg` breakpoint. */
```

Banned openers: "This function...", "A utility that...", "Helper which...", "Responsible for...".

---

## Forbidden Content

Never appears in JSDoc:

| Forbidden                                        | Goes instead in               |
| ------------------------------------------------ | ----------------------------- |
| Rationale, "why we chose X"                      | `.ignore/tasks/`              |
| Trade-offs, alternatives weighed                 | `.ignore/tasks/`              |
| History, "used to be", "we moved from"           | git log                       |
| Bug war stories                                  | git log                       |
| Architecture essays                              | `.github/docs/`               |
| Philosophy, metaphor, prose, narrative           | nowhere                       |
| "not X, but Y" antithesis                        | nowhere — state it positively |
| "load-bearing", "the real trick is", "note that" | nowhere                       |

## Always Keep

Terse means fewer words, not fewer facts. These are caller-facing and stay in, however short the block gets:

- Units, ranges, and hard limits — "truncates at 1024 chars", "clamped to [0, 1]"
- Defaults for optional params
- Error conditions and what throws
- Side effects — writes to disk, mutates the argument, fires a request
- Null/empty return cases

**Exception**: a constraint that will be broken by the next person editing that code may carry one sentence, stated as an instruction. In TypeScript it is a `@remarks` on the declaration.

```scss
/* Do not add :not(:disabled) here — it beats single-class component hovers. */
```

That is an instruction, not an explanation. It is one line. It is not a paragraph about the cascade.

---

## Enforcement

One spec — this file.

| Surface                                | Enforces                                           |
| -------------------------------------- | -------------------------------------------------- |
| `.github/scripts/checkSourceComments.ts` | Length, comments that are not JSDoc and exports without it, via `npm run health:check` |
| `.github/scripts/checkJsdocQuality.ts` | The other rules below, via `npm run health:check` |
| `.paw/gates/sourceComments.gate.ts`, `jsdocQuality.gate.ts` | Same rules, `severity: critical`, at every edit and commit |
| `scripts/utils/nuke-jsdoc.mjs`         | Nothing. It cuts what the length rule rejects |

Mechanical rules:

| Rule                         | Check                                                       |
| ---------------------------- | ----------------------------------------------------------- |
| File heading tags            | `@fileoverview`, `@module`, `@author`, `@version`, `@since` |
| Length                       | The budget above, in source files and stylesheets           |
| JSDoc on exports             | Every exported declaration has its own block; a file heading does not count |
| No inline comments           | `//`, `/* */` and `{/* */}` in TypeScript and JavaScript    |
| Typed `@param` tags          | `@param {Type} name - desc`, never bare `@param name`       |
| No color literals            | Hex, color functions and color names in `.tsx` strings      |
| No browser dialogs           | `alert()`                                                   |

Length, JSDoc on exports and no inline comments cover TypeScript and JavaScript; length also covers `.scss` and `.css`. The others cover `.ts` and `.tsx`.

Exempt: what `.pawignore` names, `tests/` and `.github/` among them. `npm run jsdoc:nuke` does cover those.

Allowed: comments a tool reads (`eslint-`, `@ts-`, `prettier-ignore`, `webpackIgnore:`, `paw:gate:` and the like, listed in `scripts/utils/comments/toolComments.mjs`), license headers, and `//` before `TODO:`, `FIXME:`, `HACK:`, `region`, `noinspection` or a bare URL.

---

## Templates

### File heading

```typescript
/**
 * @fileoverview Resolves tool registry entries into locale-aware menu items.
 *
 * @module src/modules/tools-menu/application/hooks/useToolRegistry
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-20
 */
```

`@since` is the day git first held the file, as `YYYY-MM-DD`. It is never a version.

`@requires` is optional and takes one clause per dependency. Skip it unless the dependency is non-obvious.

### Function

```typescript
/**
 * Returns the tool menu items for the current locale.
 *
 * @function useToolRegistry
 * @returns {ToolMenuItem[]} Ordered menu items.
 */
```

### Component

Every prop gets a `@param` line. This is the one place exhaustiveness beats brevity — the lines are the contract, and they surface in IDE hover.

```tsx
/**
 * Dropdown menu of DM tools.
 *
 * @component
 * @param {ToolsMenuProps} props - Component props.
 * @param {ToolMenuItem[]} props.items - Items to display.
 * @param {(item: ToolMenuItem) => void} props.onSelect - Fires on selection.
 * @param {ReactNode} props.trigger - Trigger button content.
 * @param {string} [props.label] - Accessible name for the menu.
 * @returns {JSX.Element} Menu with trigger and dropdown.
 */
```

### Interface

`@property` tags only. Never inline `/** */` on members.

```typescript
/**
 * One item in the DM tools menu.
 *
 * @interface ToolMenuItem
 * @property {string} id - Stable identifier, used as React key.
 * @property {string} label - Translated display text.
 * @property {string} href - Locale-prefixed URL.
 */
```

### Constant

```typescript
/**
 * DM tools exposed in the sidebar, in display order.
 *
 * @constant TOOL_REGISTRY
 * @type {readonly ToolRegistryEntry[]}
 */
```

---

## ❌ / ✅

### Too long

```typescript
/**
 * ❌
 * Narrows TOOL_REGISTRY to the entries listable under the given build mode.
 * Entries flagged devOnly survive only when isDevelopment is true; the /labs
 * routes they point at return 404 outside development, so listing them in
 * production would hand the user a dead link. This keeps the menu honest
 * without needing a second registry.
 */

/**
 * ✅
 * Returns the registry entries without `devOnly` ones outside development.
 */
```

### Editorializing

```typescript
/**
 * ❌
 * The `body` prefix is deliberate and load-bearing. _document.scss loads after
 * this file and resets border-color at (0,0,1) — the same specificity as a bare
 * button — so it won the tie on source order and repainted the outline grey.
 */

/**
 * ✅
 * Prefixed with `body` to outrank the `body *` border reset in _document.scss.
 */
```

### Prose

```typescript
/**
 * ❌
 * Aura of Stillness — like the hush before dawn, this aura weaves a tapestry
 * of silence over the battlefield.
 */

/**
 * ✅
 * Silences creatures within 30 ft.
 */
```

---

## When `@description` Is Allowed

Only for a parser, generator, or algorithm where the ordered steps are the contract and cannot be read off the signature. One sentence, as in any tag: a list after a `:` is cut. Never a restatement of the `@param` lines or a walkthrough of the code.

```typescript
/**
 * Parses casting time into action-economy types.
 *
 * @function parseCastingTimeToArray
 * @param {string} raw - Raw casting time text.
 * @returns {string[]} Action types.
 *
 * @description First match wins, from Minor Action over action and reaction to minute, hour and day.
 */
```

`@example` follows the same rule: one input, one output, no commentary.

---

## Inline Comments

Prohibited. Extract a named helper and document that instead. A reason the code does not show goes into the JSDoc of the declaration, as `@remarks`.

```typescript
// ❌
function processData(items: Item[]) {
  // Filter out inactive items
  const active = items.filter((i) => i.active);
}

// ✅
function processData(items: Item[]) {
  return limitResults(sortByPriority(filterActive(items)), 10);
}
```

SCSS stays near-silent. A section banner is fine. A paragraph is not.

---

## Tag Reference

`@fileoverview` `@module` `@version` `@author` `@since` `@requires` `@function` `@async` `@param` `@returns` `@throws` `@constant` `@type` `@default` `@interface` `@property` `@component` `@class` `@constructor` `@method` `@example` `@remarks` `@description`

Types: `{string}` `{string|number}` `{string[]}` `{Record<string, T>}` `{Promise<T>}` `{(v: T) => void}` `{Type} [optional]` `{Type} [optional=default]`

---

**Maintained by**: Typeir
