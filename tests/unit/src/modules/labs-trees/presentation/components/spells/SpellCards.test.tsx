/**
 * @fileoverview SpellCards tests
 * @description Compares the spell summary cards with the artifact text and checks the tag buttons.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/spells/SpellCards
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { PAGE_DATA } from '@tests/fixtures/labs-trees/corpus';
import { spellsGoldenText } from '@tests/fixtures/labs-trees/harness';
import {
  DEFAULT_KNOBS,
  evFit,
  spellRows,
} from '@/modules/labs-trees/domain/spells/model';
import { spellSummary, TAGS } from '@/modules/labs-trees/domain/spells/table';
import { SPELLS_COPY } from '@/modules/labs-trees/presentation/copy/treesCopy';
import { SpellCards } from '@/modules/labs-trees/presentation/components/spells/SpellCards';

const squash = (s: string): string => s.replace(/\s+/g, '');
const knobs = { ...DEFAULT_KNOBS };
const sum = spellSummary(
  spellRows(PAGE_DATA.spells, knobs),
  PAGE_DATA.spells,
  evFit(PAGE_DATA.spells, knobs),
);

describe('SpellCards', () => {
  it('matches the artifact cards and toggles a tag', async () => {
    const onTag = vi.fn();
    const { container } = render(
      <SpellCards
        sum={sum}
        place='read'
        tag=''
        onTag={onTag}
        copy={SPELLS_COPY}
      />,
    );
    expect(squash(spellsGoldenText())).toContain(
      squash(container.textContent ?? ''),
    );
    const [first, n] = sum.tagCount[0];
    await userEvent.click(
      screen.getByRole('button', { name: `${TAGS[first]} ${n}` }),
    );
    expect(onTag).toHaveBeenCalledWith(first);
  });

  it('drops the switch hint in the drop mode, presses the chosen tag and leaves a zero big count plain', () => {
    const [first] = sum.tagCount[0];
    const { container } = render(
      <SpellCards
        sum={{ ...sum, big: 0 }}
        place='drop'
        tag={first}
        onTag={() => undefined}
        copy={SPELLS_COPY}
      />,
    );
    expect(container.textContent).not.toContain(
      SPELLS_COPY.card.switchHint.trim(),
    );
    expect(
      container.querySelector('[aria-pressed="true"]')?.textContent,
    ).toContain(TAGS[first]);
    const dds = [...container.querySelectorAll('dd')];
    expect(dds[7].className).toBe('');
  });
});
