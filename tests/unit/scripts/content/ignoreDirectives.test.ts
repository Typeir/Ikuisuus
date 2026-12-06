/**
 * @fileoverview Tests that `paw:gate:` directives are read the way PAW reads them.
 *
 * @module tests/unit/scripts/content/ignoreDirectives.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { describe, expect, it } from 'vitest';
import {
  isIgnored,
  parseIgnoreDirectives,
} from '../../../../.github/scripts/ignoreDirectives';

/**
 * Tells whether a file ignores an `any-type` finding of the antipatterns gate.
 *
 * @param {string} content - File content
 * @param {number} [line] - Line of the finding
 * @returns {boolean} True when a directive covers it
 */
function ignoresAny(content: string, line = 2): boolean {
  return isIgnored(parseIgnoreDirectives(content), 'antipatterns', {
    rule: 'any-type',
    line,
  });
}

describe('ignore directives', () => {
  it.each([
    '/* paw:gate:antipatterns ignore */',
    '/* paw:gate:antipatterns:any-type ignore */',
    '/* paw:gate:Anti-Patterns:Any-Type ignore */',
    '/* paw:gate:* ignore */',
    '{/* paw:gate:antipatterns:any-type ignore */}',
    '<!-- paw:gate:antipatterns:any-type ignore -->',
  ])('covers the whole file with %s', (directive) => {
    expect(ignoresAny(directive, 2)).toBe(true);
    expect(ignoresAny(directive, 90)).toBe(true);
  });

  it('covers one line with ignore-nextline', () => {
    const directive = '/* paw:gate:antipatterns:any-type ignore-nextline */';
    expect(ignoresAny(directive, 1)).toBe(false);
    expect(ignoresAny(directive, 2)).toBe(true);
    expect(ignoresAny(directive, 3)).toBe(false);
  });

  it.each([
    '/* paw:gate:antipatterns:force-cast ignore */',
    '/* paw:gate:jsdoc-quality ignore */',
    '/* any-type ignore */',
    '/* health:check-ignore-file any-type */',
    '// paw:gate:antipatterns ignore',
    '/* paw:gate:antipatterns ignore because */',
  ])('is not covered by %s', (directive) => {
    expect(ignoresAny(directive)).toBe(false);
  });
});
