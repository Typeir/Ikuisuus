/**
 * @fileoverview Tests for the Draft component.
 * @module tests/unit/src/modules/library/presentation/components/Draft/Draft.test
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-25
 */

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import components from '@/modules/library/presentation/components';
import DefaultDraft, { Draft } from '@/modules/library/presentation/components/Draft';

describe('Draft', () => {
  it('renders the text and names its source', () => {
    render(<Draft source='states-rework-brief §3'>Slowed (N) takes N action points.</Draft>);

    const text = screen.getByText('Slowed (N) takes N action points.');

    expect(text).toHaveAttribute('data-draft-source', 'states-rework-brief §3');
    expect(text).toHaveAttribute('title', 'states-rework-brief §3');
  });

  it('wraps block children', () => {
    render(
      <Draft source='R251'>
        <p>Burning ends with water.</p>
      </Draft>,
    );

    expect(screen.getByText('Burning ends with water.').parentElement).toHaveAttribute(
      'data-draft-source',
      'R251',
    );
  });

  it('is the default export and a registered MDX component', () => {
    expect(DefaultDraft).toBe(Draft);
    expect(components.Draft).toBe(Draft);
  });
});
