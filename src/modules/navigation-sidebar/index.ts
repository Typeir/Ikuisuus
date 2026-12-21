/**
 * @fileoverview navigation-sidebar module barrel
 * @module modules/navigation-sidebar/index
 * @description Recursive library tree navigation.
 * @author Typeir
 * @version 1.0.0
 * @since 2026-06-01
 */

export {
  shallowWalk as repositoryShallowWalk,
  walk as repositoryWalk,
} from '@/modules/library/infrastructure/navigation/walk';
export { useIsPathExpanded } from './application/hooks/useIsPathExpanded';
export {
  useSidebarExpansion,
  useSidebarExpansion as useSidebarExpansionActions,
  useSidebarExpansionDispatch,
} from './application/hooks/useSidebarExpansion';
export { useSidebarMenu } from './application/hooks/useSidebarMenu';
export { useSidebarMenuActions } from './application/hooks/useSidebarMenuActions';
export { LIBRARY_SECTION } from './domain/constants';
export { SidebarShell } from './presentation/components/SidebarShell';

export type {
  Item,
  LayoutItem,
  SidebarItemProps,
  SidebarProps,
} from './domain/types';
