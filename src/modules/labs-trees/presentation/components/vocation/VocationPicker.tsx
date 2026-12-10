/**
 * @fileoverview Sticky picker of a labs vocation page, with pick slots or point steps.
 *
 * @module modules/labs-trees/presentation/components/vocation/VocationPicker
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

'use client';

import { Button, Select } from '@arkhe/react';

import type {
  ButtonView,
  SlotView,
  SpecOption,
  StepView,
} from '../../../domain/trees/picker';
import type { BudgetMode, Pricing, TreeMode } from '../../../domain/types';
import type { VocationCopy } from '../../copy/treesCopy';
import { Segment } from '../controls/Segment';
import styles from './vocation.module.scss';
import prose from '@/modules/labs/presentation/prose/prose.module.scss';

/**
 * Picks-model part of the picker.
 *
 * @property {SlotView[]} slots - Pick slots.
 * @property {ButtonView} free - Free-pick button.
 */
export interface PicksBody {
  slots: SlotView[];
  free: ButtonView;
}

/**
 * Points-model part of the picker.
 *
 * @property {string} bank - Unspent points headline.
 * @property {ButtonView} next - Next-level button.
 * @property {StepView[]} steps - Pick levels.
 */
export interface PointsBody {
  bank: string;
  next: ButtonView;
  steps: StepView[];
}

/**
 * Actions of the picker.
 *
 * @property {(value: TreeMode) => void} mode - Sets where talents may come from.
 * @property {(value: Pricing) => void} pricing - Sets how talents are paid for.
 * @property {(value: BudgetMode) => void} budget - Sets the budget mode.
 * @property {(slug: string) => void} spec - Selects a tree.
 * @property {() => void} free - Adds a free pick.
 * @property {() => void} reset - Clears the vocation.
 * @property {(index: number) => void} undo - Undoes from a slot.
 * @property {() => void} next - Moves to the next pick level.
 * @property {(index: number) => void} step - Goes back to a pick level.
 */
export interface PickerActions {
  mode: (value: TreeMode) => void;
  pricing: (value: Pricing) => void;
  budget: (value: BudgetMode) => void;
  spec: (slug: string) => void;
  free: () => void;
  reset: () => void;
  undo: (index: number) => void;
  next: () => void;
  step: (index: number) => void;
}

/**
 * Props of the picker.
 *
 * @property {VocationCopy} copy - Interface text.
 * @property {TreeMode} mode - Trees a talent may be taken from.
 * @property {Pricing} pricing - Pricing rule of talents.
 * @property {BudgetMode} budget - Budget mode.
 * @property {SpecOption[]} specs - Tree options.
 * @property {PicksBody | PointsBody} body - Slots or steps, by pricing.
 * @property {PickerActions} on - Actions.
 */
export interface VocationPickerProps {
  copy: VocationCopy;
  mode: TreeMode;
  pricing: Pricing;
  budget: BudgetMode;
  specs: SpecOption[];
  body: PicksBody | PointsBody;
  on: PickerActions;
}

/**
 * Class names of a slot.
 *
 * @param {SlotView} s - Slot.
 * @returns {string} Class string.
 */
function slotClass(s: SlotView): string {
  if (s.kind === 'empty') return `${styles.slot} ${styles.empty}`;
  if (s.kind === 'next') return `${styles.slot} ${styles.empty} ${styles.next}`;
  if (s.kind === 'free') return `${styles.slot} ${styles.isfree}`;
  return s.borrowed ? `${styles.slot} ${styles.borrow}` : styles.slot;
}

/**
 * Class names of a step from its artifact class string.
 *
 * @param {string} cls - Artifact class string.
 * @returns {string} Class string.
 */
function stepClass(cls: string): string {
  return cls
    .split(' ')
    .map((c) => styles[c])
    .join(' ');
}

/**
 * Renders the mode, pricing and budget segments, the tree select, buttons and slots.
 *
 * @param {VocationPickerProps} props - State, views and actions.
 * @returns {React.ReactElement} Picker.
 */
export const VocationPicker = ({
  copy,
  mode,
  pricing,
  budget,
  specs,
  body,
  on,
}: VocationPickerProps): React.ReactElement => {
  const segs = (
    <>
      <Segment
        name={copy.modeLabel}
        choices={copy.mode}
        value={mode}
        onChange={on.mode}
      />
      <Segment
        name={copy.pricingLabel}
        choices={copy.pricing}
        value={pricing}
        onChange={on.pricing}
      />
    </>
  );
  const specSel =
    mode === 'own' ? (
      <Select
        label={copy.spec}
        items={specs.map((s) => ({ value: s.slug, label: s.name }))}
        value={specs.find((s) => s.selected)?.slug ?? null}
        onValueChange={(slug) => {
          if (slug) on.spec(slug);
        }}
        size='s'
      />
    ) : (
      <span className={prose.faint}>{copy.everyOpen}</span>
    );
  if ('slots' in body)
    return (
      <div className={styles.picker}>
        <div className={styles.top}>
          {segs}
          {specSel}
          <Button
            variant='primary'
            disabled={body.free.disabled}
            onClick={on.free}>
            {body.free.label}
          </Button>
          <Button onClick={on.reset}>{copy.reset}</Button>
          <span className={prose.faint}>{copy.picksHint}</span>
        </div>
        <div className={styles.slots}>
          {body.slots.map((s) =>
            s.kind === 'empty' || s.kind === 'next' ? (
              <div key={s.index} className={slotClass(s)}>
                <span className={styles.lv}>{s.levelLabel}</span>
                {s.text}
              </div>
            ) : (
              <button
                key={s.index}
                type='button'
                className={slotClass(s)}
                title={copy.undo}
                onClick={() => on.undo(s.index)}>
                <span className={styles.lv}>{s.levelLabel}</span>
                {s.text}
              </button>
            ),
          )}
        </div>
      </div>
    );
  return (
    <div className={styles.picker}>
      <div className={styles.top}>
        {segs}
        <Segment
          name={copy.budget}
          label={copy.budget}
          choices={copy.budgets}
          value={budget}
          onChange={on.budget}
        />
        {specSel}
      </div>
      <div className={styles.top}>
        <strong>{body.bank}</strong>
        <Button
          variant='primary'
          disabled={body.next.disabled}
          onClick={on.next}>
          {body.next.label}
        </Button>
        <Button onClick={on.reset}>{copy.reset}</Button>
        <span className={prose.faint}>{copy.pointsHint}</span>
      </div>
      <div className={styles.slots}>
        {body.steps.map((s) => (
          <button
            key={s.index}
            type='button'
            className={stepClass(s.cls)}
            disabled={s.disabled}
            title={s.title || undefined}
            onClick={() => on.step(s.index)}>
            <span className={styles.lv}>{s.levelLabel}</span>
            {s.text}
          </button>
        ))}
      </div>
    </div>
  );
};
