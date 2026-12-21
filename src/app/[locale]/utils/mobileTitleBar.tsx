/**
 * Mobile Title Bar
 *
 * @fileoverview Fixed title bar shown below `lg`
 *
 * @module app/[locale]/utils/mobileTitleBar
 * @version 1.0.0
 * @author Typeir
 * @since 2026-08-29
 */

'use client';

import btn from '@/styles/buttons.module.scss';
import Icon from '@/lib/components/icon/icon';
import themeToggleStyles from '@/lib/components/themeToggle/themeToggle.module.scss';
import { SelectedCharacterBadge } from '@/modules/character-builder/presentation/SelectedCharacter/selectedCharacterBadge';
import { SearchBar } from '@/modules/search/presentation/SearchBar/SearchBar';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import type { JSX, ReactNode } from 'react';
import cn from '../../../lib/utils/classNameMerge';
import frame from './layoutShell.module.scss';
import styles from './responsiveLayoutShell.module.scss';

/**
 * Props for MobileTitleBar.
 *
 * @interface MobileTitleBarProps
 * @property {boolean} open - Whether the sidebar menu is open
 * @property {() => void} onToggle - Toggles the sidebar menu
 * @property {() => void} onNavigate - Closes the menu after a search navigation
 * @property {ReactNode} controls - Icon-slot controls rendered between the logo and the search bar
 */
export interface MobileTitleBarProps {
  open: boolean;
  onToggle: () => void;
  onNavigate: () => void;
  controls: ReactNode;
}

/**
 * Fixed mobile title bar
 *
 * @param {MobileTitleBarProps} props - Component props
 * @returns {JSX.Element} The title bar
 */
export function MobileTitleBar({
  open,
  onToggle,
  onNavigate,
  controls,
}: MobileTitleBarProps): JSX.Element {
  const t = useTranslations('layout');

  return (
    <div
      className={cn(
        'mobile-title-bar',
        'solid',
        styles.mobileTitleBar,
        frame.titleBar,
        styles.titleBarGutter,
      )}
    >
      <Link
        href='/'
        className={styles.headerIconSlot}
        aria-label={t('libraryTitle')}
      >
        <span
          aria-hidden='true'
          className={cn(frame.titleBarLogo, styles.siteLogo)}
        />
      </Link>
      {controls}
      <div className={cn(frame.titleBarSearch, styles.headerSearchSlot)}>
        <SearchBar onNavigate={onNavigate} />
      </div>
      <div className={styles.headerIconSlot}>
        <SelectedCharacterBadge dropDirection='down' deselectSide='start' />
      </div>
      <button
        onClick={onToggle}
        className={cn(
          btn.tertiary,
          themeToggleStyles.themeToggle,
          styles.headerIconSlot,
        )}
        aria-label={t('toggleSidebar')}
      >
        <Icon
          type='hamburger'
          className={cn(
            styles.hamburger,
            open && styles.isOpen,
            frame.hamburgerIcon,
          )}
          aria-hidden='true'
        />
      </button>
    </div>
  );
}
