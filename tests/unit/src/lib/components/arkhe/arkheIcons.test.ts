/**
 * @fileoverview Tests for the icon set handed to Arkhé.
 * @module tests/unit/src/lib/components/arkhe/arkheIcons
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import {
  ARKHE_ICONS,
  lucideIconSet,
  lucideName,
} from '@/lib/components/arkhe/arkheIcons';
import arrow from '@/lib/components/icon/icons/arrow.svg';
import hamburger from '@/lib/components/icon/icons/hamburger.svg';
import { LUCIDE_ICONS } from '@arkhe/react';
import { ArrowDownToLine, Heading1, Trash2, X } from 'lucide-react';

describe('lucideName', () => {
  it('should hyphenate PascalCase words', () => {
    expect(lucideName('ArrowDownToLine')).toBe('arrow-down-to-line');
  });

  it('should hyphenate a trailing number', () => {
    expect(lucideName('Trash2')).toBe('trash-2');
  });

  it('should lower-case a single word', () => {
    expect(lucideName('X')).toBe('x');
  });
});

describe('lucideIconSet', () => {
  it('should key each component by its Lucide name', () => {
    const set = lucideIconSet({ ArrowDownToLine, Heading1, Trash2 });
    expect(set).toEqual({
      'arrow-down-to-line': ArrowDownToLine,
      'heading-1': Heading1,
      'trash-2': Trash2,
    });
  });

  it('should return an empty set for no icons', () => {
    expect(lucideIconSet({})).toEqual({});
  });
});

describe('ARKHE_ICONS', () => {
  it('should hold every icon of Arkhé own Lucide map', () => {
    for (const [name, icon] of Object.entries(LUCIDE_ICONS)) {
      expect(ARKHE_ICONS[name]).toBe(icon);
    }
    expect(ARKHE_ICONS.x).toBe(X);
  });

  it('should add the SVGR arrow and hamburger icons', () => {
    expect(ARKHE_ICONS.arrow).toBe(arrow);
    expect(ARKHE_ICONS.hamburger).toBe(hamburger);
  });
});
