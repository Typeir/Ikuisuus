/**
 * @fileoverview Module for src/i18n/routing.ts
 * @module src/i18n/routing
 * @author Typeir
 * @version 1.0.0
 * @since 2026-01-17
 */
import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from '@/lib/constants/locales';
import { defineRouting } from 'next-intl/routing';

/** Locales next-intl routes. */
export const routing = defineRouting({
  /** All supported locales */
  locales: [...SUPPORTED_LOCALES],

  /** Fallback when no locale matches */
  defaultLocale: DEFAULT_LOCALE,
});
