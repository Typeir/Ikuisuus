# Content Lint

Linter for the house markdown style of `src/content`: keyword, dice and unit blocks, and library links. One rule engine, three front ends.

| Front end        | Where                                   | Use                                              |
| ---------------- | --------------------------------------- | ------------------------------------------------ |
| Command line     | `npm run lint:content`                  | CI and local gate. Exit 1 on any error           |
| Language server  | `packages/content-lint/src/main/server.ts` | Any LSP editor                                |
| VS Code client   | `packages/content-lint-vscode/`         | Squiggles, quick fixes, completion, hover, jump  |

The command line is the authority. The editor shows the same rules sooner; no rule exists only there.

---

## Layout

```
content-lint.config.json          project choices, at the repo root
packages/content-lint/
  src/grammar/       keyword, dice, unit, slug, produced keys, library URL, spell elements
  src/domain/        Diagnostic, ScannedDocument, Registry, Rule, LintSettings
  src/application/   scanDocument, buildRegistry, lintDocument, applyFixes,
                     completions, navigation, rules/<one file per rule>
  src/adapters/      config, workspace (disk), cliReport, lsp/
  src/main/          cli.ts, server.ts
  tests/             one mirrored test per module
packages/content-lint-vscode/     client, bundles server.ts into dist/
```

Dependencies point inward: `adapters` → `application` → `domain` → `grammar`. Rules read a `ScannedDocument` and a `Registry` and return `Diagnostic[]`; they touch no file system and no editor API.

The package has its own `package.json`, lockfile and `node_modules`. The root is not an npm workspace. `packages/content-lint/src/grammar/` is a copy of the application's parsers; `tests/grammar/parity.test.ts` fails when the two drift.

---

## Tokens

| Block            | Grammar                                             | Source of truth             |
| ---------------- | --------------------------------------------------- | --------------------------- |
| `[# kw:… #]`     | `kw:[namespace:]value[;display]`                    | `keywordExpression.ts`      |
| `[% … %]`        | `<N>d<M>[;KH1…] [±modifier] [damage type]`           | `diceExpression.ts`         |
| `[= … =]`        | `<quantity> <stride\|league\|burden\|volume>[;ADJ]`  | `unitExpression.ts`         |
| `[text](/route)` | Shorthand route; the renderer adds `/<locale>/library` | `libraryUrl.ts`          |

Blocks are read in body prose and inside quoted JSX attributes. Frontmatter and code are skipped.

---

## Rules

| Rule                                  | Default     | Fix | Rejects                                                              |
| ------------------------------------- | ----------- | --- | -------------------------------------------------------------------- |
| `token/unterminated`                  | error       | No  | Opener with no closer on its line                                    |
| `keyword/malformed`                   | error       | No  | Block the keyword grammar cannot split                               |
| `keyword/unresolved`                  | error       | Some | Reference no heading defines. Fix when one namespace holds the value, or when the display text is the keyword |
| `keyword/uppercase`                   | error       | Yes | Capital in a value of a lowercase namespace                          |
| `keyword/targets-title`               | error       | Yes | Keyword on the H1 of a `keywordIndex` page; fix writes a link        |
| `dice/malformed`                      | error       | No  | Dice block not starting with dice                                    |
| `dice/damage-type`                    | error       | Case only | Damage type outside the vocabulary; a casing mismatch is a warning |
| `unit/malformed`                      | error       | No  | Unknown unit or shape                                                |
| `spell/overcast-shape`                | error       | No  | `<Overcast>` unclosed, nested, empty, inside another element of `<Spell>`, opening inside a line, a one-line clause on the block form, or several `<Feature>` modes in one element |
| `spell/overcast-attributes`           | error       | No  | `<Overcast>` with no `at` and no `per`, an unknown attribute, `at` not `Nth` or `Nth+` above the spell level and at most 12th, `per` not `+1` to `+9`, or `overcast` on `<Spell>` |
| `spell/overcast-gate-in-prose`        | error       | No  | Gate written as bold text (`**(per +1):**`, `**(5th+):**`) or as a heading `<span>`, and any `**Overcast…**` clause outside an element |
| `spell/overcast-clause`               | error       | Yes | `<Overcast>` clause opening with a sentence capital (`The`, `You`, `Whenever`); a name keeps its capital |
| `spell/feature-shape`                 | error       | No  | Inside `<Spell>`: a heading outside a `<Feature>`, a `<Feature>` whose first line is not its name, a name not at level 4 plus its nesting, a second heading in one `<Feature>`, a name written as a `**Name.**` lead, a `**Targets**:` line, or a quoted block |
| `spell/divider`                       | error       | Yes | `<Spell>` element with no `---` line above it to close the flavor text |
| `link/dead`                           | error       | Some | Library link reaching no file; `/en/rules/…` without `library`      |
| `link/dead-anchor`                    | warning     | No  | Fragment matching no heading or `title`/`name`/`id` attribute        |
| `link/long-form`                      | information | Yes | `/en/library/…` where `/…` is enough                                 |
| `link/to-keyword`                     | information | Yes | Link to a section a keyword names                                    |
| `keyword/bare-term`                   | hint        | Yes | Plain-word keyword term. Information after a rule verb or inside an attribute, for suggested namespaces |
| `frontmatter/keyword-without-heading` | warning     | No  | Term in `keywords:` with no bearing heading                          |

