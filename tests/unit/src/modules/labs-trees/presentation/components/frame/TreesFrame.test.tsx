/**
 * @fileoverview TreesFrame tests
 * @description Checks the body, the footer and that the frame draws no navigation of its own.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/frame/TreesFrame
 * @version 2.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { TreesFrame } from '@/modules/labs-trees/presentation/components/frame/TreesFrame';

describe('TreesFrame', () => {
  it('renders the body and the snapshot footer', () => {
    const { container } = render(
      <TreesFrame>
        <p>Body</p>
      </TreesFrame>,
    );
    expect(screen.getByText('Body')).toBeTruthy();
    expect(container.querySelector('footer')?.textContent).toMatch(
      /^Built from the Ikuisuus content repo/,
    );
  });

  it('draws no navigation, since the labs tree lists the pages', () => {
    const { container } = render(<TreesFrame />);
    expect(container.querySelector('nav')).toBeNull();
    expect(container.querySelector('a')).toBeNull();
  });
});
