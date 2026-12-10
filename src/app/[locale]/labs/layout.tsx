/**
 * @fileoverview Segment guard for the `/[locale]/labs` route family.
 * @description Renders labs pages for a signed-in admin only, on every request.
 *
 * @module app/[locale]/labs/layout
 * @version 2.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { LogoutButton } from '@/lib/auth/client/LogoutButton';
import { requireLabsAdmin } from '@/lib/auth/requireAdmin';
import { labsTree } from '@/modules/labs/domain/labsTree';
import { listLabPages } from '@/modules/labs/infrastructure/labsContent';
import { LabsTree } from '@/modules/labs/presentation/navigation/LabsTree';
import type { Metadata } from 'next';

/**
 * Keeps labs pages out of search indexes.
 *
 * @type {Metadata}
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/**
 * Renders the segment per request so the session cookie is read.
 *
 * @type {string}
 */
export const dynamic = 'force-dynamic';

/**
 * Props for the labs segment layout.
 *
 * @property {React.ReactNode} children - Labs page content
 * @property {Promise<{ locale: string }>} params - Route params
 */
interface LabsLayoutProps {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

/**
 * Labs segment layout.
 *
 * @param {LabsLayoutProps} props - Layout props
 * @returns {Promise<React.ReactElement>} The children under a logout control, with the labs tree sent to the shell's slot
 */
export default async function LabsLayout({
  children,
  params,
}: LabsLayoutProps): Promise<React.ReactElement> {
  const { locale } = await params;
  await requireLabsAdmin(locale);

  return (
    <>
      <LogoutButton locale={locale} />
      <LabsTree items={labsTree(listLabPages())} />
      {children}
    </>
  );
}
