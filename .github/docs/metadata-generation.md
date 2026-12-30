# Metadata Generation System Architecture

**Purpose**: Complete documentation of the metadata extraction, storage, serving, and consumption pipeline for Damocles game content.

## System Overview

The metadata system extracts structured data from human-readable MDX content files and serves it in stages:

1. **Build-Time Generation**: Compile `.mdx` files through the page chain → golden record → `.metadata.json` files (optionally persist to PostgreSQL with `--persist`)
2. **Domain Schema**: Typed record per content type in `src/lib/db/content/schemas/`
3. **Storage Adapters + Repositories**: `fs` and `pg` adapters behind one repository port per content type
4. **Runtime API Layer**: Next.js routes resolve the repository for the requested locale
5. **Table Layer**: `src/modules/metadata-tables/` fetches rows and renders `MetadataTable`

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│ LAYER 1: BUILD-TIME GENERATION (Node.js)                    │
│                                                              │
│  ┌──────────────┐                    ┌──────────────┐       │
│  │ .sheet.mdx   │──────parse────────▶│ .metadata.   │       │
│  │ (monsters)   │                    │ json         │       │
│  └──────────────┘                    └──────────────┘       │
│                                                              │
│  ┌──────────────┐                    ┌──────────────┐       │
│  │ .mdx         │──────parse────────▶│ .metadata.   │       │
│  │ (heirlooms)  │                    │ json         │       │
│  └──────────────┘                    └──────────────┘       │
│                                                              │
│  ┌──────────────┐                    ┌──────────────┐       │
│  │ .mdx         │──────parse────────▶│ .metadata.   │       │
│  │ (spells)     │                    │ json         │       │
│  └──────────────┘                    └──────────────┘       │
│                                                              │
│  Scripts: scripts/metadata/generateMonsterMetadata.ts,       │
│           scripts/metadata/generateHeirloomMetadata.ts,       │
│           scripts/metadata/generateSpellMetadata.ts,          │
│           scripts/metadata/generateTrinketMetadata.ts,        │
│           scripts/metadata/generateBloodlineMetadata.ts,      │
│           scripts/metadata/generateVocationMetadata.ts,       │
│           scripts/metadata/generateSpecializationMetadata.ts, │
│           scripts/metadata/generateFeatMetadata.ts,           │
│           scripts/metadata/generateWorldMetadata.ts,          │
│           scripts/metadata/generateRulesMetadata.ts           │
└─────────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│ LAYER 2: RUNTIME API (Next.js API Routes)                   │
│                                                              │
│  ┌──────────────────────────────────────────────────┐       │
│  │ GET /api/monsters?locale=en                      │       │
│  │ GET /api/heirlooms?locale=en                     │       │
│  │ GET /api/spells?locale=en                        │       │
│  │ GET /api/bloodlines?locale=en                    │       │
│  │ GET /api/trinkets?locale=en                      │       │
│  │ GET /api/vocations?locale=en                     │       │
│  │ GET /api/specializations?locale=en               │       │
│  └──────────────────────────────────────────────────┘       │
│                        │                                     │
│                        ▼                                     │
│  ┌──────────────────────────────────────────────────┐       │
│  │ Repository port, backend from METADATA_BACKEND   │       │
│  │   fs -> fs{Type}Repository                       │       │
│  │   pg -> pg{Type}Repository                       │       │
│  │ Returns typed rows for the requested locale      │       │
│  └──────────────────────────────────────────────────┘       │
│                                                              │
│  Files: src/app/api/monsters/route.ts                       │
│         src/app/api/heirlooms/route.ts                      │
│         src/app/api/spells/route.ts                         │
│         src/app/api/bloodlines/route.ts                     │
│         src/app/api/trinkets/route.ts                       │
│         src/app/api/vocations/route.ts                      │
│         src/app/api/specializations/route.ts                │
└─────────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│ LAYER 3: CLIENT COMPONENTS (React)                          │
│                                                              │
│  ┌──────────────────────────────────────────────────┐       │
│  │ <MonsterTable />                                 │       │
│  │ <HeirloomTable />                                │       │
│  │ <SpellTable />                                   │       │
│  └──────────────────────────────────────────────────┘       │
│                        │                                     │
│                        ▼                                     │
│  ┌──────────────────────────────────────────────────┐       │
│  │ <MetadataTable                                   │       │
│  │   data={monsterData}                             │       │
│  │   columns={monsterColumns}                       │       │
│  │   getRowSlug={...}                               │       │
│  │   searchKeys={...}                               │       │
│  │ />                                               │       │
│  └──────────────────────────────────────────────────┘       │
│                                                              │
│  Generic: src/lib/components/mdx/metadataTables/            │
│           metadataTable.tsx                                 │
│  Tables:  src/modules/metadata-tables/presentation/         │
│           {Type}Table/{Type}Table.tsx                       │
└─────────────────────────────────────────────────────────────┘
```

## Layer 1: Build-Time Generation

### Overview

One compile. The metadata step compiles each file once. That one run gives the golden record, the metadata record and the code of the page. The site loads the code and runs it. This happens in `pre-init`, before `next build`.

```
.mdx
  → compilePage()                 the one compiler, on createPageChain()
      ├── collectGolden           reads the tree, before remarkKeyword
      │     → GoldenRecord        → .meta/…/{file}.golden.json
      │       → projection        → .meta/…/{file}.metadata.json
      └── page code               → .meta/{locale}/_pages/{hash of the source}.js
                                     → compileStatic() runs it
