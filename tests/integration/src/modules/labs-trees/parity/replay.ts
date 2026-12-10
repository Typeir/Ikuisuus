/**
 * @fileoverview Replays a recorded artifact action on a rendered labs vocation page.
 *
 * @module tests/integration/src/modules/labs-trees/parity/replay
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { screen, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';

import { COST_OPTIONS } from '@/modules/labs-trees/domain/trees/vocation';
import type { Vocation } from '@/modules/labs-trees/domain/types';
import vocationStyles from '@/modules/labs-trees/presentation/components/vocation/vocation.module.scss';
import { VOCATION_COPY } from '@/modules/labs-trees/presentation/copy/treesCopy';

/**
 * One recorded action of the artifact sequence generator.
 *
 * @property {string} a - Action kind.
 * @property {string} [id] - Talent id.
 * @property {string} [v] - Chosen value.
 * @property {number} [i] - Slot or level index.
 * @property {number} [n] - Cost.
 */
export interface RecordedAction {
  a: string;
  id?: string;
  v?: string;
  i?: number;
  n?: number;
}

/**
 * Returns the label of a segment value from the copy.
 *
 * @param {readonly (readonly [string, string])[]} choices - Values and labels.
 * @param {string} v - Value.
 * @returns {string} Label.
 */
function labelOf(
  choices: readonly (readonly [string, string])[],
  v: string,
): string {
  const hit = choices.find(([value]) => value === v);
  if (!hit) throw new Error(`no choice ${v}`);
  return hit[1];
}

/**
 * Returns the element of a recorded talent id.
 *
 * @param {HTMLElement} root - Rendered page.
 * @param {string} id - Talent id.
 * @returns {HTMLElement} Node.
 */
function nodeOf(root: HTMLElement, id: string): HTMLElement {
  const node = root.querySelector(`[data-id="${id}"]`);
  if (!(node instanceof HTMLElement)) throw new Error(`no node ${id}`);
  return node;
}

/**
 * Returns the price row of a talent id.
 *
 * @param {HTMLElement} root - Rendered page.
 * @param {Vocation} v - Vocation.
 * @param {string} id - Talent id.
 * @returns {HTMLElement} Table row.
 */
function priceRowOf(root: HTMLElement, v: Vocation, id: string): HTMLElement {
  const order = v.specs.flatMap((sp) => sp.talents.map((t) => t.id));
  const table = [...root.querySelectorAll('table')].at(-1);
  const row = table?.querySelectorAll('tbody tr')[order.indexOf(id)];
  if (!(row instanceof HTMLElement)) throw new Error(`no price row ${id}`);
  return row;
}

/**
 * Plays one recorded action through the interface, ignoring actions on talents of other vocations.
 *
 * @param {UserEvent} user - User event instance.
 * @param {HTMLElement} root - Rendered page.
 * @param {Vocation} v - Vocation of the page.
 * @param {RecordedAction} act - Action.
 * @returns {Promise<void>} Resolves once played.
 */
export async function replay(
  user: UserEvent,
  root: HTMLElement,
  v: Vocation,
  act: RecordedAction,
): Promise<void> {
  const button = (name: string | RegExp): HTMLElement =>
    within(root).getByRole('button', { name });
  const owned = (id: string): boolean =>
    v.specs.some((sp) => sp.talents.some((t) => t.id === id));
  switch (act.a) {
    case 'start':
      return;
    case 'node':
      return user.click(nodeOf(root, act.id as string));
    case 'free':
      return user.click(button(/^Free pick/));
    case 'reset':
      return user.click(button(VOCATION_COPY.reset));
    case 'undo':
      return user.click(
        root.querySelectorAll(`[title="${VOCATION_COPY.undo}"]`)[
          act.i as number
        ],
      );
    case 'mode':
      return user.click(button(labelOf(VOCATION_COPY.mode, act.v as string)));
    case 'pricing':
      return user.click(
        button(labelOf(VOCATION_COPY.pricing, act.v as string)),
      );
    case 'budget':
      return user.click(
        button(labelOf(VOCATION_COPY.budgets, act.v as string)),
      );
    case 'next':
      return user.click(button(/^Next level/));
    case 'lvl':
      return user.click(
        root.querySelectorAll(`.${vocationStyles.slots} > button`)[
          act.i as number
        ],
      );
    case 'copy':
      return user.click(button(VOCATION_COPY.copyChanges));
    case 'resetCosts':
      return user.click(button(VOCATION_COPY.resetCosts));
    case 'spec': {
      const name = v.specs.find((s) => s.slug === act.v)?.name as string;
      await user.click(
        within(root).getByRole('combobox', { name: VOCATION_COPY.spec }),
      );
      return user.click(await screen.findByRole('option', { name }));
    }
    case 'cost': {
      if (!owned(act.id as string)) return;
      await user.click(
        within(priceRowOf(root, v, act.id as string)).getByRole('combobox'),
      );
      return user.click(
        await screen.findByRole('option', {
          name: COST_OPTIONS[(act.n as number) - 1].label,
        }),
      );
    }
    default:
      throw new Error(`unknown action ${act.a}`);
  }
}
