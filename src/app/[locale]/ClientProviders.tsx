/**
 * Client-only providers for the app layout.
 *
 * @fileoverview Supplies client-only providers
 * @module app/[locale]/ClientProviders
 * @version 2.1.0
 * @author Typeir
 * @since 2026-01-17
 */

'use client';

import type { Item as SidebarItem } from '@/modules/navigation-sidebar/domain/types';
import { ArkheLink } from '@/lib/components/arkhe/ArkheLink';
import { ARKHE_ICONS } from '@/lib/components/arkhe/arkheIcons';
import { arkheLabels } from '@/lib/components/arkhe/arkheLabels';
import { CharacterSheetProvider } from '@/lib/context/CharacterSheetContext';
import { PersistentUiProvider } from '@/lib/context/PersistentUiContext';
import { ThemeColorSync } from '@/lib/components/viewport/ThemeColorSync';
import { ArkheProvider } from '@arkhe/react';
import { NextIntlClientProvider, type AbstractIntlMessages } from 'next-intl';
import SwrProvider from './SwrProvider';
import ResponsiveLayoutShell from './utils/responsiveLayoutShell';

/**
 * Props for ClientProviders component
 *
 * @interface ClientProvidersProps
 * @property {string} locale - Current locale code (e.g., 'en', 'es', 'fi')
 * @property {SidebarItem[]} tree - Navigation tree structure for sidebar
 * @property {AbstractIntlMessages} messages - Internationalization messages for current locale
 * @property {string[]} initialExpandedPaths - Server-read expanded paths from cookies
 * @property {React.ReactNode} children - Child components to render
 */
interface ClientProvidersProps {
  locale: string;
  tree: SidebarItem[];
  messages: AbstractIntlMessages;
  initialExpandedPaths: string[];
  children: React.ReactNode;
}

/**
 * Composes client-side providers around children.
 *
 * @component
 * @param {ClientProvidersProps} props - Component props
 * @param {string} props.locale - Current locale code (e.g., 'en', 'es', 'fi')
 * @param {SidebarItem[]} props.tree - Navigation tree structure for sidebar
 * @param {AbstractIntlMessages} props.messages - Internationalization messages for current locale
 * @param {string[]} props.initialExpandedPaths - Server-read expanded paths from cookies
 * @param {React.ReactNode} props.children - Child components to render
 * @returns {JSX.Element} Nested provider tree with children
 *
 * @description
 * Nests providers outermost-to-innermost
 */
export default function ClientProviders({
  locale,
  tree,
  messages,
  initialExpandedPaths,
  children,
}: ClientProvidersProps) {
  return (
    <NextIntlClientProvider locale={locale} messages={messages} timeZone='UTC'>
      <ArkheProvider
        locale={locale}
        labels={arkheLabels(messages)}
        link={ArkheLink}
        icons={ARKHE_ICONS}>
        <SwrProvider>
          <PersistentUiProvider initialExpandedPaths={initialExpandedPaths}>
            <ThemeColorSync />
            <CharacterSheetProvider>
              {/* @ts-ignore */}
              <ResponsiveLayoutShell tree={tree}>{children}</ResponsiveLayoutShell>
            </CharacterSheetProvider>
          </PersistentUiProvider>
        </SwrProvider>
      </ArkheProvider>
    </NextIntlClientProvider>
  );
}
