/**
 * @fileoverview Tests that DragBar exposes a focusable vertical separator and relays pointer and keyboard input.
 * @module tests/unit/src/lib/components/ui/dragBar/dragBar.test
 */

import { DragBar } from '@/lib/components/ui/dragBar/dragBar';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type KeyboardEvent } from 'react';
import { describe, expect, it } from 'vitest';

const MIN = 20;
const MAX = 80;
const STEP = 10;

/**
 * Props for the resize harness.
 *
 * @interface HarnessProps
 * @property {number} [initial] - Starting pane percentage
 */
interface HarnessProps {
  initial?: number;
}

/**
 * Split-pane stand-in that owns the value a DragBar reports and the drag phase it drives.
 *
 * @component
 * @param {HarnessProps} props - Component props
 * @param {number} [props.initial] - Starting pane percentage
 * @returns {JSX.Element} DragBar with its drag phase and move count rendered beside it
 */
const Harness: React.FC<HarnessProps> = ({ initial = 50 }) => {
  const [value, setValue] = useState(initial);
  const [phase, setPhase] = useState('idle');
  const [moves, setMoves] = useState(0);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') setValue((v) => Math.max(MIN, v - STEP));
    if (e.key === 'ArrowRight') setValue((v) => Math.min(MAX, v + STEP));
  };

  return (
    <>
      <DragBar
        valueNow={value}
        valueMin={MIN}
        valueMax={MAX}
        onPointerDown={() => setPhase('dragging')}
        onPointerMove={() => setMoves((n) => n + 1)}
        onPointerUp={() => setPhase('released')}
        onKeyDown={onKeyDown}
      />
      <output data-testid='phase'>{phase}</output>
      <output data-testid='moves'>{moves}</output>
    </>
  );
};

describe('DragBar', () => {
  it('renders a vertical separator named for resizing', () => {
    render(<Harness />);

    const bar = screen.getByRole('separator', { name: 'Resize panes' });

    expect(bar).toHaveAttribute('aria-orientation', 'vertical');
  });

  it('reports the current, minimum and maximum pane size', () => {
    render(<Harness initial={35} />);

    const bar = screen.getByRole('separator');

    expect(bar).toHaveAttribute('aria-valuenow', '35');
    expect(bar).toHaveAttribute('aria-valuemin', '20');
    expect(bar).toHaveAttribute('aria-valuemax', '80');
  });

  it('is reachable with the Tab key', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.tab();

    expect(screen.getByRole('separator')).toHaveFocus();
  });

  it('resizes from the keyboard once focused', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const bar = screen.getByRole('separator');

    await user.tab();
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(bar).toHaveAttribute('aria-valuenow', '70');

    await user.keyboard('{ArrowLeft}');
    expect(bar).toHaveAttribute('aria-valuenow', '60');
  });

  it('ignores keys while it is not focused', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.keyboard('{ArrowRight}');

    expect(screen.getByRole('separator')).toHaveAttribute(
      'aria-valuenow',
      '50',
    );
  });

  it('starts a drag on pointer down', () => {
    render(<Harness />);

    fireEvent.pointerDown(screen.getByRole('separator'));

    expect(screen.getByTestId('phase')).toHaveTextContent('dragging');
  });

  it('relays every pointer move', () => {
    render(<Harness />);
    const bar = screen.getByRole('separator');

    fireEvent.pointerDown(bar);
    fireEvent.pointerMove(bar);
    fireEvent.pointerMove(bar);
    fireEvent.pointerMove(bar);

    expect(screen.getByTestId('moves')).toHaveTextContent('3');
  });

  it('ends the drag on pointer up', () => {
    render(<Harness />);
    const bar = screen.getByRole('separator');

    fireEvent.pointerDown(bar);
    fireEvent.pointerUp(bar);

    expect(screen.getByTestId('phase')).toHaveTextContent('released');
  });

  it('ends the drag when the pointer is cancelled', () => {
    render(<Harness />);
    const bar = screen.getByRole('separator');

    fireEvent.pointerDown(bar);
    fireEvent.pointerCancel(bar);

    expect(screen.getByTestId('phase')).toHaveTextContent('released');
  });
});
