/**
 * @fileoverview Renders a static navigation tree as the Suspense fallback and lazily loads the client sidebar.
 * @module modules/navigation-sidebar/presentation/components/SidebarShell
 * @author Typeir
 * @version 2.0.0
 * @since 2026-06-01
 */

'use client';

import Icon from '@/lib/components/icon/icon';
import { LazyPrefetchLink } from '@/lib/components/lazyPrefetchLink';
import { isIndexRoute } from '@/lib/constants/content';
import {
  usePersistentUiDispatch,
  useSidebarMenuActions,
} from '@/lib/context/PersistentUiContext';
import { PERSISTED_UI_ACTION_TYPES } from '@/lib/types/persistentUiState';
import { cn } from '@/lib/utils/classNameMerge';
import type {
  Item,
  LayoutItem,
} from '@/modules/navigation-sidebar/domain/types';
import { useNavigationTree } from '@/modules/navigation-sidebar/application/hooks/useNavigationTree';
import { LIBRARY_SECTION } from '@/modules/navigation-sidebar/domain/constants';
import { calculateHeights } from '@/modules/navigation-sidebar/infrastructure/tree-walk/calculateHeights';
import dynamic from 'next/dynamic';
import { useParams, usePathname } from 'next/navigation';
import type { JSX } from 'react';
import { useEffect, useMemo } from 'react';
import styles from './sidebar.module.scss';
import { SidebarSectionProvider, useSidebarSection } from './SidebarSection';
import { stripContentSuffix } from '@/lib/constants/content';
import { useMounted } from '@/lib/hooks/useMounted';

const SidebarClient = dynamic(
  () => import('./SidebarClient').then((mod) => ({ default: mod.default })),
  { ssr: false },
);

/**
 * Props for SidebarShell.
 *
 * @interface SidebarShellProps
 * @property {Item[]} items - Root navigation items to render
 * @property {() => void} [onNavigate] - Callback when a navigation link is clicked.
 * @property {boolean} [collapseSiblings=false] - If true, opening one folder collapses siblings
 * @property {string} [section='library'] - Route segment after the locale that the items link into
 */
interface SidebarShellProps {
  items: Item[];
  onNavigate?: () => void;
  collapseSiblings?: boolean;
  section?: string;
}

/**
 * Props for the internal static tree renderer.
 *
 * @interface StaticTreeProps
 * @property {LayoutItem[]} items - Layout-annotated navigation items
 * @property {() => void} [onNavigate] - Navigation callback
 * @property {boolean} [collapseSiblings=false] - Sibling-collapse flag
 * @property {string} locale - Active locale for href construction
 * @property {(path: string) => boolean} isExpanded - Returns true when a path is in the pre-expanded set
 */
interface StaticTreeProps {
  items: LayoutItem[];
  onNavigate?: () => void;
  collapseSiblings?: boolean;
  locale: string;
  isExpanded: (path: string) => boolean;
}

/**
 * Props for the internal static item renderer.
 *
 * @interface StaticItemProps
 * @property {LayoutItem} item - The navigation item to render
 * @property {() => void} [onNavigate] - Navigation callback
 * @property {boolean} collapseSiblings - Sibling-collapse flag passed down
 * @property {string} locale - Active locale for href construction
 * @property {(path: string) => boolean} isExpanded - Returns true when a path is in the pre-expanded set
 */
interface StaticItemProps {
  item: LayoutItem;
  onNavigate?: () => void;
  collapseSiblings: boolean;
  locale: string;
  isExpanded: (path: string) => boolean;
}

/**
 * Renders a single static sidebar entry without expansion state.
 *
 * @component
 * @param {StaticItemProps} props - Component props.
 * @param {LayoutItem} props.item - The navigation item to render.
 * @param {() => void} [props.onNavigate] - Optional navigation callback.
 * @param {boolean} props.collapseSiblings - Sibling-collapse flag passed down.
 * @param {string} props.locale - Active locale for href construction.
 * @param {(path: string) => boolean} props.isExpanded - Returns true when a path is pre-expanded.
 * @returns {JSX.Element | null} The rendered sidebar item.
 */
function StaticItem({
  item,
  onNavigate,
  collapseSiblings,
  locale,
  isExpanded,
}: StaticItemProps): JSX.Element | null {
  const section = useSidebarSection();
  const open = isExpanded(item.path);
  const index = item?.children?.findIndex((child) =>
    isIndexRoute(item.path, child.path),
  );

  if (item.children) {
    const hasIndex = index !== undefined && index !== -1;
    const folderChildren = hasIndex
      ? (() => {
          const c = [...(item.children as LayoutItem[])];
          c.splice(index as number, 1);
          return { items: c, mainPath: item.path };
        })()
      : { items: item.children as LayoutItem[], mainPath: null };

    const labelEl = (
      <div className={cn(styles.label, open && styles.open)}>
        <p>{item.name}</p>
        <Icon type='arrow' className={cn(styles.arrow, open && styles.open)} />
      </div>
    );

    return (
      <li className={cn(styles.accordion, open && styles.open)}>
        {hasIndex ? (
          <LazyPrefetchLink
            href={`/${locale}/${section}/${folderChildren.mainPath}`}
            onClick={() => onNavigate?.()}
            title={item.name}
            className={styles['link-item']}>
            {labelEl}
          </LazyPrefetchLink>
        ) : (
          labelEl
        )}
        <div
          className={cn(styles.content, open && styles.expanded)}
          style={{
            ['--expanded-height' as string]: `${item.expandedHeight}px`,
          }}>
          <SidebarStaticTree
            items={folderChildren.items}
            onNavigate={onNavigate}
            collapseSiblings={collapseSiblings}
            locale={locale}
            isExpanded={isExpanded}
          />
        </div>
      </li>
    );
  }

  return (
    <li className={styles.leaf}>
      <LazyPrefetchLink
        href={`/${locale}/${section}/${item.path}`}
        onClick={onNavigate}
        title={item.name}
        className={styles['link-item']}>
        {item.name}
      </LazyPrefetchLink>
    </li>
  );
}

