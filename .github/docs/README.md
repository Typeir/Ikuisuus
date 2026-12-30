# Architecture Documentation

One row per document. Rules and commands: [AGENTS.md](../../AGENTS.md).

## Standards

| Doc | Read before |
| --- | ----------- |
| [JSDoc Standards](./jsdoc.md) | Writing any code |
| [SCSS Theme Rules](./scss-theme-rules.md) | Writing SCSS or inline styles; adding a color token |
| [Testing Rules](./testing-rules.md) | Writing tests: act warnings, fake timers, mocks |

## Build and Content

| Doc | Read before |
| --- | ----------- |
| [Build Pipeline](./build-pipeline.md) | Changing a `pre-init` stage, or debugging a failed build |
| [Metadata Generation](./metadata-generation.md) | Changing a generator, a metadata schema or an API route |
| [Metadata Table](./metadata-table.md) | Changing the generic table or adding a table per content type |
| [Content System](./content-system.md) | Changing MDX routing, component registration or translations |
| [Keyword System](./keyword-system.md) | Changing keywords, their rule sections or their links |
| [Content Lint](./content-lint.md) | Changing a lint rule, the language server or the VS Code client |
| [Damocles Authoring Playbook](./damocles-authoring-playbook.md) | Filling WIP lore files, writing stat blocks, auditing content |
| [Draft Text](./draft-text.md) | Writing any sentence into a content page |
| [Material Type](./material-type.md) | Material pages, `<Material>`, its chart, `scripts/metadata/generateMaterialMetadata.ts` |
| [Raster Module](./raster-module.md) | Changing image compression, OG cards or tokens |
| [Auth](./auth.md) | Changing login, sessions, the labs gate or the master-user seed |
| [Labs](./labs.md) | Adding or changing a labs page, its elements or its parity tests |

To add a content type, use the [add-metadata-type](../skills/add-metadata-type/SKILL.md) skill.

## Interface and Modules

| Doc | Read before |
| --- | ----------- |
| [Theme System](./theme-system.md) | Changing themes, cascade order or the pre-paint script |
| [Navigation Sidebar Scaling](./navigation-sidebar-scaling.md) | Changing the sidebar tree or its state |
| [World Sim Module](./world-sim-module.md) | Changing the Three.js solar system or its overlay |
| [Encounter Module](./encounter-module.md) | Changing the encounter planner or Play Mode |
| [Phase Deeds](./phase-deeds.md) | Changing HP-threshold mechanics |
| [Builder Dev API](./builder-dev-api.md) | Creating or checking characters from an agent or Playwright |
| [Foundry VTT Module](./foundry-module.md) | Changing the Foundry export or its packs |

## Repository

| Doc | Read before |
| --- | ----------- |
| [GitHub Actions](./github-actions.md) | Changing a workflow |
| [Deploy: Hetzner](./deploy-hetzner.md) | Deploying, or changing the server setup |
| [Multirepo Quick Reference](./multirepo-quickstart.md) | Committing in the main repo and `src/content` together |
| [Multirepo Setup](./multirepo-setup.md) | Setting up `ik` on a clone |
| [Multirepo Analysis](./multirepo-sync-analysis.md) | Replacing `ik`: the options that were compared |
