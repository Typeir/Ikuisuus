/**
 * @fileoverview Tests that the deprecated page preview path resolver module is an empty shim.
 * @module tests/unit/src/modules/character-builder/presentation/PagePreview/pagePreviewPathResolver.test
 */

import * as pagePreviewPathResolver from '@/modules/character-builder/presentation/PagePreview/pagePreviewPathResolver';
import { describe, expect, it } from 'vitest';

describe('pagePreviewPathResolver', () => {
  it('exports nothing now that POST /api/resolve-preview-path resolves paths', () => {
    expect(Object.keys(pagePreviewPathResolver)).toEqual([]);
  });
});
