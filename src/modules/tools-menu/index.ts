/**
 * @fileoverview Public API barrel for the tools-menu module.
 * @description Exports the ToolsMenu component, useToolRegistry hook, and ToolMenuItem type.
 *
 * @module src/modules/tools-menu/index
 * @version 1.0.0
 * @author Typeir
 * @since 2026-06-01
 */

export { useToolRegistry } from './application/hooks/useToolRegistry';
export type { ToolMenuItem } from './domain/toolMenuItem.types';
export { ToolsMenu } from './presentation/ToolsMenu';
