/**
 * @fileoverview Link renderer handed to Arkhé, backed by the lazy-prefetch link.
 * @module lib/components/arkhe/ArkheLink
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

'use client';

import { LazyPrefetchLink } from '@/lib/components/lazyPrefetchLink/LazyPrefetchLink';
import type { AnchorHTMLAttributes, JSX } from 'react';

/**
 * Renders Arkhé's anchor attributes through `LazyPrefetchLink`, or a plain anchor when no address is given.
 *
 * @component
 * @param {AnchorHTMLAttributes<HTMLAnchorElement>} props - Anchor attributes from an Arkhé component.
 * @param {string} [props.href] - Destination address.
 * @returns {JSX.Element} The link.
 */
export const ArkheLink = ({
  href,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement>): JSX.Element =>
  href === undefined ? (
    <a {...rest} />
  ) : (
    <LazyPrefetchLink href={href} {...rest} />
  );
