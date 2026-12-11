/**
 * @fileoverview Unit tests for the overcast slot.
 * @module tests/unit/src/modules/library/presentation/components/slots/spell/Overcast.test
 * @version 0.1.0
 * @author Typeir
 * @since 2026-09-05
 */

import { render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import Overcast from '@/modules/library/presentation/components/slots/spell/Overcast';

vi.mock('next-intl', async (importOriginal) => {
  const { createRealMessageIntlMock } = await import('../../../../../../../../setup/intlMock');
  const library = (await import('../../../../../../../../../messages/en/library.json')).default;
  return createRealMessageIntlMock(await importOriginal<Record<string, unknown>>(), { library });
});

describe('Overcast', () => {
  /**
   * Header text of the rendered clause.
   *
   * @returns {string | null | undefined} Header text
   */
  const header = (): string | null | undefined =>
    document.querySelector('[data-overcast] [data-slot-label]')?.textContent;

  it('renders a phrase under the header, in its own paragraph', () => {
    render(<Overcast per='+1'>the spell gains 1d6 damage</Overcast>);
    expect(header()).toBe('Overcast (per +1)');
    expect(
      document.querySelector('[data-overcast] p[data-slot-value]')?.textContent,
    ).toBe('the spell gains 1d6 damage');
  });

  it('keeps a phrase that arrives as several inline nodes in one paragraph', () => {
    render(
      <Overcast per='+1'>
        the weapon gains <strong>1d4</strong> damage
      </Overcast>,
    );
    expect(document.querySelectorAll('[data-overcast] p[data-slot-value]')).toHaveLength(1);
    expect(
      document.querySelector('[data-overcast] p[data-slot-value]')?.textContent,
    ).toBe('the weapon gains 1d4 damage');
  });

  it('renders block content as written', () => {
    render(
      <Overcast at='5th+'>
        <p>The weapon gains access to the Somatic damage strata.</p>
        <table>
          <tbody>
            <tr>
              <td>chemical</td>
            </tr>
          </tbody>
        </table>
      </Overcast>,
    );
    const block = document.querySelector('[data-overcast]');
    expect(block?.getAttribute('data-overcast-at')).toBe('5th+');
    expect(header()).toBe('Overcast (5th+)');
    expect(block?.querySelector('p[data-slot-value]')).toBeNull();
    expect(screen.getByText('chemical')).toBeInTheDocument();
  });

  it('renders a lone component child without a paragraph', () => {
    const Mode: React.FC = () => <article data-mode>Hollowing</article>;
    render(
      <Overcast at='6th+'>
        <Mode />
      </Overcast>,
    );
    expect(document.querySelector('[data-overcast] > [data-mode]')).not.toBeNull();
    expect(document.querySelector('[data-overcast] p[data-slot-value]')).toBeNull();
  });

  it('prints the slot level before the step', () => {
    render(
      <Overcast at='4th+' per='+2'>
        the aura gains 1d6 healing
      </Overcast>,
    );
    expect(header()).toBe('Overcast (4th+) (per +2)');
    expect(
      document.querySelector('[data-overcast]')?.getAttribute('data-overcast-per'),
    ).toBe('+2');
  });

  it('prints a bare header without a gate', () => {
    render(<Overcast>the effect doubles</Overcast>);
    expect(header()).toBe('Overcast');
  });
});