```

| Case | Who compiles |
| ---- | ------------ |
| Production page with a stored compile | The metadata step |
| Page of a kind without a generator, labs page, source that changed after the build | `compileStatic`, with the same `compilePage()` |
| Development and tests | `compileStatic`, so an edited plugin shows |

The code depends on the source and the locale only. What other files or the metadata decide is bound when the page runs, in [`bindComponents.ts`](../../src/modules/library/infrastructure/compile/bindComponents.ts): the target of a `<Keyword>` and the key of an `<Aspects>` row.

After a plugin change, run `npm run generate-metadata` before `next build`; `pre-init` does. The hash covers the source, not the plugins.

| Part | Where |
| ---- | ----- |
| Compiler | [`compilePage.ts`](../../src/modules/library/infrastructure/compile/compilePage.ts) |
| Stored pages | [`pageStore.ts`](../../src/modules/library/infrastructure/compile/pageStore.ts) |
| Reusable regions | [`remarkReusable.ts`](../../src/lib/md/remarkReusable.ts). The collector sees the tag, the page gets the region |
| Plugin list | [`pageChain.ts`](../../src/modules/library/infrastructure/compile/pageChain.ts). A plugin added here reaches the page and the metadata |
| Collector | [`golden/collector.ts`](../../scripts/metadata/golden/collector.ts). Reads only, never changes the tree |
| Golden record | [`golden/types.ts`](../../scripts/metadata/golden/types.ts) |
| Slot names | `SLOT_HOSTS` in [`slots.ts`](../../src/modules/library/domain/slots.ts). There is no second slot table |
| Projections | `project{Type}` in `scripts/metadata/generate{Type}Metadata.ts`, with `monster/` and `heirloom/` beside them |
| Prose grammar | [`src/lib/rules-grammar`](../../src/lib/rules-grammar/index.ts) |
| Command entry | [`runMetadata.ts`](../../scripts/metadata/runMetadata.ts). It bundles the command to ESM first, because `tsx` cannot load `@mdx-js/mdx` |

### Golden Record

| Field | Content |
| ----- | ------- |
| `kind`, `slug`, `frontmatter` | As the file states them |
| `slots` | Slots of the host element, such as `<Spell range="…">` |
| `blocks` | Components and headed sections in source order, nested. Each has its component name, heading, slots, attributes, prose, and its dice, units and keywords as typed values |
| `prose[].sentences[]` | Line, clean text, and the clause the grammar read |

Clean text has no MDX. Each dice, unit and keyword is one placeholder: `‹DICE›`, `‹UNIT›`, `‹KEYWORD›`. The typed values stand beside it.

The database does not get the golden record. No reader outside the scripts opens `.golden.json`.

### Prose Grammar

Chevrotain, one sentence at a time. A rule must read the whole sentence, or there is no clause. A clause gives the `save:`, `damage:` and `condition:` tags. A sentence without a clause goes to the tag extractors of `taggingUtils.ts` as clean text; a parsed one does not.

| Rule | Form |
| ---- | ---- |
| `save` | `{Targets} save {STAT} [against {DC}]`, then `, halving …`, `, taking …`, `, {participle} …` or `or …` |
| `failing`, `saving` | `Failing targets …`, `Saving targets …` |
| `resist` | `They can [# kw:resist #] {STAT} [at advantage] [when …]` |
| `adjustment` | `{Targets} gain a bonus or penalty {dice} to {rolls}` |
| `sway` | `When targets {outcome} on {roll}, you can sway or chance …` |
| `briefly` | `{effect} [# kw:briefly #]` |
| `overcast` | In an `<Overcast>`: `{…} gains {…}`, `{…} increases by {…}`, `target one additional …` |

Terms come from [`shared-data.json`](../../scripts/core/shared-data.json) through [`golden/vocabulary.ts`](../../scripts/metadata/golden/vocabulary.ts), never from the grammar. The grammar imports nothing from the generators.

Add a rule for a template of the rules, or for a variant that five sentences use. Leave a one-off unparsed.

### Commands

| Command | Does |
| ------- | ---- |
| `npm run generate-metadata` | Every kind |
| `npm run generate-metadata -- --spells --file bless.spell.mdx` | One kind, one file |
| `npm run metadata:coverage` | Parsed and unparsed sentences per kind, the common unparsed shapes, the rare clause shapes. Not a gate |
| `npm run metadata:consistency` | Malformed patterns, each with line, closest pattern and reason. Exits non-zero with a finding. Not a gate |

The last two take files or directories; without one they read `src/content/en`.

### Failure

| Case | Result |
| ---- | ------ |
| A file does not compile | Error with file and line, non-zero exit |
| A slot the schema does not have, or a slot element outside a component that has it | Error with file and line, non-zero exit |
| An element name that is neither a slot nor a component | Not checked: the schema cannot tell it from a page component |
| An unknown flag, `--file` without a name, or a name no type has | Error, non-zero exit |
| A directory of any other type without files | Error, non-zero exit |
| `monsters`, `heirlooms` or `materials` directory absent | Logged skip |
| A sentence no rule reads | Counted by `metadata:coverage` |
| A draft in `/api/metadata/preview` does not compile | Read as plain markdown, because the author is still typing |

### Generator

```typescript
/**
 * Projects a golden record to a record of the kind.
 *
 * @param {GoldenRecord} golden - Golden record
 * @param {string} filePath - Path of the file
 * @param {SharedData} sharedData - Shared data
 * @returns {object} Metadata
 */
export function projectMyContent(
  golden: GoldenRecord,
  filePath: string,
  sharedData: SharedData,
): object {
  const { slug, blocks, slots, frontmatter } = golden;
  return {
    slug,
    title: pageTitle(blocks),
    range: slots.range?.text,
    tags: applyAuthoredAspects(
      extractAllTags(proseView(blocks), filePath, sharedData, {
        source: sourceOfRecord(golden),
      }),
      frontmatter,
    ),
  };
}

/**
 * Generates the metadata of every file of the kind.
 *
 * @param {CliOptions} [options] - Generator options
 * @returns {Promise<void>} Resolves when every file is written
 */
export async function main(options: CliOptions = {}): Promise<void> {
  await runGenerator({
    name: 'My Content Metadata Generator',
    contentType: 'my-content',
    filePattern: /\.my-content\.mdx$/,
    parseFile: goldenReader('my-content', projectMyContent),
    fileFilter: options.fileFilter,
    storage: options.storage,
    metadataVersion: '1.0.0',
  });
}
```

A projection reads slots, blocks and clauses. It does not match markdown with patterns.

| Helper | Gives |
| ------ | ----- |
| `findComponents(blocks, 'Feature')` | Blocks of a component, at any depth |
| `proseView(blocks, range?)` | `text`, `loose` (sentences without a clause) and `stated` (tags of the clauses), for the tag extractors |
| `sentencesOf(blocks)`, `effectsOf(clause)`, `clauseTags(clause)` | Sentences and what their clauses state |
| `pageTitle(blocks)`, `findImage(blocks)`, `sourceOfRecord(golden)` | Page fields |
| `GameData`, `ItemData` | Terms of `shared-data.json` |

`src/lib/metadata/` holds runtime helpers only and must not be used by generators.

### Monster Generator (`scripts/metadata/generateMonsterMetadata.ts`)

**Input**: `src/content/en/monsters/*.sheet.mdx`  
**Output**: `.meta/en/monsters/*.metadata.json`, with `*.golden.json` beside it

**Special Handling**: Monster files can contain **multiple stat blocks** (arrays)

**Metadata Schema**:

```typescript
{
  slug: string;                    // 'albedo'
  subSlug: string;                 // 'albedo-the-bleak-bloom'
  title: string;                   // 'Albedo, the Bleak Bloom'
  file: string;                    // Relative path
  size: string;                    // 'gargantuan'
  creatureType: string;            // 'aberration'
  alignment: string;               // 'lawful evil'
  defence: {                       // Defence, with deflect and dodge as written
    value: number;                 // 20
    notes?: string;                // 'natural'
    raw: string;                   // '20 (natural)'
  };
  hp: {                            // Hit Points
    average: number;               // 780
    formula: string;               // '60d10 + 420'
    raw: string;                   // '780 (60d10 + 420)'
  };
  speed: {                         // Movement modes
    raw: string;                   // '40 ft., climb 30 ft., **swim 120 ft.**'
    modes: Record<string, number>; // { walk: 40, climb: 30, swim: 120 }
  };
  abilities: {                     // Ability scores with modifiers
    str: { score: number; mod: number };  // { score: 24, mod: 7 }
    dex: { score: number; mod: number };
    con: { score: number; mod: number };
    int: { score: number; mod: number };
    wis: { score: number; mod: number };
    cha: { score: number; mod: number };
  };
  savingThrows?: Record<string, number>;  // { con: 14, wis: 15 }
  skills?: string[];                      // ['Descry +15', 'Insight +15']
  damageResistances?: string[];           // ['Acid', 'Necrotic', 'Psychic']
  damageImmunities?: string[];            // ['Poison']
  conditionImmunities?: string[];         // ['Charmed', 'Frightened', 'Paralyzed']
  senses?: {                              // Senses with parsed values
    raw: string;                          // 'Truesight 120 ft., ...'
    passiveDescry?: number;               // 25
    passiveDiscern?: number;              // 25
    [key: string]: number | string;       // darkvision: 120, truesight: 120
  };
  languages?: string[];                   // ['Empyrean', 'telepathy 300 ft.']
  cr: string;                             // '23'
  proficiencyBonus?: number;              // 7
  tags: string[];                         // ['category:monsters', 'condition:charmed', ...]
}
```

**Reads**: the slots of `<Monster>` and `<Statlet>`, and the `<Feature>`, `<Action>`, `<Trait>` and `<Attack>` blocks under each heading ([`monster/`](../../scripts/metadata/monster/readFeatures.ts)).

**Generated Metadata** (partial):

```json
{
  "slug": "albedo",
  "subSlug": "albedo-the-bleak-bloom",
  "title": "Albedo, the Bleak Bloom",
  "file": "src/content/en/monsters/albedo.sheet.mdx",
  "size": "gargantuan",
  "creatureType": "aberration",
  "alignment": "lawful evil",
  "defence": { "value": 20, "deflect": "10", "dodge": "0", "notes": "natural", "raw": "20 (natural)" },
  "hp": { "average": 780, "formula": "60d10 + 420", "raw": "780 (60d10 + 420)" },
  "speed": {
    "raw": "40 ft., climb 30 ft., **swim 120 ft.**",
    "modes": { "walk": 40, "climb": 30, "swim": 120 }
  },
  "abilities": {
    "str": { "score": 24, "mod": 7 },
    "dex": { "score": 14, "mod": 2 },
    "con": { "score": 24, "mod": 7 },
    "int": { "score": 20, "mod": 5 },
    "wis": { "score": 26, "mod": 8 },
    "cha": { "score": 28, "mod": 9 }
  },
  "savingThrows": { "con": 14, "wis": 15, "cha": 16 },
  "skills": ["Descry +15", "Insight +15", "Athletics +14"],
  "damageResistances": ["Acid", "Necrotic", "Psychic"],
  "damageImmunities": ["Poison"],
  "conditionImmunities": ["Charmed", "Frightened", "Paralyzed", "Poisoned"],
  "senses": {
    "raw": "Truesight 120 ft., Tremorsense 120 ft., passive Descry 25, passive Discern 25",
    "passiveDescry": 25,
    "passiveDiscern": 25,
    "tremorsense": 120,
    "truesight": 120
  },
  "languages": ["Empyrean", "telepathy 300 ft."],
  "cr": "23",
  "proficiencyBonus": 7,
  "tags": ["category:monsters", "condition:charmed", "condition:frightened", ...]
}
```

**Multi-Variant Handling**:

```javascript
// File: ancient-dragons.sheet.mdx contains 3 dragon variants
// Output: ancient-dragons.metadata.json is an ARRAY
[
  { slug: "ancient-red-dragon", title: "Ancient Red Dragon", ... },
  { slug: "ancient-blue-dragon", title: "Ancient Blue Dragon", ... },
  { slug: "ancient-green-dragon", title: "Ancient Green Dragon", ... }
]
```

### Heirloom Generator (`scripts/metadata/generateHeirloomMetadata.ts`)

**Input**: `src/content/en/items/heirlooms/*.mdx`  
**Output**: `.meta/en/items/heirlooms/*.metadata.json`, with `*.golden.json` beside it

**Special Handling**: Single object per file (not arrays)

**Metadata Schema**:

```typescript
{
  slug: string;                    // 'blackbone-crusher'
  title: string;                   // 'Blackbone Crusher'
  file: string;                    // Relative path
  rarity: string;                  // 'mythic artifact', 'rare', 'legendary'
  itemType: string;                // 'weapon', 'armor', 'wondrous item'
  weaponType?: string;             // 'greatsword', 'longsword' (from the pattern slot)
  chassis?: string;                // 'hilted' (first term of a built base)
  finish?: string;                 // 'edged' (second term of a built base)
  art?: string;                    // 'vexing' (third term of a built base)
  catalyst?: string[];             // ['fold', 'key'] (from Catalyst (…) in the attributes slot)
  requiresAttunement: boolean;     // true/false
  weaponProperties?: string[];     // ['unwieldy', 'two-handed', 'magical']
  mastery?: string[];              // ['push', 'enhanced sunder']
  weaponDamage?: {                 // Weapon damage info
    damage: string;                // '4d8'
    damageType: string;            // 'bludgeoning'
  };
  hitModifier?: number;            // +4
  range?: string;                  // '25 ft' (string, not object)
  weight?: string;                 // '45 lbs' (string, not number)
  savingThrowTypes?: string[];     // ['Dexterity', 'Strength']
  armorType?: string;              // 'light', 'medium', 'heavy', 'shield'
  deflect?: string;                // For armor, its Deflect
  maxDodge?: string;               // For armor, the cap on Dexterity's part of Dodge
  charges?: {                      // For items with limited uses
    max: number;
    recharge: string;
  };
  tags: string[];                  // ['category:heirlooms', 'item:weapon', ...]
}
```

**Reads**: the slots of `<Heirloom>` ([`heirloom/card.ts`](../../scripts/metadata/heirloom/card.ts)), its base (`heirloom/base.ts`) and its feature blocks.

**Generated Metadata** (partial):

```json
{
  "slug": "blackbone-crusher",
  "title": "Blackbone Crusher",
  "file": "src/content/en/items/heirlooms/blackbone-crusher.mdx",
  "rarity": "mythic artifact",
  "itemType": "weapon",
  "weaponType": "greatsword",
  "chassis": "hilted",
  "finish": "blunt",
  "art": "vexing",
  "requiresAttunement": true,
  "weaponProperties": ["two-handed", "unwieldy"],
  "mastery": ["enhanced sunder", "push"],
  "weaponDamage": {
    "damage": "4d8",
    "damageType": "bludgeoning"
  },
  "hitModifier": 4,
  "range": "25 ft",
  "weight": "45 lbs",
  "savingThrowTypes": ["Dexterity", "Strength"],
  "tags": ["category:heirlooms", "item:weapon", "damage:bludgeoning", ...]
}
```

### Spell Generator (`scripts/metadata/generateSpellMetadata.ts`)

**Input**: `src/content/en/spells/*.mdx`  
**Output**: `.meta/en/spells/*.metadata.json`, with `*.golden.json` beside it

**Special Handling**: Casting time parsed as array + raw text

**Metadata Schema**:

```typescript
{
  slug: string;                    // 'forbidden-sun'
  title: string;                   // 'Forbidden Sun'
  file: string;                    // Absolute path
  level: number;                   // 5 (0 = cantrip)
  school: string;                  // 'Evocation'
  quality?: string;                // 'Legendary', 'Epic', 'Mythic'
  castingTimeRaw: string;          // '1 action' or '1 action or reaction (trigger: ...)'
  castingTime: string[];           // ['action'] or ['action', 'reaction']
  range: string;                   // '120 feet' (string, not object)
  concentration: boolean;          // true if requires concentration
  duration: string;                // 'up to 1 minute' or 'Instantaneous'
  verbal: boolean;                 // V component (flat, not nested)
  somatic: boolean;                // S component
  material: boolean;               // M component
  materialDescription?: string;    // Only if material is true
  tags: string[];                  // ['level:5', 'school:evocation', 'quality:legendary', ...]
}
```

**Reads**: the slots of `<Spell>` ([`spellSource.ts`](../../scripts/metadata/spellSource.ts)); aspects from the frontmatter.

**Casting Time Priority** (parseCastingTimeToArray):

1. **Minor Action** - Highest priority
2. **Major Action** - Second priority
3. **Reaction** - Third priority
4. **Time Durations** - 'minute', 'hour', 'day' etc.
5. **Ritual** - If 'ritual' mentioned

**Generated Metadata**:

```json
{
  "slug": "forbidden-sun",
  "title": "Forbidden Sun",
  "file": "C:\\Ikuisuus\\src\\content\\en\\spells\\forbidden-sun.mdx",
  "level": 5,
  "school": "Evocation",
  "quality": "Legendary",
  "castingTimeRaw": "1 action or reaction (trigger: a creature within 120 feet casts a spell or uses a magic item)",
  "castingTime": ["action", "reaction"],
  "range": "120 feet",
  "concentration": true,
  "duration": "up to 1 minute",
  "verbal": false,
  "somatic": true,
  "material": false,
  "tags": [
    "level:5",
    "school:evocation",
    "quality:legendary",
    "mechanic:concentration",
    "component:somatic",
    "damage:fire",
    "damage:true",
    "condition:stunned",
    "mechanic:reaction",
    "mechanic:area-of-effect",
    "save:con"
  ]
}
```

**Dual Casting Time Example**:

```mdx
**Casting Time:** 1 action or reaction (when you are hit by an attack)
```

**Generated**:

```json
{
  "castingTime": ["action", "reaction"],
  "castingTimeRaw": "1 action or reaction (when you are hit by an attack)"
}
```

### Shared Data Source (`scripts/core/shared-data.json`)

All generators reference a single source of truth for game data, loaded via `loadSharedData()` from the `scripts/metadata` barrel:

```typescript
import { loadSharedData, GameData, ItemData } from '.';

const sharedData = await loadSharedData();
const damageTypes = GameData.getDamageTypes(sharedData);
const rarities = ItemData.getRarities(sharedData);
const schools = ItemData.getSpellSchools(sharedData);
```

### Execution

**Orchestrator** (`scripts/metadata/generateMetadata.ts`):

```typescript
// CONTENT_TYPES map: key -> { dir, pattern, generate, optional, contentType, subType }
// Each entry names a content directory, the file pattern it owns, and the
// main() of its generator. `optional` allows an absent directory. Adding a content type means adding an entry.
// Supports one flag per type, such as --spells, and --file <name>
// Supports --persist flag to also write to PostgreSQL
```

The orchestrator discovers nothing. Registration is the `CONTENT_TYPES` entry; a generator without one is never run by `npm run generate-metadata`.

**Package.json Scripts**:

```json
{
  "scripts": {
    "generate-metadata": "npx tsx --tsconfig tsconfig.scripts.json scripts/metadata/runMetadata.ts generate"
  }
}
```

## Layer 2: Runtime API Routes

### Overview

API routes resolve a repository port and return its rows. The factory in `src/lib/db/content/repositories/<type>Repository.ts` picks the adapter from `METADATA_BACKEND`: `fs` reads `.metadata.json` files, `pg` reads PostgreSQL through MikroORM. Routes never touch `fs` or `path`.

### Monster API (src/app/api/monsters/route.ts)

```typescript
/**
 * @fileoverview Serves monster metadata as JSON.
 *
 * @module src/app/api/monsters/route
 */
import { monsterRepository } from '@/lib/db/content/repositories/monsterRepository';
import { logger } from '@/lib/logging/logger';
import { NextResponse } from 'next/server';

const log = logger.child({ module: 'API:Monsters' });

/**
 * GET /api/monsters
 *
 * @param {Request} req - Next.js request object
 * @returns {NextResponse} JSON array of monster objects
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const locale = searchParams.get('locale') || 'en';

  try {
    const monsters = await monsterRepository.list(locale);
    return NextResponse.json(monsters);
  } catch (error) {
    log.error('Error loading monster metadata', {
      error: error instanceof Error ? error.message : String(error),
      locale,
    });
    return NextResponse.json(
      { error: 'Failed to load monsters' },
      { status: 500 },
    );
  }
}
```

**Key Points**:

- The repository flattens array-valued generators (monsters emit one row per stat block), so routes return a flat array
- Locale-aware: `/api/monsters?locale=es` reads Spanish records
- Runs on server-side: the repository module is `server-only`
- Errors are logged through `logger`, never `console.error`

### Other Routes

Every content type has the same route shape, differing only in the repository:

```typescript
// src/app/api/{type}/route.ts
const rows = await {type}Repository.list(locale);
```

Routes: `monsters`, `heirlooms`, `spells`, `trinkets`, `feats`, `bloodlines`, `vocations`, `specializations`.

### Backend Selection

**File**: `src/lib/db/content/repositories/{type}Repository.ts`

```typescript
const metadataBackend = process.env.METADATA_BACKEND || 'fs';

const createTrinketRepository = (): TrinketRepository => {
  switch (metadataBackend) {
    case 'pg':
      return pgTrinketRepository;
    case 'fs':
      return fsTrinketRepository;
    default:
      throw new Error(`Unsupported metadata backend: ${metadataBackend}`);
  }
};

export const trinketRepository = createTrinketRepository();
```

**Why a Port**:

- One contract (`list`, `getBySlug`) shared by both adapters
- API routes stay free of storage detail
- Switching backend is an env change, not a code change
- `byContentType.ts` maps each searchable content type to its repository for card-level reads

### Request/Response Examples

**Request**: `GET /api/monsters?locale=en`

**Response**:

```json
[
  {
    "slug": "albedo-the-bleak-bloom",
    "title": "Albedo, the Bleak Bloom",
    "cr": "23",
    "size": "gargantuan",
    "creatureType": "aberration",
    ...
  },
  {
    "slug": "ancient-red-dragon",
    "title": "Ancient Red Dragon",
    "cr": "24",
    "size": "gargantuan",
    "creatureType": "dragon",
    ...
  },
  ...
]
```

**Request**: `GET /api/spells?locale=es`

**Response** (from `src/content/es/spells/*.metadata.json`):

```json
[
  {
    "slug": "bola-de-fuego",
    "title": "Bola de Fuego",
    "level": 3,
    "school": "Evocación",
    ...
  },
  ...
]
```

## Layer 3: Client Components

### Overview

Tables live in the `metadata-tables` module. Each table is a client component that resolves the locale, calls a fetch helper, and hands rows plus column config to the generic `MetadataTable`.

| Layer | Path |
| --- | --- |
| Generic table | `src/lib/components/mdx/metadataTables/metadataTable.tsx` |
| Data hook | `src/modules/metadata-tables/application/hooks/useMetadataTableData.ts` |
| Fetch helpers | `src/modules/metadata-tables/infrastructure/api-clients/metadataTableClient.ts` |
| Table components | `src/modules/metadata-tables/presentation/{Type}Table/` |
| Module barrel | `src/modules/metadata-tables/presentation/index.ts` |

### Generic MetadataTable Component

**File**: `src/lib/components/mdx/metadataTables/metadataTable.tsx`

**Props**: `data`, `columns`, `getRowSlug`, `searchKeys`, `searchScope`, `defaultSort`, `pageSize`, `locale`, `size`, `onRowSelect`, `rowAction`.

**Features**:

- Index-backed search scoped by `searchScope`, with `searchKeys` as the fallback
- Column sorting with custom comparators
- Filter dropdowns for enumerated values
- Responsive table with horizontal scroll
- Links to content pages via slug
- Loading skeleton and error states

### Table Component Shape

Each `{Type}Table` folder holds the component, its column builder, and a barrel:

```
src/modules/metadata-tables/presentation/TrinketTable/
  TrinketTable.tsx
  TrinketTable.columns.tsx
  index.ts
```

The component:

1. Declares `'use client'`
2. Resolves locale from the `locale` prop, then `useParams()`, then `'en'`
3. Calls `useMetadataTableData(fetch{Type}Metadata, locale, '{type}')`
4. Renders `MetadataTableSkeleton` while loading, translated error text on failure
5. Builds columns with `build{Type}Columns(tColumns)`
6. Returns `<MetadataTable searchScope='{type}' ... />`

Translation keys come from `messages/{locale}/tables.json` under `tables.{type}` and `tables.{type}.columns`.

### Component Registration

Two barrels, in order:

```typescript
// src/modules/metadata-tables/presentation/index.ts
export { TrinketTable } from './TrinketTable';

// src/modules/library/presentation/components/index.tsx
import { TrinketTable } from '@/modules/metadata-tables/presentation';

export const components = {
  TrinketTable,
  // ...
};
```

**Why Centralized**: `components` is passed to the MDX compiler. A table exported from only one barrel is unavailable in content.

## Aspect Rows (in-page pills)

Aspects render inside library pages as pill rows placed by the compile pipeline, keyed by anchor.

| Step | Where | Output |
| --- | --- | --- |
| Extract | generators (`features`, `boons`, …) | shard `name`, optional `heading` (rendered text when it differs, e.g. deed cost suffixes), `tags` |
| Index | `loadArticleMetadata` → `aspectIndexOf` | `sections[]` keyed `anchorSlug(toPlainMeasure(heading ?? name))`, both bare and `record/anchor`; `records[]` = stat block title anchors |
| Section | `rehypeSectionize` | `<section data-anchor>` / `<article data-anchor>`, bare slug on `node.data.slug` |
| Place | `rehypeAspects` | `<Aspects section=slug trail=… />` after each page title. `aspectKeyOf` finds the key when the page runs: `record/slug`, then `slug` |
| Render | `Aspects` + `ArticleMetadataContext` | `aspectsFor(key)` |

Records: a level-1 heading or a quoted heading (statlet) whose slug is in `records` starts a record scope that holds for following siblings; a quote's records end with the quote. Authored `aspects:` / `denyAspects:` frontmatter targets a feature via `{ anchor: [aspects] }` entries; bare `group:value` entries target the sheet.

## Related Documentation

- [Build Pipeline](./build-pipeline.md) - Pre-init stages and dependencies
- [Metadata Library](../../scripts/metadata/index.ts) - `runGenerator`, `GameData`, tagging/file utilities
- [Content System](./content-system.md) - MDX structure and routing
- [Metadata Table](./metadata-table.md) - Metadata-based table system
