/**
 * @fileoverview Unit tests for the prose elements shared by every labs page.
 *
 * @module tests/unit/src/modules/labs/presentation/prose/Prose.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-10
 */

import { Disclosure } from '@arkhe/react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  Proposed,
  Faint,
  Flag,
  Lede,
  Note,
  proseComponents,
  Quote,
  Ruled,
  Small,
} from '@/modules/labs/presentation/prose/Prose';

describe('Prose', () => {
  it('renders each element with its tag', () => {
    render(
      <>
        <Lede>lede</Lede>
        <Small>small</Small>
        <Faint>faint</Faint>
        <Quote>
          quote <cite>source</cite>
        </Quote>
      </>,
    );

    expect(screen.getByText('lede').tagName).toBe('P');
    expect(screen.getByText('small').tagName).toBe('P');
    expect(screen.getByText('faint').tagName).toBe('SPAN');
    expect(screen.getByText('source').closest('blockquote')).not.toBeNull();
  });

  it('renders the four callouts, tagged when a tag is given', () => {
    const { container } = render(
      <>
        <Ruled tag='Ruled 7 Dec'>Rule.</Ruled>
        <Proposed tag='Claude'>Draft.</Proposed>
        <Ruled>Bare rule.</Ruled>
        <Proposed>Bare draft.</Proposed>
        <Flag>Flag.</Flag>
        <Note>Note.</Note>
      </>,
    );

    expect(container.textContent).toBe(
      'Ruled 7 DecRule.ClaudeDraft.Bare rule.Bare draft.Flag.Note.',
    );
    expect(container.querySelectorAll('b')).toHaveLength(2);
    expect(container.querySelectorAll('div')).toHaveLength(6);
  });

  it('maps every element under its MDX name', () => {
    expect(proseComponents).toEqual({
      Lede,
      Small,
      Faint,
      Quote,
      Ruled,
      Proposed,
      Flag,
      Note,
      Disclosure,
    });
  });
});
