/**
 * @fileoverview Static tool registry configuration for the tools-menu module.
 * @description Defines the canonical list of DM tools in the sidebar menu, consumed
 * by the shell and component via `useToolRegistry()`.
 *
 * @module src/modules/tools-menu/infrastructure/registry/toolRegistry.config
 * @version 1.1.0
 * @author Typeir
 * @since 2026-06-01
 */

/**
 * A raw registry entry before i18n resolution and locale interpolation.
 *
 * @interface ToolRegistryEntry
 * @property {string} id - Unique stable identifier matching the tool slug.
 * @property {string} labelKey - Dot-notation key within the `layout` i18n namespace, e.g. `tools.encounterCreator`.
 * @property {(locale: string) => string} hrefBuilder - Pure function that constructs the locale-prefixed href.
 * @property {boolean} [devOnly] - When true the entry is listed only while `NODE_ENV` is `development`.
 */
export interface ToolRegistryEntry {
  id: string;
  labelKey: string;
  hrefBuilder: (locale: string) => string;
  devOnly?: boolean;
}

/**
 * The canonical list of DM tools exposed in the sidebar tools menu.
 *
 * @constant TOOL_REGISTRY
 * @type {readonly ToolRegistryEntry[]}
 */
export const TOOL_REGISTRY: readonly ToolRegistryEntry[] = [
  {
    id: 'encounter-creator',
    labelKey: 'tools.encounterCreator',
    hrefBuilder: (l) => `/${l}/utils/encounter-planner`,
  },
  {
    id: 'world-sim',
    labelKey: 'tools.worldSim',
    hrefBuilder: (l) => `/${l}/utils/world-sim`,
  },
  {
    id: 'character-builder',
    labelKey: 'tools.characterBuilder',
    hrefBuilder: (l) => `/${l}/utils/characters`,
  },
  {
    id: 'mdx-editor',
    labelKey: 'tools.mdxEditor',
    hrefBuilder: (l) => `/${l}/utils/mdx-editor`,
  },
  {
    id: 'labs',
    labelKey: 'tools.labs',
    hrefBuilder: (l) => `/${l}/labs`,
    devOnly: true,
  },
] as const;

/**
 * Narrows `TOOL_REGISTRY` to the entries listable under the given build mode.
 *
 * @function selectVisibleTools
 * @param {boolean} isDevelopment - Whether the app runs in development mode.
 * @returns {readonly ToolRegistryEntry[]} Registry entries in declaration order.
 */
export function selectVisibleTools(
  isDevelopment: boolean,
): readonly ToolRegistryEntry[] {
  return isDevelopment
    ? TOOL_REGISTRY
    : TOOL_REGISTRY.filter((entry) => !entry.devOnly);
}