/**
 * Renders the navigation tree in static (non-interactive) form.
 *
 * @component
 * @param {StaticTreeProps} props - Component props.
 * @param {LayoutItem[]} props.items - Layout-annotated navigation items.
 * @param {() => void} [props.onNavigate] - Navigation callback.
 * @param {boolean} [props.collapseSiblings=false] - Sibling-collapse flag.
 * @param {string} props.locale - Active locale for href construction.
 * @param {(path: string) => boolean} props.isExpanded - Returns true when a path is pre-expanded.
 * @returns {JSX.Element} Static navigation list.
 */
function SidebarStaticTree({
  items,
  onNavigate,
  collapseSiblings = false,
  locale,
  isExpanded,
}: StaticTreeProps): JSX.Element {
  return (
    <ul className={styles.tree}>
      {items.map((item) => (
        <StaticItem
          key={item.path}
          item={item}
          onNavigate={onNavigate}
          collapseSiblings={collapseSiblings}
          locale={locale}
          isExpanded={isExpanded}
        />
      ))}
    </ul>
  );
}

/**
 * Derives expanded sidebar paths from a pathname string.
 *
 * @param {string} pathname - Current route pathname
 * @param {string} section - Route segment after the locale that the tree links into
 * @returns {Set<string>} Set of path strings that should be expanded
 */
function expandedPathsFromPathname(
  pathname: string,
  section: string,
): Set<string> {
  const [, , at, ...rest] = pathname.split('/');
  if (at !== section || !rest[0]) return new Set();
  const segments = stripContentSuffix(rest.join('/')).split('/');
  const paths = new Set<string>();
  for (let i = 0; i < segments.length; i++) {
    paths.add(segments.slice(0, i + 1).join('/'));
  }
  return paths;
}

/**
 * Sidebar shell that renders a static navigation tree as the Suspense fallback
 * and lazily loads the interactive client sidebar.
 *
 * @component
 * @param {SidebarShellProps} props - Component props.
 * @param {Item[]} props.items - Root navigation items.
 * @param {() => void} [props.onNavigate] - Callback when a link is clicked.
 * @param {boolean} [props.collapseSiblings=false] - If true, opening one folder collapses siblings.
 * @param {string} [props.section='library'] - Route segment after the locale that the items link into.
 * @returns {JSX.Element} The sidebar with deferred interactive layer.
 */
export function SidebarShell({
  items,
  onNavigate,
  collapseSiblings = false,
  section = LIBRARY_SECTION,
}: SidebarShellProps): JSX.Element {
  const params = useParams();
  const locale = (params?.locale as string) ?? 'en';
  const pathname = usePathname() ?? '';
  const layoutItems = useMemo(() => calculateHeights(items ?? []), [items]);
  const tree = useNavigationTree(items, locale, section === LIBRARY_SECTION);
  const { close: closeSidebar } = useSidebarMenuActions();
  const dispatch = usePersistentUiDispatch();
  const expandedPaths = useMemo(
    () => expandedPathsFromPathname(pathname, section),
    [pathname, section],
  );
  const isExpanded = useMemo(
    () => (path: string) => expandedPaths.has(path),
    [expandedPaths],
  );
  const mounted = useMounted();
  const handleNavigate = onNavigate ?? closeSidebar;

  useEffect(() => {
    for (const path of expandedPaths) {
      dispatch({
        type: PERSISTED_UI_ACTION_TYPES.SET_SIDEBAR_EXPANSION,
        payload: { path, expanded: true },
      });
    }
  }, [expandedPaths, dispatch]);

  if (!mounted) {
    return (
      <SidebarSectionProvider value={section}>
        <SidebarStaticTree
          items={layoutItems}
          onNavigate={handleNavigate}
          collapseSiblings={collapseSiblings}
          locale={locale}
          isExpanded={isExpanded}
        />
      </SidebarSectionProvider>
    );
  }

  return (
    <SidebarSectionProvider value={section}>
      <SidebarClient
        key={tree.id}
        items={tree.items}
        onNavigate={handleNavigate}
        collapseSiblings={collapseSiblings}
      />
    </SidebarSectionProvider>
  );
}
