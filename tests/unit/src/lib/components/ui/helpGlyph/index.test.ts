/**
 * @fileoverview HelpGlyph barrel re-export test
 * @module tests/unit/src/lib/components/ui/helpGlyph/index.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-08-30
 */

import { HelpGlyph } from '@/lib/components/ui/helpGlyph';
import { describe, expect, it } from 'vitest';

describe('helpGlyph barrel exports', () => {
  it('exports HelpGlyph', () => {
    expect(HelpGlyph).toBeTypeOf('function');
  });
});