The `spell/*` rules read `…/spells/*.spell.mdx` only and skip `<Scaling>`. They read the element tree of `grammar/spellDocument.ts`, the copy of `src/lib/md/spellDocument.ts` that the spell metadata generator reads too.

`keyword/bare-term` never fires in headings, link text, code, frontmatter, the defining page, hyphenated words, or capitalised names such as `Burning Hands`.

---

## Configuration

`content-lint.config.json`, found by walking up from the linted file.

| Key                    | Meaning                                                              |
| ---------------------- | -------------------------------------------------------------------- |
| `contentRoot`          | Content tree, relative to the config file                            |
| `vocabulary.damageTypes` | Inline list, or `{ file, pointer }` into a JSON file               |
| `lowercaseNamespaces`  | Namespaces whose values must be lowercase                            |
| `suggestNamespaces`    | Namespaces suggested when written bare                               |
| `suggestTerms`         | Single-word bare-namespace terms to suggest (multi-word are always suggested) |
| `ignoreTerms`          | Terms never suggested                                                |
| `aliases`              | Inflection → reference, e.g. `"banished": "condition:banishment"`    |
| `severities`           | Rule id → `error` / `warning` / `information` / `hint` / `off`       |

Keyword and route vocabularies are not configured. They come from the content tree: `keywordIndex` and `keywords:` frontmatter, and file paths.

---

## Command line

```bash
npm run lint:content                                  # warnings and errors
npm run lint:content -- --level hint --quiet          # summary of everything
npm run lint:content -- --rule link/dead src/content/en/spells
npm run lint:content -- --fix --level information     # write every fix at that level and above
```

`--fix` only writes fixes of findings the `--level` and `--rule` filters keep.

---

## VS Code

```bash
cd packages/content-lint-vscode
npm install
npm run install:local     # bundle, package dist/ikuisuus-content-lint.vsix, install it
```

Activates in any workspace holding a `content-lint.config.json`. Command: `Ikuisuus Content Lint: Restart Server`.

| Feature        | Trigger                                                         |
| -------------- | --------------------------------------------------------------- |
| Diagnostics    | On open and on every change; all open files refresh when a defining file changes |
| Quick fix      | Any finding with a fix                                          |
| Completion     | After `[# kw:`, `kw:<namespace>:`, a dice expression, a unit quantity, `](/`, `](/route#` |
| Hover          | Keyword: its rule section. Dice: average and range              |
| Go to definition | Keyword → defining heading. Link → page or section            |

---

## Adding a rule

1. `src/application/rules/<name>.ts` exporting a `Rule`.
2. Add it to `RULES` in `src/application/rules/index.ts`.
3. `tests/application/rules/<name>.test.ts`, using `lintBody` from `tests/helpers/fixture.ts`.
4. Add a row to the table above.

Gate: `cd packages/content-lint && npm run gate`.

---

## State

| Piece                                   | State                                              |
| --------------------------------------- | -------------------------------------------------- |
| Rule engine, command line, 20 rules     | Built                                              |
| Language server, VS Code client         | Built                                              |
| Rename of a keyword across references   | Not built                                          |
| Application importing grammar from the package | Not done; grammar is a pinned copy          |
| `lint:content` in `health:check` / CI   | Not wired; the tree has errors today               |
