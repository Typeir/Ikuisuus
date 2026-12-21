/**
 * @fileoverview Tests the file listing of the JSDoc nuker.
 *
 * @module tests/unit/scripts/utils/nuke-jsdoc.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-09-06
 */

import { describe, expect, it } from 'vitest';
import { corpusFiles } from '../../../../scripts/utils/nuke-jsdoc.mjs';

describe('corpusFiles', () => {
  it('lists source files and stylesheets', () => {
    expect(corpusFiles(['scripts/utils'])).toContain('scripts/utils/nuke-jsdoc.mjs');
    expect(corpusFiles(['package.json'])).toEqual([]);
  });

  it('drops files the budget exempts', () => {
    expect(corpusFiles(['src/modules/world-sim'])).toEqual([]);
  });
});
