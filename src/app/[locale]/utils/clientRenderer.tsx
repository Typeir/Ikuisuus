/**
 * @fileoverview Module for src/app/[locale]/utils/clientRenderer.tsx
 * @module src/app/[locale]/utils/clientRenderer
 * @author Typeir
 * @version 1.0.0
 * @since 2026-01-17
 */
'use client';

import { mdxComponents } from '@/modules/library/presentation';
import { MDXProvider } from '@mdx-js/react';
import { useEffect, useState } from 'react';

/**
 * Props for MDX dynamic client rendering.
 * @param {string} locale - Current locale
 * @param {string} slug - Path to the .mdx file relative to /content
 */
type Props = {
  locale: string;
  slug: string;
};

/**
 * Loads an MDX page in the browser and renders it.
 *
 * @param {Props} props - Component props
 * @param {string} props.locale - Current locale
 * @param {string} props.slug - Path below the locale folder, without extension
 * @returns {JSX.Element | null} The page, or null until it has loaded
 */
export default function ClientRenderer({ locale, slug }: Props) {
  const [Component, setComponent] = useState<React.ComponentType | null>(null);

  useEffect(() => {
    const load = async () => {
      const mod = await import(`@content/${locale}/${slug}.mdx`);
      setComponent(() => mod.default);
    };
    load();
  }, [locale, slug]);

  if (!Component) return null;

  return (
    <MDXProvider components={mdxComponents}>
      <Component />
    </MDXProvider>
  );
}
