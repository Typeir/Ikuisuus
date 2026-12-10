/**
 * @fileoverview Stopgap page-wide tooltip for any element with a tip attribute, until Arkhé ships a delegated one.
 *
 * @module modules/labs/presentation/stopgaps/DelegatedTip
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

'use client';

import { useEffect, useRef } from 'react';
import styles from './DelegatedTip.module.scss';

/** Selector of the elements that carry a tip. */
const TIP_TARGET = '[data-tip],[data-tip-rich]';

/**
 * Fills the tooltip from a target, a bold first line for text tips or a copy of the hidden rich content.
 *
 * @param {HTMLDivElement} tip - Tooltip element.
 * @param {Element} el - Target.
 */
function fill(tip: HTMLDivElement, el: Element): void {
  tip.replaceChildren();
  const rich = el.hasAttribute('data-tip-rich')
    ? el.querySelector('[data-tip-content]')
    : null;
  tip.classList.toggle(styles.wide, rich !== null);
  if (rich) {
    rich.childNodes.forEach((n) => tip.appendChild(n.cloneNode(true)));
    return;
  }
  const [head, ...rest] = (el.getAttribute('data-tip') ?? '').split('\n');
  const b = document.createElement('b');
  b.textContent = head;
  tip.appendChild(b);
  for (const line of rest) {
    const d = document.createElement('div');
    d.textContent = line;
    tip.appendChild(d);
  }
}

/**
 * Renders the one tooltip of the page and wires it to every tip target by event delegation.
 *
 * @returns {JSX.Element} Tooltip element.
 */
export const DelegatedTip = () => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const tip = ref.current as HTMLDivElement;
    let pinned: Element | null = null;
    const show = (el: Element, x: number, y: number) => {
      fill(tip, el);
      tip.classList.add(styles.on);
      const w = tip.offsetWidth;
      const h = tip.offsetHeight;
      const left = Math.min(window.innerWidth - w - 8, Math.max(8, x + 12));
      const top = y + h + 16 > window.innerHeight ? y - h - 12 : y + 14;
      tip.style.transform = `translate(${left}px, ${Math.max(8, top)}px)`;
      tip.style.visibility = 'visible';
    };
    const hide = () => {
      tip.classList.remove(styles.on);
      tip.style.visibility = 'hidden';
      pinned = null;
    };
    const target = (e: Event) =>
      e.target instanceof Element ? e.target.closest(TIP_TARGET) : null;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const el = target(e);
      if (el) show(el, e.clientX, e.clientY);
      else if (!pinned) hide();
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
      const el = target(e);
      if (el && el !== pinned) {
        show(el, e.clientX, e.clientY);
        pinned = el;
      } else hide();
    };
    const onFocus = (e: FocusEvent) => {
      const el = target(e);
      if (!el) return;
      const r = el.getBoundingClientRect();
      show(el, r.left, r.bottom);
    };
    const onScroll = () => {
      if (!pinned) hide();
    };
    document.addEventListener('pointerover', onMove);
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('focusin', onFocus);
    document.addEventListener('focusout', hide);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      document.removeEventListener('pointerover', onMove);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('focusout', hide);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);
  return <div ref={ref} className={styles.tip} role='tooltip' />;
};
