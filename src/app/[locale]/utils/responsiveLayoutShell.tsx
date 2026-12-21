/**
 * Responsive Layout Shell Component
 *
 * @fileoverview Provides a 3-region sidebar layout
 *
 * @module app/[locale]/utils/responsiveLayoutShell
 * @version 1.1.0
 * @author Typeir
 * @since 2026-01-17
 *
 * @description
 * Sidebar open/close state persists via PersistentUiContext.
 */

'use client';

import btn from '@/styles/buttons.module.scss';
import { EmbedLinkBridge, isEmbedPathname } from '@/lib/embed';
import FlashlightLayer from '@/lib/components/flashlight/FlashlightLayer';
import { PreferencesModal } from '@/lib/components/preferences/PreferencesModal';
import { ThemeToggleButton } from '@/lib/components/themeToggle/ThemeToggleButton';
import themeToggleStyles from '@/lib/components/themeToggle/themeToggle.module.scss';
import { NotificationProvider } from '@/lib/components/ui';
import {
  useSidebarMenuActions,
  useSidebarMenuState,
} from '@/lib/context/PersistentUiContext';
import { SelectedCharacterBadge } from '@/modules/character-builder/presentation/SelectedCharacter/selectedCharacterBadge';
import { LABS_TREE_SLOT_ID } from '@/modules/labs/domain/labsTree';
import { SidebarShell } from '@/modules/navigation-sidebar';
import { SearchBar } from '@/modules/search/presentation/SearchBar/SearchBar';
import {
  ToolsMenu,
  useToolRegistry,
  type ToolMenuItem,
} from '@/modules/tools-menu';
import { FlaskRound, SlidersHorizontal, Wrench } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter } from 'next/navigation';
import type { CSSProperties, JSX } from 'react';
import { useState } from 'react';
import cn from '../../../lib/utils/classNameMerge';
import frame from './layoutShell.module.scss';
import { MobileTitleBar } from './mobileTitleBar';
import styles from './responsiveLayoutShell.module.scss';
import { SidebarHomeLink } from './sidebarHomeLink';
import { useThemeChangedEvent } from './useThemeChangedEvent';

/**
 * Sidebar navigation item with optional nested children.
 *
 * @typedef {Object} Item
 * @property {string} name - Display name
 * @property {string} path - URL path segment
 * @property {Item[]} [children] - Nested child items
 */
type Item = {
  name: string;
  path: string;
  children?: Item[];
};

/** Style of the scrolling sidebar body. */
const SCROLL_BODY_STYLE: CSSProperties = {
  flex: 1,
  minHeight: 0,
  overflowY: 'auto',
  overscrollBehavior: 'contain',
  scrollbarGutter: 'stable',
};

/**
 * Returns true for a pathname inside the labs segment.
 *
 * @param {string} pathname - Current route pathname
 * @returns {boolean} True for `/{locale}/labs` and every route below it
 */
export function isLabsPathname(pathname: string): boolean {
  return /^\/[^/]+\/labs(\/|$)/.test(pathname);
}

/**
 * Responsive layout shell wrapping the application content.
 *
 * @remarks Below `lg` the mobile bar carries the logo, theme toggle, search and
 * character badge instead of the sidebar.
 * @remarks The scrim behind the open mobile menu stays mounted so that it fades
 * in and out.
 * @remarks Keep `min-width: 0` on main, or a wide scroller inside it widens
 * the page.
 * @remarks Labs routes add the navigation aside mirrored to the right; below
 * `lg` both share the one open state and the potion button picks which shows.
 *
 * @param {Object} props - Component props
 * @param {React.ReactNode} props.children - The main content to render
 * @param {Item[]} props.tree - Navigation tree items for sidebar
 * @returns {JSX.Element} The rendered layout with sidebar and main content
 */
