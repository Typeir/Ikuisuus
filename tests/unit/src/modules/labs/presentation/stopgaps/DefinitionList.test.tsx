/**
 * @fileoverview Unit tests for the stopgap definition list.
 *
 * @module tests/unit/src/modules/labs/presentation/stopgaps/DefinitionList.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen } from '@testing-library/react';
import { DefinitionList } from '@/modules/labs/presentation/stopgaps/DefinitionList';

describe('DefinitionList', () => {
  it('wraps terms and descriptions in a dl', () => {
    render(
      <DefinitionList>
        <dt>Term</dt>
        <dd>Value</dd>
      </DefinitionList>,
    );
    expect(screen.getByText('Term').parentElement?.tagName).toBe('DL');
  });
});
