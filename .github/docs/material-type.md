# Material Type

A material is one page, `src/content/en/items/materials/<slug>.material.mdx`. It is built on the trinket stack.

Typeir asked for the type on 29 Dec 2026 (R266). He confirmed the folder on 30 Dec 2026 (R267). The slots are Claude's choices until he rules.

## Page

```mdx
---
source: Ikuisuus
contentType: materials
aspects:
  - form:knife
---

# Name

<Material
  quality="Superior"
  availability="..."
  burden="[= 1 burden =]"
  price="...">

Text of the page.

</Material>
```

| Part | Rule |
| ---- | ---- |
| Form | A `form:x` aspect in the frontmatter. No slot repeats it |
| `quality` | One of the six grades from Mundane. It places the material on the chart |
| `availability`, `burden`, `price` | Free text, printed as rows |
| No `quality` | The card prints no chart |

## Layers

| Layer | File |
| ----- | ---- |
| Generator | `scripts/metadata/generateMaterialMetadata.ts`, flag `--materials` |
| Schema | `src/lib/db/content/schemas/materialMetadata.d.ts` |
| Entity, table `materials` | `src/lib/db/orm/entities/MaterialEntity.ts` |
| Repositories | `fsMaterialRepository`, `pgMaterialRepository`, `materialRepository` |
| Route | `GET /api/materials?locale=en` |
| Table | `<MaterialTable />` |
| Card | `<Material>`, `src/modules/library/presentation/components/slots/item/Material.tsx` |
| Slot schema | `src/modules/library/domain/materialSlots.ts` |

The statlet slot `material` keeps its attribute. Its element form is now `<MadeOf>`, because `<Material>` is the card.

## Chart

The card draws the six grades on the x axis and the lowest Lethality that drops each grade on the y axis. A band marks the grade of the material and names the tiers it serves. Both come from R208.

| Step | File | Depends on |
| ---- | ---- | ---------- |
| Grades | `src/modules/library/domain/materialGrades.ts` | Nothing |
| Chart input | `src/modules/library/domain/materialChart.ts` | The type of the ladder input |
| Geometry | `src/modules/labs-economy/domain/charts/ladder.ts` | `svgTree`, `scale`, `palette`, `format` of the same module |
| Render | `MaterialChart.tsx` with `SvgTree` of labs-economy | React, `@arkhe/react` for tips |

No price is plotted. The material prices of the economy pages are Claude's numbers.

This chart is a stand-in. The one Typeir wants plots scarcity against the road, as in "Rarity and the road" of `src/labs/economy/standard.mdx`, with one dot for each major capital (R267). It needs reference points, and none exist yet.

## Move To Arkhé

The geometry returns a plain tree and has no React. Three things tie it to this repo:

| Tie | Where | What a port needs |
| --- | ----- | ----------------- |
| Colour names of the atlas | `domain/lib/palette.ts` | Arkhé tokens in their place |
| A price node that follows the unit switch | `SvgNode.money`, `SvgTree.tsx` | A slot for an app-drawn node, or its removal |
| Class names of `charts.module.scss` | `chartClass` | Arkhé parts |

Game words stay here: `materialGrades.ts` and `materialChart.ts` do not move.
