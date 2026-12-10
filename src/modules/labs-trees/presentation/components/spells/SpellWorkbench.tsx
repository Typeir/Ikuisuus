/**
 * @fileoverview Interactive spell-tier screen, from the knobs to the spell table.
 *
 * @module modules/labs-trees/presentation/components/spells/SpellWorkbench
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

'use client';

import { useMemo } from 'react';

import {
  setBase,
  setKnob,
  setList,
  setPlace,
  setQuery,
  setRole,
  setShow,
  setSide,
  setSort,
  toggleTag,
  type NumericKnob,
} from '../../../domain/spells/knobs';
import {
  evFit,
  spellRows,
  type SpellKnobs,
  type SpellPlace,
  type SpellShow,
  type SpellSort,
} from '../../../domain/spells/model';
import { shownRows, spellSummary } from '../../../domain/spells/table';
import type { Spell } from '../../../domain/types';
import type { SpellsCopy } from '../../copy/treesCopy';
import { useTreesStore } from '../../state/treesStore';
import { SpellCards } from './SpellCards';
import { SpellControls } from './SpellControls';
import { SpellFilters } from './SpellFilters';
import { SpellTable } from './SpellTable';

/**
 * Props of the spell workbench.
 *
 * @property {readonly Spell[]} spells - Every spell in catalogue order.
 * @property {SpellsCopy} copy - Interface text.
 */
export interface SpellWorkbenchProps {
  spells: readonly Spell[];
  copy: SpellsCopy;
}

/**
 * Renders the controls, cards, filters and table from the shared store.
 *
 * @param {SpellWorkbenchProps} props - Spells and text.
 * @returns {React.ReactElement} Workbench.
 */
export const SpellWorkbench = ({
  spells,
  copy,
}: SpellWorkbenchProps): React.ReactElement => {
  const [store, update] = useTreesStore();
  const k = store.knobs;
  const set = (f: (st: SpellKnobs) => SpellKnobs): void =>
    update((x) => ({ ...x, knobs: f(x.knobs) }));
  const rows = useMemo(() => spellRows(spells, k), [spells, k]);
  const sum = useMemo(
    () => spellSummary(rows, spells, evFit(spells, k)),
    [rows, spells, k],
  );
  const shown = shownRows(rows, k);
  return (
    <>
      <SpellControls
        knobs={k}
        onPlace={(v) => set((st) => setPlace(st, v as SpellPlace))}
        onSide={(v) => set((st) => setSide(st, v === 'true'))}
        onKnob={(key, raw) => set((st) => setKnob(st, key as NumericKnob, raw))}
        onBase={(raw) => set((st) => setBase(st, raw))}
        copy={copy}
      />
      <SpellCards
        sum={sum}
        place={k.place}
        tag={k.tag}
        onTag={(t) => set((st) => toggleTag(st, t))}
        copy={copy}
      />
      <SpellFilters
        knobs={k}
        lists={sum.lists}
        roles={sum.roles}
        shown={shown.length}
        onShow={(v) => set((st) => setShow(st, v as SpellShow))}
        onSelect={(key, v) =>
          set((st) =>
            key === 'list'
              ? setList(st, v)
              : key === 'role'
                ? setRole(st, v)
                : setSort(st, v as SpellSort | ''),
          )
        }
        onQuery={(q) => set((st) => setQuery(st, q))}
        onTag={(t) => set((st) => toggleTag(st, t))}
        copy={copy}
      />
      <SpellTable rows={shown} copy={copy} />
    </>
  );
};
