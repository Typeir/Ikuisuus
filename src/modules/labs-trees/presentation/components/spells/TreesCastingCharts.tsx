/**
 * @fileoverview Line charts of the labs casting page, drawn with the economy ladder chart.
 *
 * @module modules/labs-trees/presentation/components/spells/TreesCastingCharts
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

import {
  ladderChart,
  type LadderInput,
  type LadderLineInput,
} from '@/modules/labs-economy/domain/charts/ladder';
import {
  chartClass,
  SvgTree,
} from '@/modules/labs-economy/presentation/charts/SvgTree';
import {
  damageRotes,
  fitGrowth,
  nativeByLevel,
  overBudget,
  overNative,
} from '../../../domain/spells/castingRules';
import { levelRows } from '../../../domain/spells/celerity';
import { DEFAULT_KNOBS } from '../../../domain/spells/model';
import {
  breakEvenGain,
  budgetCeiling,
  RAISE_VARIANTS,
  raisedCasts,
  raisedTotal,
  type CastLoss,
  type RaiseVariant,
  type Rote,
} from '../../../domain/spells/raise';
import { loadTreesCorpus } from '../../../infrastructure/treesSource';
import {
  casterKnobs,
  LOSS,
  type TreesCastingLevelsProps,
} from './TreesCastingSweep';
import { numbers } from './TreesCastingTables';

/**
 * Axis title and accessible name of a chart.
 *
 * @property {string} yLabel - Y axis title.
 * @property {string} xLabel - X axis title.
 * @property {string} ariaLabel - Accessible name.
 */
export interface ChartLabels {
  yLabel: string;
  xLabel: string;
  ariaLabel: string;
}

/**
 * Props of the raise chart.
 *
 * @property {string} casts - Casts of the rote at its own level.
 * @property {string} perCast - Output of one cast.
 * @property {string} lines - Lines as `name:loss:step` joined by `;`.
 * @property {string} ceiling - Name of the same-attunement line.
 * @property {string} add - Attunement a rote costs above its level.
 * @property {string} last - Highest stored level.
 * @property {'rote' | 'cast'} show - Whole rote, or one cast.
 */
export interface TreesRaiseChartProps extends ChartLabels {
  casts: string;
  perCast: string;
  lines: string;
  ceiling: string;
  add: string;
  last: string;
  show: 'rote' | 'cast';
}

/**
 * Props of the break-even chart.
 *
 * @property {string} casts - Cast counts joined by commas.
 * @property {string} steps - Levels raised joined by commas.
 */
export interface TreesBreakEvenChartProps extends ChartLabels {
  casts: string;
  steps: string;
}

/**
 * Props of the rule chart.
 *
 * @property {string} gains - Overcast step gains joined by commas.
 * @property {string} top - Highest stored level.
 * @property {string} pace - Character levels per spell level.
 * @property {string} add - Rote price variant to draw.
 * @property {'native' | 'budget'} rule - Rule one, or rule two.
 */
export interface TreesRulesChartProps extends ChartLabels {
  gains: string;
  top: string;
  pace: string;
  add: string;
  rule: 'native' | 'budget';
}

/**
 * Props of the per-level chart.
 *
 * @property {'turn' | 'empty'} show - Damage a turn, or turns to empty.
 * @property {string} names - Names of the top-rote, 1st-level and single-cast lines, joined by `;`.
 */
export interface TreesLevelsChartProps
  extends
    ChartLabels,
    Omit<TreesCastingLevelsProps, 'rounds' | 'fights' | 'mark'> {
  show: 'turn' | 'empty';
  names: string;
}

/**
 * Line colours in drawing order.
 *
 * @constant COLOURS
 * @type {readonly string[]}
 */
const COLOURS: readonly string[] = [
  'board',
  'copper',
  'magic',
  'silver',
  'gold',
  'wheat',
];

/**
 * Smallest value the ladder draws, which stands in for zero.
 *
 * @constant FLOOR
 * @type {number}
 */
const FLOOR = 0.01;

/**
 * Renders a ladder chart.
 *
 * @function ladder
 * @param {LadderInput} input - Chart input.
 * @returns {React.ReactElement} Chart.
 */
export function ladder(input: LadderInput): React.ReactElement {
  return (
    <div className={chartClass('chart ladder')}>
      <SvgTree node={ladderChart({ width: 960, height: 340, ...input })} />
    </div>
  );
}

/**
 * Colours lines in drawing order.
 *
 * @function coloured
 * @param {ReadonlyArray<Omit<LadderLineInput, 'colour'>>} lines - Lines.
 * @returns {LadderLineInput[]} Coloured lines.
 */
export function coloured(
  lines: ReadonlyArray<Omit<LadderLineInput, 'colour'>>,
): LadderLineInput[] {
  return lines.map((l, i) => ({ ...l, colour: COLOURS[i % COLOURS.length] }));
}

/**
 * Renders one rote stored at each level, one line per raise variant and one for the ceiling.
 *
 * @param {TreesRaiseChartProps} props - Rote, lines and labels.
 * @returns {React.ReactElement} Raise chart.
 */
