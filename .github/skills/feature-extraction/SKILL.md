---
name: feature-extraction
description: >
  Workflow for extracting monster features from `.sheet.mdx` files. CLI singleton
  `--file`, `<Meta>` MDX directives for complex mechanics, enrichment pipeline,
  iterative verification.
---

# Feature Extraction

## Overview

.sheet.mdx stat blocks → MonsterFeature[] for Foundry + API. Three stages:
outline of the golden record → fields from slots, clauses and prose → `<Meta>`
overrides for complex mechanics.

## Quick Start — Single Monster Iteration

```bash
# Generate the metadata of one monster, features included
npm run generate-metadata -- --monsters --file <slug>.sheet.mdx

# Inspect output
cat .meta/en/monsters/<slug>.metadata.json | node -e "
  const d=JSON.parse(require('fs').readFileSync(0,'utf8'));
  const f=(Array.isArray(d)?d[0]:d).features;
  f.forEach((x,i)=>console.log(i+1+'.',x.name,'|',x.trigger,
    x.attack?'ATK':'',x.damage||'',x.meta?JSON.stringify(x.meta):''));
"
```

## Pipeline Architecture

```
.sheet.mdx
  → readGolden()       # page chain → golden record
  → findStatBlocks()   # <Monster> and <Statlet> with their slots
  → outlineOf()        # one entry per feature: trigger, deed kind, cost, text
  → fillFeature()      # attack, damage, save, range, recharge, spellcasting
  → applyMetaHandler() # <Meta> directives by featureId
  → MonsterFeature[]
```

## What `fillFeature()` Reads

| Source | Fields |
| ------ | ------ |
| Slots of the feature, such as `accuracy` and `recharge` | `attack`, `recharge` |
| Clauses of the prose grammar | `saving_throw`, `damage`, `damageType` |
| Sentences the grammar does not read (`monster/prose.ts`) | The same fields, `target`, `auto_fail_saves`, `meta.critRange` |

## `<Meta>` Tag System

For mechanics too complex or irregular for automated parsing, add a `<Meta>`
tag in the MDX source immediately after the feature heading.

### Schema (Simplified)

```mdx
<Meta
  target='generator'
  type='feature'
  featureId='slug/feature-name'
  customHandler='handler_name'
/>
```

- **`target="generator"`** — Required. Tells the parser this is for the generator.
- **`type="feature"`** — Required. Directive type.
- **`featureId`** — Required. Must match the feature's generated ID (`slug/kebab-name`).
- **`customHandler`** — The handler name. The handler knows what to extract from context.
- Additional freeform attributes are passed through as `meta` key-value pairs.

### Handler Catalog

| Handler                  | Mechanic                                | Tier |
| ------------------------ | --------------------------------------- | ---- |
| `mark_target`            | Applies a mark condition                | 1    |
| `auto_hit`               | Attack that cannot miss, flat damage    | 1    |
| `summon`                 | Deploys linked creatures                | 1    |
| `destructible_component` | Destroyable sub-objects with AC/HP      | 2    |
| `geometry_teleport`      | Repositioning without standard movement | 2    |
| `environmental_zone`     | Persistent zone with conditions         | 2    |
| `damage_reflection`      | Damage dealt reflected back             | 2    |
| `text_pipe`              | Passthrough — Foundry handler resolves  | 3    |

> **Complexity tiers**: See `.github/skills/feature-complexity-parser/SKILL.md`
> for the 5-axis scoring framework that determines when JSONB metadata suffices
> (Tier 1–2) vs when to defer to a Foundry-side handler (Tier 3).

### Decision Tree: Parser vs Meta

```
Can fillFeature() extract the key data?
  YES → No Meta needed. The automatic pipeline handles it.
  NO  → Does the mechanic fit a known handler?
    YES → Add <Meta> with customHandler="handler_name"
    NO  → Add <Meta> with customHandler="custom" + freeform attrs
```

## Feature Completeness Checklist

For a monster to be "Foundry-plausible", verify each feature has:

- [ ] `trigger` set (action/reaction/passive/minor_action)
- [ ] `attack` populated for weapon attacks
- [ ] `damage` + `damageType` for attacks
- [ ] `saving_throw` for save-based features
- [ ] `target` for ranged/area effects
- [ ] `legendary_deed` category for deed features
- [ ] `recharge` for limited-use abilities
- [ ] `meta.customHandler` for complex/unparseable mechanics
- [ ] `meta.critRange` for non-standard crit ranges

## Key Files

| File                                          | Purpose                                              |
| --------------------------------------------- | ---------------------------------------------------- |
| `scripts/metadata/monster/readFeatures.ts` | Features of one page, `<Meta>` directives merged |
| `scripts/metadata/monster/outline.ts` | Entries, triggers and deed costs from headings and blocks |
| `scripts/metadata/monster/featureFields.ts` | `fillFeature()`: attack, save, damage, recharge |
| `scripts/metadata/monster/prose.ts` | Recognizers for sentences the grammar does not read |
| `scripts/metadata/extraction/metaHandlers.ts` | Handlers of `<Meta>` directives |
| `src/modules/library/presentation/components/Meta/Meta.tsx`        | Noop React component for MDX rendering               |
| `scripts/metadata/generateMonsterMetadata.ts` | Projection and generator |
| `scripts/metadata/cliRunner.ts`               | CLI: `--file` and `--persist` flag handling          |
| `src/lib/types/feature.d.ts`                    | Type definitions: `MonsterFeature`, `FeatureFlag`    |
