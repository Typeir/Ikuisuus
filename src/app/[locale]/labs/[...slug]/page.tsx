/**
 * @fileoverview Labs page at /[locale]/labs/[...slug].
 * @description Renders the MDX file of the route from the labs folder, for an admin only.
 *
 * @module app/[locale]/labs/[...slug]/page
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 *
 * @example
 * ```
 * Route: /en/labs/economy/trades/alchemy
 * File:  src/labs/economy/trades/alchemy.mdx
 * ```
 */

import { requireLabsAdmin } from '@/lib/auth/requireAdmin';
import { compileLabPage } from '@/modules/labs/application/compileLabPage';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

/**
 * Props for a labs page.
 *
 * @property {Promise<{ locale: string; slug: string[] }>} params - Route params
 */
interface LabPageProps {
  params: Promise<{ locale: string; slug: string[] }>;
}

/**
 * Page metadata, read only after the admin guard passes.
 *
 * @param {LabPageProps} props - Page props
 * @returns {Promise<Metadata>} The page title
 */
export async function generateMetadata({
  params,
}: LabPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  await requireLabsAdmin(locale, ['labs', ...slug].join('/'));
  const page = await compileLabPage(slug, locale);

  return { title: `${page?.title ?? 'Labs'} | Library of Ikuisuus` };
}

/**
 * Labs page.
 *
 * @param {LabPageProps} props - Page props
 * @returns {Promise<React.ReactElement>} The compiled MDX
 */
export default async function LabPage({
  params,
}: LabPageProps): Promise<React.ReactElement> {
  const { locale, slug } = await params;
  await requireLabsAdmin(locale, ['labs', ...slug].join('/'));

  const page = await compileLabPage(slug, locale);
  if (!page) notFound();

  return (
    <article className='prose' data-testid='lab-page'>
      {page.content}
    </article>
  );
}
