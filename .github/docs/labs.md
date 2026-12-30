# Labs

Admin-only MDX pages outside the content tree. Each page is one file in the `src/labs/` folder. The folder is the private submodule `Typeir/ikuisuus-labs`: the pages never enter this repository. CI checks it out with `scripts/deploy/labs.sh` when `LABS_DEPLOY_KEY` is set. Without the submodule the labs index is empty, every page is not found, and the tests that read the pages are excluded in `vitest.config.ts`.

## Layout

| Path | Holds |
| ---- | ----- |
| `src/labs/` | Page sources. `src/labs/economy` is the economy atlas, `src/labs/trees` the vocation trees and spell tiers, `src/labs/gear` the crafting bench, which uses the economy elements and has no parity test |
| `src/app/[locale]/labs` | Index, catch-all route, guard |
| `src/modules/labs` | Page lookup, compiler, component map, Arkhé stopgaps |
| `src/modules/labs-economy` | Elements and chart maths of the economy pages |
| `src/modules/labs-trees` | Elements of the trees pages and the reader that builds their data from the MDX |
| `src/labs/.fixtures` | Golden records of the source artifacts and the screenshot baselines |
| `tests/fixtures/labs-trees` | Corpus loader and render harness of the trees tests, no content |

## Routing

| Route | File |
| ----- | ---- |
| `/[locale]/labs` | Index; lists every file |
| `/[locale]/labs/a/b` | `src/labs/a/b.mdx`, else `src/labs/a/b/index.mdx` |

A segment must match `[a-z0-9][a-z0-9-]*`. A route with no file is not found. A file or folder whose name does not match is data, not a route: `trees/spells/_data` holds the spell files the corpus reads.

The labs layout builds the navigation tree from the routes with `labsTree` and renders `LabsTree`, which portals the site `SidebarShell` with `section='labs'` into the right aside of the layout shell. The page list travels only in the admin-gated payload. Every route calls `requireLabsAdmin`; see [Auth](./auth.md).

## Authoring

- Frontmatter: `title`.
- A page compiles through the library's `compileStatic`, so keywords, dice, units and library links work as they do in content.
- Write a link to another labs page as `/labs/...` with no locale. The compiler adds the locale of the request.
- Elements come from `labsComponents`: the library set, then `proseComponents`, then `economyComponents`, then `treesComponents`. A name has one owner; a test fails on a second.
- Prose elements are shared by every lab: `Lede`, `Small`, `Faint`, `Quote`, `Ruled`, `Proposed`, `Flag`, `Note`, in `src/modules/labs/presentation/prose`. Do not add a lab-local copy. A component that needs the class and not the element imports `prose.module.scss`.
- Numbers, tables and labels live in the MDX. A component holds no content.
- A client component ships in a public chunk. Pass admin-only text to it as props or children from the MDX.

## Trees Data

`loadTreesCorpus()` parses the syntax tree of `src/labs/trees/**` and is the only data source of the trees tables and pickers. Change a number in the MDX, not in code.

`loadTreesCopy()` reads `src/labs/trees/copy.json`, the interface text of the trees widgets. Server components pass it to client components as the `copy` prop. `presentation/copy/treesCopy.ts` holds its shape and no text; a new string goes in the JSON and the interface.

## Stopgaps

`src/modules/labs/presentation/stopgaps` holds components that Arkhé lacks: `BarList`, `Breadcrumb`, `Callout`, `Card`, `DefinitionList`, `Legend`, `Pager`, `Table`. Every labs table renders through `Table`, and a numeric cell takes `NUM_CELL`. Replace each with the Arkhé component when it exists.

`RichTip` has no width option and caps at 24rem. The price-band tip overrides the cap in `charts.module.scss` (`.fuzz`) and scales its chart to the tip; drop the override when Arkhé takes a width.

## Tests

| Proof | Where |
| ----- | ----- |
| Every page matches its artifact | `tests/integration/src/modules/labs-economy/parity.test.tsx`, `tests/integration/src/modules/labs-trees/parity.test.tsx` |
| Every route calls the guard | `tests/unit/src/app/[locale]/labs/labsGuard.test.ts` |
| Labs and login sources stay at 100% coverage | `FULLY_COVERED` in `vitest.config.ts`; `npm run test:coverage` fails below it |
| Gate, login, interactivity, axe, bundle scan, benchmarks | `npm run test:e2e:labs`, against `next start` after a build |

A parity test fails on any difference from the golden record. Regenerate a golden record only from the artifact, never from the page. Three trees screens are no longer pinned to their artifact: the overview, findings and spell tiers pages were restyled on 12 Dec 2026, and the `text` of their records was regenerated from the pages.
