/**
 * @fileoverview Unit tests for the home route entry.
 *
 * @module tests/unit/src/app/[locale]/page.test
 * @version 2.0.0
 * @author Typeir
 * @since 2026-01-17
 */

import { describe, expect, it } from 'vitest';
import HomePage from '@/app/[locale]/HomePage';
import Page, { dynamic } from '@/app/[locale]/page';

describe('page', () => {
  it('serves the client home page statically', () => {
    expect(Page).toBe(HomePage);
    expect(dynamic).toBe('force-static');
  });
});
