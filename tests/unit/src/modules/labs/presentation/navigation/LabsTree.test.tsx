/**
 * @fileoverview Unit tests for the labs navigation tree portal.
 *
 * @module tests/unit/src/modules/labs/presentation/navigation/LabsTree.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-10
 */

import { LABS_TREE_SLOT_ID } from '@/modules/labs/domain/labsTree';
import { LabsTree } from '@/modules/labs/presentation/navigation/LabsTree';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/modules/navigation-sidebar', () => ({
  SidebarShell: ({
    items,
    section,
  }: {
    items: { name: string }[];
    section: string;
  }) => (
    <nav data-testid='tree' data-section={section}>
      {items.map((item) => item.name).join(',')}
    </nav>
  ),
}));

const ITEMS = [{ name: 'Economy', path: 'economy' }];

describe('LabsTree', () => {
  afterEach(() => {
    document.getElementById(LABS_TREE_SLOT_ID)?.remove();
  });

  it('renders the labs section tree inside the slot', () => {
    const slot = document.createElement('div');
    slot.id = LABS_TREE_SLOT_ID;
    document.body.append(slot);

    const { container } = render(<LabsTree items={ITEMS} />);

    const tree = screen.getByTestId('tree');
    expect(slot).toContainElement(tree);
    expect(tree).toHaveAttribute('data-section', 'labs');
    expect(tree).toHaveTextContent('Economy');
    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing without a slot', () => {
    render(<LabsTree items={ITEMS} />);

    expect(screen.queryByTestId('tree')).not.toBeInTheDocument();
  });
});
