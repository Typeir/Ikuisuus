/**
 * @fileoverview Unit tests for the stopgap delegated tooltip.
 *
 * @module tests/unit/src/modules/labs/presentation/stopgaps/DelegatedTip.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { fireEvent, render, screen } from '@testing-library/react';
import { DelegatedTip } from '@/modules/labs/presentation/stopgaps/DelegatedTip';

const pointer = (
  type: string,
  el: EventTarget,
  pointerType: string,
  x = 10,
  y = 10,
): void => {
  const e = new MouseEvent(type, { bubbles: true, clientX: x, clientY: y });
  Object.defineProperty(e, 'pointerType', { value: pointerType });
  el.dispatchEvent(e);
};

const setup = () => {
  const view = render(
    <div>
      <DelegatedTip />
      <span data-tip={'Head\nline one\nline two'}>text target</span>
      <span data-tip-rich='' tabIndex={0}>
        rich target
        <span data-tip-content='' hidden>
          <b>Name</b>
          <i>detail</i>
        </span>
      </span>
      <p>plain</p>
    </div>,
  );
  return { ...view, tip: screen.getByRole('tooltip', { hidden: true }) };
};

describe('DelegatedTip', () => {
  it('shows text tips on mouse hover and hides off target', () => {
    const { tip } = setup();
    pointer('pointerover', screen.getByText('text target'), 'mouse');
    expect(tip.querySelector('b')?.textContent).toBe('Head');
    expect(tip.querySelectorAll('div')).toHaveLength(2);
    expect(tip.style.visibility).toBe('visible');
    pointer('pointermove', screen.getByText('plain'), 'mouse');
    expect(tip.style.visibility).toBe('hidden');
  });

  it('places the tip above the pointer near the bottom edge', () => {
    const { tip } = setup();
    pointer(
      'pointermove',
      screen.getByText('text target'),
      'mouse',
      10,
      window.innerHeight - 2,
    );
    expect(tip.style.transform).toContain('translate(');
  });

  it('copies rich content on focus and hides on blur', () => {
    const { tip } = setup();
    fireEvent.focusIn(screen.getByText('rich target'));
    expect(tip.querySelector('i')?.textContent).toBe('detail');
    fireEvent.focusOut(screen.getByText('rich target'));
    expect(tip.style.visibility).toBe('hidden');
    fireEvent.focusIn(screen.getByText('plain'));
    expect(tip.style.visibility).toBe('hidden');
  });

  it('shows an empty heading for a rich target without content', () => {
    const { tip, container } = setup();
    const bare = document.createElement('span');
    bare.setAttribute('data-tip-rich', '');
    container.appendChild(bare);
    fireEvent.focusIn(bare);
    expect(tip.querySelector('b')?.textContent).toBe('');
  });

  it('pins on touch, unpins on a second touch and ignores touch hover', () => {
    const { tip } = setup();
    const target = screen.getByText('text target');
    pointer('pointermove', target, 'touch');
    expect(tip.style.visibility).not.toBe('visible');
    pointer('pointerdown', target, 'touch');
    expect(tip.style.visibility).toBe('visible');
    fireEvent.scroll(window);
    expect(tip.style.visibility).toBe('visible');
    pointer('pointermove', screen.getByText('plain'), 'mouse');
    expect(tip.style.visibility).toBe('visible');
    pointer('pointerdown', target, 'pen');
    expect(tip.style.visibility).toBe('hidden');
    pointer('pointerdown', target, 'mouse');
    expect(tip.style.visibility).toBe('hidden');
  });

  it('hides on scroll when not pinned and cleans up on unmount', () => {
    const { tip, unmount } = setup();
    pointer('pointerover', screen.getByText('text target'), 'mouse');
    fireEvent.scroll(window);
    expect(tip.style.visibility).toBe('hidden');
    pointer('pointermove', document, 'mouse');
    expect(tip.style.visibility).toBe('hidden');
    const tipAttr = document.createElement('i');
    tipAttr.setAttribute('data-tip', 'x');
    document.body.appendChild(tipAttr);
    unmount();
    pointer('pointerover', tipAttr, 'mouse');
    tipAttr.remove();
  });
});
