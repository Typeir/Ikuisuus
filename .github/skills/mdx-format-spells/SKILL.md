---
name: mdx-format-spells
description: >
  Spell format (.spell.mdx). YAML frontmatter with aspects, flavor text, the
  Spell element and its attributes, Feature for named parts, Overcast and
  Scaling clauses, SpellLists, metadata (generateSpellMetadata.ts), lint rules.
---

# MDX Format: Spells

## Purpose

Formats spell files. One `<Spell>` element holds the rules of the spell.
The linter states the grammar; this page shows it.

## When to Use

- Author or edit a `.spell.mdx`
- Fix a `spell/*` finding of `npm run lint:content`
- Debug spell metadata

## File Information

| Field     | Value                                                         |
| --------- | ------------------------------------------------------------- |
| Location  | `src/content/en/spells/`                                      |
| Extension | `.spell.mdx`                                                  |
| Reader    | `src/lib/md/spellDocument.ts`, copied to `packages/content-lint/src/grammar/` |
| Generator | `scripts/metadata/generateSpellMetadata.ts`, `spellSource.ts` |
| Component | `src/modules/library/presentation/components/slots/spell/`    |

## Structure

```mdx
---
source: Ikuisuus
contentType: spells
aspects:
  - form:blast
  - school:evocation
---

# Cone of Cold

One or two sentences of flavor. No mechanics.

---

<Spell
  level="5"
  cost="1 Major Action"
  components="V, S, M (a small crystal)"
  duration="Instantaneous"
  range="Self ([= 12 stride;ADJ =] cone)"
  targets="creatures within the cone">

Targets save CON, halving [% 8d8 frost %].

<Overcast per="+1">the spell gains [% 1d8 %] damage.</Overcast>

</Spell>

<SpellLists members={["scion", "wizard"]} />
```

- The `---` divider after the flavor is required: the description stops at it.
- An epigraph is a quoted block above the divider, never inside `<Spell>`.

## Spell Attributes

| Attribute    | Value                                                        |
| ------------ | ------------------------------------------------------------ |
| `level`      | `1` to `12`, or `cantrip`                                    |
| `rarity`     | Omit for common. `legendary`, `epic`, `mythic`, `ancient`    |
| `ritual`     | Bare flag                                                    |
| `cost`       | `1 Major Action`, `1 Minor Action`, `1 Reaction`, `1 Minute` |
| `when`       | Trigger of a Reaction                                        |
| `components` | `V, S, M (the material)`                                     |
| `duration`   | `Instantaneous`, `Concentration, up to 1 minute`, `8 hours`  |
| `range`      | `Touch`, `Self`, `[= 12 stride =]`                           |
| `targets`    | Who or what the body calls "targets"                         |

The school is a frontmatter aspect, `school:x`. The name comes from the `#` title.

## Named Parts

A part of a spell with its own name is a `<Feature>`. Its first line is its
name as a `####` heading. Its targets are the `targets` attribute.

```mdx
<Feature targets="one creature you can see">

#### The Lash

Targets save DEX or take [% 1d10 fire %].

</Feature>
```

- No `**Name.**` line followed by a `**Targets**:` line. That is this element written as text.
- No heading inside `<Spell>` outside a `<Feature>`.
- One heading in one `<Feature>`. A part inside a part is a nested `<Feature>` with a `#####` name.
- A part with the targets of the spell takes no attribute: `<Feature>`.
- Parts the caster picks between sit in `<Choice>`. Options with no name are a list in `<Choice>`: `lithomancy`, `find-steed`.
- A thing the spell makes that has its own numbers is a `<Statlet>`: its name at `####`, its parts as `<Feature>` with `#####` names. Reference: `lithomancy`.
- No bold lead, `**Charge Decay.** You lose…`: a named part is a `<Feature>`. Only an `<Overcast>` or `<Scaling>` clause may open with a bold name.
- No quoted block inside `<Spell>`.
- References: `chill`, `pyromancy`, `ceremony`, `echoing-strike`, `prophecy`.

## Overcast Clauses

Each clause is its own `<Overcast>` element, directly in `<Spell>`, after the
body. The gate is an attribute, never text: `per` for a step, `at` for a slot
level, or both.

```mdx
<Overcast per="+1">the spell gains [% 1d8 %] damage.</Overcast>

<Overcast at="4th+" per="+2">the aura gains [% 1d6 %] healing.</Overcast>

<Overcast at="5th+">

Several lines, a table or a list take the block form.
The tags stay alone on their lines.

</Overcast>
```

- `at`: `Nth` or `Nth+`, above the spell level, at most `12th`
- `per`: `+1` to `+9`
- One clause of one line is inline, on one line
- The clause continues the label "Overcast (per +1)": it opens in lowercase, unless it opens with a name
- A clause of one line that belongs to one named part keeps the bold name: `<Overcast at="9th+">**Rigor.** the threshold gains 20 hit points.</Overcast>`

An Overcast that reshapes the spell into a new mode holds one `<Feature>`.
No "you may instead" lead-in. One mode per element; the heading carries no gate.

```mdx
<Overcast at="5th+">

<Feature targets="creatures within an [= 8 stride;ADJ =]-radius cylinder">

#### Volley

Targets save DEX, halving [% 6d8 piercing %].

</Feature>

</Overcast>
```

Cantrips scale in `<Scaling>` with `**(5th/11th/17th):**`, never in `<Overcast>`.

## Lint

```bash
npm run lint:content -- src/content/en/spells
```

| Rule                           | Rejects                                                             |
| ------------------------------ | ------------------------------------------------------------------- |
| `spell/feature-shape`          | Heading outside a `<Feature>`, a `<Feature>` with no name or the wrong heading level, a `**Name.**` lead, a `**Targets**:` line, a quoted block |
| `spell/divider`                | No `---` line between the flavor text and `<Spell>`. `--fix` inserts it |
| `spell/overcast-shape`         | Unclosed, nested, empty, inside another element, wrong inline or block form, several modes |
| `spell/overcast-attributes`    | No gate, unknown attribute, malformed `at` or `per`                 |
| `spell/overcast-gate-in-prose` | Gate written as bold text or as a heading `<span>`                  |
| `spell/overcast-clause`        | Sentence capital on the clause. `--fix` writes the lowercase        |

All five must report 0 on a new or edited spell.

## Metadata Fields

`spellSource.ts` reads the `<Spell>` element; it does not parse prose for these.

| Field           | Source                                                       |
| --------------- | ------------------------------------------------------------ |
| `slug`          | Filename                                                     |
| `title`         | `# Heading`                                                  |
| `level`         | `level`; `cantrip` is 0                                      |
| `quality`       | `rarity` above common                                        |
| `castingTime`   | `cost`                                                       |
| `range`         | `range`                                                      |
| `components`    | `components`                                                 |
| `duration`      | `duration`, without the concentration prefix                 |
| `concentration` | `true` when `duration` names concentration                   |
| `spellLists`    | `members` of `<SpellLists>`                                  |
| `description`   | Flavor text above the `---` divider                          |
| `tags`          | Frontmatter aspects, the attributes above, and the body, with the `targets` of each `<Feature>` |

## Common Pitfalls

- **No `---` divider**: the description runs on through the whole spell.
- **Gate in the text**: `**(per +1):**` inside an `<Overcast>` is a finding; the gate is the attribute.
- **Double quote in an attribute**: it ends the value. Reword, or use `’`.
- **`<Overcast>` inside a `<Feature>`**: move it to the end of `<Spell>` and name the part in the clause.
- **Unit block for a number that is no distance**: `[= 20 hit points =]` is a finding; write `20 hit points`.
