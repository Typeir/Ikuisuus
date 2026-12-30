# Draft Text

Text an agent writes into `src/content` stays inside a `<Draft>` element until Typeir removes the element.

## Rule

| Rule | Detail |
| ---- | ------ |
| Wrap authored text | Every sentence an agent writes into a content page goes inside `<Draft source="...">` |
| Name the source | `source` is required and names the ruling the text comes from, such as `R251` or `states-rework-brief §3` |
| No source, no text | If no ruling covers the sentence, do not write it. Ask |
| Say only what the source says | Add no number, exception, example or reason |
| Write Simplified Technical English | See [Language](#language) |
| Leave the wrapper | Only Typeir removes a `<Draft>`. He rewrites the text in his own prose first |

## What Is Not Authored Text

A mechanical conversion needs no wrapper.

| Conversion | Example |
| ---------- | ------- |
| Rename | `Slow` to `Hamper` |
| Deletion | Removing the Restrained entry |
| Move | Steady from the states page to actions in combat |
| Fixed replacement from a list | "the poisoned condition" to "poisons" |

All other new text is authored.

## How To Write It

Block form, with a blank line on each side of the text:

```mdx
<Draft source="states-rework-brief §3">

Slowed (N) takes N action points from your turn.

</Draft>
```

Inline form, in a list item or a table cell:

```mdx
- <Draft source="R251">Burning ends when the sufferer uses a Major Action.</Draft>
```

The component is `src/modules/library/presentation/components/Draft`. It renders the text in red Consolas with a dashed outline, and puts the source in `data-draft-source` and `title`.

## Language

| Rule | Limit |
| ---- | ----- |
| One idea in each sentence | — |
| Sentence length | 20 words or fewer. A list item, a heading and a table cell each end a sentence; a hyphenated term or a dice term is one word |
| Voice | Active |
| Tense | Present |
| Terms | The game term from the keyword index, and the same term for the same thing |
| Flavour | None |
| Comparison with another game | None. Say what the thing is |

## Commits

1. Commit the mechanical conversions first, with the script or the replacement list.
2. Commit the authored text second. Every new sentence in that commit is inside a `<Draft>`.

## Checks

| Check | State |
| ----- | ----- |
| The page compiles with `<Draft>` | Done: the component is registered |
| A new sentence outside a `<Draft>` fails the gate | Not built. Proposed by Claude |
| A `<Draft>` with no `source` fails the gate | Not built. Proposed by Claude. The compiler already rejects it in TypeScript, not in MDX |
| The production build fails while a `<Draft>` is in the corpus | Not built. Proposed by Claude |
| The metadata extractor lists each `<Draft>` and does not index its text as rules | Not built. Proposed by Claude |
| A sentence of more than 20 words in a `<Draft>` fails the gate | Gate `draft-text`, rule `max-sentence-words`. Written; in force once Typeir installs it from `.ignore/tasks/draft-gate` |
| The rest of Simplified Technical English | Not built. No ready checker fits; see below |

No open checker holds the ASD-STE100 dictionary, because ASD does not license it for redistribution. A check for this repo has to be written here: sentence length, passive voice and tense by rule, and terms against the keyword index.
