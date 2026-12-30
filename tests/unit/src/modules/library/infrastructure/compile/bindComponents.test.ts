/**
 * @fileoverview Tests what a page binds its components to.
 *
 * @module tests/unit/src/modules/library/infrastructure/compile/bindComponents.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { bindComponents } from '@/modules/library/infrastructure/compile/bindComponents';
import { createElement, type ElementType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

/**
 * Shows the props a component received.
 *
 * @param {Record<string, unknown>} props - Props
 * @returns {string} The props as text
 */
function Probe(props: Record<string, unknown>): string {
  return Object.values(props).join('|');
}

/** Bindings of the test page. */
const BINDINGS = {
  resolutions: {
    'condition;prone': { href: 'x#prone', templateId: 'kw', heading: 'Prone' },
  },
  aspects: { keys: ['a'], records: ['a'] },
};

/**
 * Renders one bound component.
 *
 * @param {string} name - Component
 * @param {Record<string, unknown>} props - Props the page gives
 * @returns {string} Markup
 */
function render(name: string, props: Record<string, unknown>): string {
  const bound = bindComponents({ Keyword: Probe, Aspects: Probe }, BINDINGS);
  return renderToStaticMarkup(createElement(bound[name] as ElementType, props));
}

describe('bindComponents', () => {
  it('gives a keyword its target', () => {
    expect(render('Keyword', { term: 'prone', namespace: 'condition' })).toBe(
      'prone|condition|x#prone|kw|Prone',
    );
  });

  it('leaves a keyword nothing defines as it is', () => {
    expect(render('Keyword', { term: 'prone' })).toBe('prone');
  });

  it('shows aspects only on a title that has them', () => {
    expect(render('Aspects', { section: 'a', trail: '' })).toBe('a');
    expect(render('Aspects', { section: 'b', trail: 'a' })).toBe('');
  });

  it('keeps aspects an author placed', () => {
    expect(render('Aspects', { section: 'b' })).toBe('b');
  });

  it('adds no keyword to a registry without one', () => {
    const bound = bindComponents({}, BINDINGS);
    expect(bound).not.toHaveProperty('Keyword');
    expect((bound.Aspects as (props: object) => unknown)({ section: 'a' })).toBeNull();
  });
});
