/**
 * @fileoverview Unit tests for the every-item table helpers.
 *
 * @module tests/unit/src/modules/labs-economy/domain/lib/items.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import {
  countLabel,
  rowMatches,
  searchText,
  slugify,
} from '@/modules/labs-economy/domain/lib/items';

describe('searchText', () => {
  it('joins the fields in lower case with blanks for missing ones', () => {
    expect(searchText({ name: 'Ale', group: 'Food' })).toBe('ale food    ');
    expect(
      searchText({
        name: 'Ale',
        group: 'Food',
        trade: 'Brewing',
        makers: 'Cooking',
        how: 'X',
        note: 'N',
      }),
    ).toBe('ale food brewing cooking x n');
  });
});

describe('rowMatches', () => {
  const row = { text: 'ale food brewing', row: 'Food', status: 'kept' };
  it('matches text and every non-empty filter', () => {
    expect(rowMatches(row, '', {})).toBe(true);
    expect(rowMatches(row, ' BREW ', { row: 'Food', status: '' })).toBe(true);
    expect(rowMatches(row, 'wine', {})).toBe(false);
    expect(rowMatches(row, '', { status: 'new' })).toBe(false);
    expect(rowMatches({}, 'x', {})).toBe(false);
  });
});

describe('countLabel', () => {
  it('picks the noun by count', () => {
    expect(countLabel(1, 'row', 'rows')).toBe('1 row');
    expect(countLabel(3, 'row', 'rows')).toBe('3 rows');
  });
});

describe('slugify', () => {
  it('drops apostrophes and joins words with dashes', () => {
    expect(slugify("Tinker's Tools")).toBe('tinkers-tools');
    expect(slugify(' Leather-working ')).toBe('leather-working');
  });
});
