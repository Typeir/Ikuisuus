/**
 * @fileoverview Home link with the site mark at the top of the desktop sidebar.
 *
 * @module app/[locale]/utils/sidebarHomeLink
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import type { JSX } from 'react';
import cn from '../../../lib/utils/classNameMerge';
import frame from './layoutShell.module.scss';
import styles from './responsiveLayoutShell.module.scss';

/**
 * Site mark and two-line library title linking to the home page.
 *
 * @returns {JSX.Element} The home link
 */
export const SidebarHomeLink = (): JSX.Element => {
  const t = useTranslations('layout');

  return (
    <Link href='/' className={cn(frame.homeLink, styles.title)}>
      <div className={frame.brand}>
        <span
          role='img'
          aria-label={t('libraryTitle')}
          className={cn('logo', frame.brandLogo, styles.siteLogo)}
        />
        <p className={cn(frame.brandTitle, styles.title)}>
          <span className={frame.brandSmall}>{t('libraryTitleSmall')}</span>
          <br />
          {t('libraryTitleLarge')}
        </p>
      </div>
    </Link>
  );
};