function BaseResponsiveLayoutShell({
  children,
  tree,
}: {
  children: React.ReactNode;
  tree: Item[];
}): JSX.Element {
  const { isOpen: open } = useSidebarMenuState();
  const { toggle: toggleSidebar, close: closeSidebar } =
    useSidebarMenuActions();
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [labsView, setLabsView] = useState(false);
  const t = useTranslations('layout');
  const tPreferences = useTranslations('preferences');
  const router = useRouter();
  const toolItems = useToolRegistry();

  const pathname = usePathname();
  const isEmbed = isEmbedPathname(pathname ?? '');
  const isLabs = isLabsPathname(pathname ?? '');
  const showLabs = isLabs && labsView;

  useThemeChangedEvent();

  /**
   * In embed mode, render only the bare page content — no sidebar
   */
  if (isEmbed) {
    return (
      <div className={styles.embedShell} data-embed>
        <EmbedLinkBridge />
        <main className={styles.embedContent}>{children}</main>
      </div>
    );
  }

  const handleToolSelect = (tool: ToolMenuItem) => {
    closeSidebar();
    router.push(tool.href);
  };

  /** Theme toggle — rendered in the mobile bar and the desktop sidebar. */
  const themeToggle = (extraClassName?: string) => (
    <ThemeToggleButton className={extraClassName} />
  );

  /** Preferences launcher — sits beside the theme toggle in both bars. */
  const preferencesButton = (extraClassName?: string) => (
    <button
      onClick={() => setPreferencesOpen(true)}
      className={cn(
        btn.tertiary,
        themeToggleStyles.themeToggle,
        extraClassName,
      )}
      aria-label={tPreferences('open')}>
      <SlidersHorizontal size={16} aria-hidden='true' />
    </button>
  );

  return (
    <NotificationProvider position='top-right'>
      <FlashlightLayer />
      <PreferencesModal
        isOpen={preferencesOpen}
        onClose={() => setPreferencesOpen(false)}
      />
      <div className={cn('sidebar-container', frame.shell)}>
        <MobileTitleBar
          open={open}
          onToggle={toggleSidebar}
          onNavigate={closeSidebar}
          controls={
            <>
              {themeToggle(styles.headerIconSlot)}
              {preferencesButton(styles.headerIconSlot)}
            </>
          }
        />

        <button
          type='button'
          onClick={closeSidebar}
          tabIndex={open ? 0 : -1}
          aria-hidden={!open}
          aria-label={t('closeSidebar')}
          className={cn(
            styles.scrim,
            frame.mobileOnly,
            open && styles.isOpen,
          )}
        />

        <aside
          className={cn(
            styles.mobileMenu,
            open && !showLabs && styles.isOpen,
            frame.aside,
            frame.asideNav,
            styles.asideShift,
            'solid',
          )}
          style={{ display: 'flex', flexDirection: 'column' }}>
          <div
            className={cn('sidebar-header', frame.sidebarHeader)}
            style={{ flexShrink: 0 }}>
            <div className={cn(frame.headerBar, styles.headerRow)}>
              <SidebarHomeLink />
              <div className={styles.headerControls}>
                {themeToggle()}
                {preferencesButton()}
              </div>
            </div>
          </div>

          <div
            className={cn('sidebar-search', frame.sidebarSearch)}
            style={{ flexShrink: 0 }}>
            <SearchBar onNavigate={closeSidebar} />
          </div>

          <div
            className={cn('sidebar-body', frame.sidebarBody)}
            style={SCROLL_BODY_STYLE}>
            <SidebarShell
              onNavigate={closeSidebar}
              items={tree}
              collapseSiblings={true}
            />
          </div>

          <div
            className={cn('sidebar-footer', frame.sidebarFooter)}
            style={{ flexShrink: 0 }}>
            <div className={styles.footerRow}>
              <div className={styles.footerTools}>
                <ToolsMenu
                  items={toolItems}
                  onSelect={handleToolSelect}
                  trigger={
                    <>
                      <Wrench size={18} aria-hidden='true' />
                      <span className={frame.toolsLabel}>
                        {t('tools.label')}
                      </span>
                    </>
                  }
                />
              </div>
              <div className={frame.desktopOnly}>
                <SelectedCharacterBadge />
              </div>
            </div>
          </div>
        </aside>

        <main className={cn(frame.main, styles.mainContent)}>
          {children}
        </main>

        {isLabs && (
          <>
            <aside
              aria-label={t('labsSidebar.label')}
              data-testid='labs-sidebar'
              className={cn(
                styles.mobileMenu,
                styles.mirrored,
                showLabs && open && styles.isOpen,
                frame.aside,
                frame.asideLabs,
                styles.asideShift,
                styles.asideShiftLabs,
                'solid',
              )}
              style={{ display: 'flex', flexDirection: 'column' }}>
              <div
                id={LABS_TREE_SLOT_ID}
                className={cn('sidebar-body', frame.sidebarBody)}
                style={SCROLL_BODY_STYLE}
              />
            </aside>

            <div className={frame.mobileOnly}>
              <button
                type='button'
                onClick={() => setLabsView((current) => !current)}
                tabIndex={open ? 0 : -1}
                aria-hidden={!open}
                aria-pressed={showLabs}
                aria-label={t(
                  showLabs
                    ? 'labsSidebar.showNavigation'
                    : 'labsSidebar.showLabs',
                )}
                className={cn(
                  btn.tertiary,
                  themeToggleStyles.themeToggle,
                  styles.labsSwitch,
                  open && styles.isOpen,
                )}>
                <FlaskRound size={16} aria-hidden='true' />
              </button>
            </div>
          </>
        )}
      </div>
    </NotificationProvider>
  );
}

export default BaseResponsiveLayoutShell;