export const TreesRaiseChart = (
  props: TreesRaiseChartProps,
): React.ReactElement => {
  const add = Number(props.add);
  const levels = Array.from({ length: Number(props.last) }, (_, i) => i + 1);
  const base = { level: 1, casts: Number(props.casts) };
  const perCast = Number(props.perCast);
  const flat: RaiseVariant = { loss: 'flat', stepOn: 'cast', add };
  const whole = props.show === 'rote';
  const plain: Rote = { ...base, perCast, step: 0 };
  return ladder({
    categories: levels.map(String),
    log: false,
    format: 'num1',
    yLabel: props.yLabel,
    xLabel: props.xLabel,
    ariaLabel: props.ariaLabel,
    lines: [
      ...coloured(
        props.lines.split(';').map((entry) => {
          const [name, loss, step] = entry.split(':');
          const rote: Rote = { ...base, perCast, step: Number(step) };
          const v: RaiseVariant = { ...flat, loss: loss as CastLoss };
          return {
            name,
            values: levels.map(
              (to) =>
                raisedTotal(rote, to, v) /
                (whole ? 1 : raisedCasts(rote, to, v)),
            ),
          };
        }),
      ),
      {
        name: props.ceiling,
        colour: 'ink-2',
        dashed: true,
        values: levels.map(
          (to) =>
            budgetCeiling(plain, to, add) /
            (whole ? 1 : raisedCasts(plain, to, flat)),
        ),
      },
    ],
  });
};

/**
 * Renders the gain per cast that pays back the cast loss, one line per count of levels raised.
 *
 * @param {TreesBreakEvenChartProps} props - Cast counts, levels raised and labels.
 * @returns {React.ReactElement} Break-even chart.
 */
export const TreesBreakEvenChart = ({
  casts,
  steps,
  yLabel,
  xLabel,
  ariaLabel,
}: TreesBreakEvenChartProps): React.ReactElement =>
  ladder({
    categories: numbers(casts).map(String),
    log: false,
    format: 'num0',
    yLabel,
    xLabel,
    ariaLabel,
    lines: coloured(
      numbers(steps).map((s) => ({
        name: `+${s}`,
        values: numbers(casts).map((c) => breakEvenGain(c, s) * 100),
      })),
    ),
  });

/**
 * Renders the share of builds that break a rule at each step gain.
 *
 * @param {TreesRulesChartProps} props - Gains, rule, price variant and labels.
 * @returns {React.ReactElement} Rule chart.
 */
export const TreesRulesChart = (
  props: TreesRulesChartProps,
): React.ReactElement => {
  const { spells } = loadTreesCorpus();
  const growth = fitGrowth(spells, DEFAULT_KNOBS, Number(props.pace));
  const last = Number(props.top);
  const gains = numbers(props.gains);
  const rotes = gains.map((g) => damageRotes(spells, DEFAULT_KNOBS, g));
  return ladder({
    categories: gains.map((g) => `+${Math.round(g * 100)}%`),
    log: false,
    format: 'num0',
    yLabel: props.yLabel,
    xLabel: props.xLabel,
    ariaLabel: props.ariaLabel,
    lines: coloured(
      RAISE_VARIANTS.filter((v) => v.add === Number(props.add)).map((v) => ({
        name: `${LOSS[v.loss]}, ${v.stepOn}`,
        values: rotes.map((rs) => {
          const r =
            props.rule === 'native'
              ? overNative(rs, growth, v, last)
              : overBudget(rs, v, last);
          return Math.max(FLOOR, (r.failed / r.checked) * 100);
        }),
      })),
    ),
  });
};

/**
 * Renders the damage of a turn or the turns to empty at every level.
 *
 * @param {TreesLevelsChartProps} props - Caster, placement and labels.
 * @returns {React.ReactElement} Per-level chart.
 */
export const TreesLevelsChart = (
  props: TreesLevelsChartProps,
): React.ReactElement => {
  const native = nativeByLevel(loadTreesCorpus().spells, DEFAULT_KNOBS);
  const rows = levelRows(casterKnobs(props));
  const [tall, wide, single] = props.names.split(';');
  const dart = Number(props.dart);
  const turn = props.show === 'turn';
  const lines: Omit<LadderLineInput, 'colour'>[] = [
    {
      name: tall,
      values: rows.map((r) =>
        turn
          ? Math.min(r.perTurn, r.tall.casts) * native[r.top]
          : Math.ceil(r.tall.casts / r.perTurn),
      ),
    },
    {
      name: wide,
      values: rows.map((r) =>
        turn
          ? Math.min(r.perTurn, r.wide.casts) * dart
          : Math.ceil(r.wide.casts / r.perTurn),
      ),
    },
    {
      name: single,
      dashed: true,
      values: rows.map((r) => (turn ? native[r.top] : null)),
    },
  ];
  return ladder({
    categories: rows.map((r) => String(r.level)),
    log: turn,
    format: 'num0',
    yLabel: props.yLabel,
    xLabel: props.xLabel,
    ariaLabel: props.ariaLabel,
    lines: coloured(lines),
  });
};
