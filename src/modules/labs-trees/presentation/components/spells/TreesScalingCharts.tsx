/**
 * @fileoverview Cantrip and raised-cast scaling views of the labs casting page.
 *
 * @module modules/labs-trees/presentation/components/spells/TreesScalingCharts
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

import { NUM_CELL, Table } from '@/modules/labs/presentation/stopgaps/Table';
import { fitGrowth, nativeByLevel } from '../../../domain/spells/castingRules';
import {
  bestTurn,
  castsPerTurn,
  castsWithin,
  limitAt,
  parseLimit,
  parsePlacements,
  topSpellLevel,
} from '../../../domain/spells/celerity';
import { parseTargets } from '../../../domain/spells/health';
import { DEFAULT_KNOBS } from '../../../domain/spells/model';
import {
  raisedCasts,
  raisedTotal,
  rotePrice,
} from '../../../domain/spells/raise';
import {
  addedCast,
  cantripAt,
  fitLine,
  reach,
} from '../../../domain/spells/scaling';
import { peerCasts } from '../../../domain/spells/sizing';
import { loadTreesCorpus } from '../../../infrastructure/treesSource';
import { coloured, ladder, type ChartLabels } from './TreesCastingCharts';
import { num, numbers, numCells, numHeads } from './TreesCastingTables';

/**
 * Props of the cantrip chart.
 *
 * @property {string} steps - Step sets as `name:levels` joined by `;`.
 * @property {string} gain - Share of the base one step adds.
 * @property {string} dart - Damage of one cast of the 1st-level rote.
 * @property {string} placement - One placement in the `parsePlacements` format.
 * @property {string} perUse - Extra casts one use burns.
 * @property {string} add - Attunement a rote costs above its level.
 * @property {string} limit - Attunement limit steps in the `parseLimit` format.
 * @property {string} levels - Last vocation level.
 * @property {string} names - Names of the one-cast, mass-cast and typical-cast lines, joined by `;`.
 */
export interface TreesCantripChartProps extends ChartLabels {
  steps: string;
  gain: string;
  dart: string;
  placement: string;
  perUse: string;
  add: string;
  limit: string;
  levels: string;
  names: string;
}

/**
 * Props of the reach chart.
 *
 * @property {string} perCast - Damage of one cast at spell level 1.
 * @property {string} adds - Casts' worth one level adds, one line each, joined by commas.
 * @property {string} top - Highest spell level.
 * @property {string} pace - Character levels per spell level.
 * @property {string} names - Names of the fit, median and matched-growth lines, joined by `;`.
 */
export interface TreesReachChartProps extends ChartLabels {
  perCast: string;
  adds: string;
  top: string;
  pace: string;
  names: string;
}

/**
 * Props of the reach table.
 *
 * @property {string} perCast - Damage of one cast at spell level 1.
 * @property {string} casts - Casts of the rote at spell level 1.
 * @property {string} step - Casts' worth one level adds as written.
 * @property {string} top - Highest spell level.
 * @property {string} pace - Character levels per spell level.
 */
export interface TreesReachTableProps {
  perCast: string;
  casts: string;
  step: string;
  top: string;
  pace: string;
}

/**
 * Props of the limit chart.
 *
 * @property {string} pace - Vocation levels per spell level.
 * @property {string} cap - Highest spell level.
 * @property {string} placement - One placement in the `parsePlacements` format.
 * @property {string} perUse - Extra casts one use burns.
 * @property {string} add - Attunement a rote costs above its level.
 * @property {string} limits - Attunement limits on the x axis, joined by commas.
 * @property {string} at - Vocation levels to draw, joined by commas.
 * @property {string} [peer] - Peer in the `parseTargets` format that sizes the native cast, the spell read when absent.
 */
export interface TreesLimitChartProps extends ChartLabels {
  pace: string;
  cap: string;
  placement: string;
  perUse: string;
  add: string;
  limits: string;
  at: string;
  peer?: string;
}

/**
 * Reads the damage fit by spell level, grown from the 1st-level median.
 *
 * @function fitByLevel
 * @param {number} top - Highest spell level.
 * @param {number} pace - Character levels per spell level.
 * @returns {{fit: number[], native: Record<number, number>, growth: number}} Fit line, medians and growth.
 */
export function fitByLevel(
  top: number,
  pace: number,
): { fit: number[]; native: Record<number, number>; growth: number } {
  const { spells } = loadTreesCorpus();
  const native = nativeByLevel(spells, DEFAULT_KNOBS);
  const growth = fitGrowth(spells, DEFAULT_KNOBS, pace);
  return { fit: fitLine(native[1], growth, top), native, growth };
}

/**
 * Renders a cantrip under each step set against casts of a 1st-level rote.
 *
 * @param {TreesCantripChartProps} props - Step sets, caster and labels.
 * @returns {React.ReactElement} Cantrip chart.
 */
export const TreesCantripChart = (
  props: TreesCantripChartProps,
): React.ReactElement => {
  const native = nativeByLevel(loadTreesCorpus().spells, DEFAULT_KNOBS);
  const levels = Array.from({ length: Number(props.levels) }, (_, i) => i + 1);
  const [placement] = parsePlacements(props.placement);
  const limit = parseLimit(props.limit);
  const dart = Number(props.dart);
  const [one, mass, typical] = props.names.split(';');
  const massCasts = (level: number): number =>
    castsWithin(
      castsPerTurn(placement, level, Number(props.perUse)),
      rotePrice(1, Number(props.add)),
      limitAt(limit, level),
    );
  return ladder({
    categories: levels.map(String),
    log: false,
    format: 'num0',
    yLabel: props.yLabel,
    xLabel: props.xLabel,
    ariaLabel: props.ariaLabel,
    lines: coloured([
      ...props.steps.split(';').map((entry) => {
        const [name, at] = entry.split(':');
        return {
          name,
          values: levels.map((l) =>
            cantripAt(native[0], numbers(at), Number(props.gain), l),
          ),
        };
      }),
      { name: one, values: levels.map(() => dart) },
      { name: mass, values: levels.map((l) => massCasts(l) * dart) },
      { name: typical, dashed: true, values: levels.map(() => native[1]) },
    ]),
  });
};

/**
 * Renders one raised cast against the native cast of each spell level.
 *
 * @param {TreesReachChartProps} props - Cast, step lines and labels.
 * @returns {React.ReactElement} Reach chart.
 */
export const TreesReachChart = (
  props: TreesReachChartProps,
): React.ReactElement => {
  const top = Number(props.top);
  const { fit, native, growth } = fitByLevel(top, Number(props.pace));
  const perCast = Number(props.perCast);
  const levels = Array.from({ length: top }, (_, i) => i + 1);
  const [fitName, medianName, matchedName] = props.names.split(';');
  return ladder({
    categories: levels.map(String),
    log: true,
    format: 'num0',
    yLabel: props.yLabel,
    xLabel: props.xLabel,
    ariaLabel: props.ariaLabel,
    lines: coloured([
      { name: fitName, values: levels.map((l) => fit[l]) },
      { name: medianName, dashed: true, values: levels.map((l) => native[l]) },
      ...numbers(props.adds).map((step) => ({
        name: `+${step} a level`,
        values: levels.map((l) => addedCast(perCast, step, l)),
      })),
      {
        name: matchedName,
        values: levels.map((l) => perCast * growth ** (l - 1)),
      },
    ]),
  });
};

/**
 * Renders what a 1st-level cast needs per level raised to reach the native cast of each spell level.
 *
 * @param {TreesReachTableProps} props - Rote as written and the spell levels.
 * @returns {React.ReactElement} Reach table.
 */
export const TreesReachTable = (
  props: TreesReachTableProps,
): React.ReactElement => {
  const { fit } = fitByLevel(Number(props.top), Number(props.pace));
  const perCast = Number(props.perCast);
  const step = Number(props.step);
  const rote = {
    level: 1,
    casts: Number(props.casts),
    perCast,
    step: perCast * step,
  };
  const flat = { loss: 'flat', stepOn: 'cast', add: 1 } as const;
  return (
    <Table>
      {numHeads([
        'Stored at',
        'Native cast',
        'One cast as written',
        'Share of native',
        'Casts kept',
        'Whole rote as written',
        'Share of native',
        'Step needed, casts a level',
        'Factor needed a level',
      ])}
      <tbody>
        {reach(perCast, fit).map((r) => {
          const cast = addedCast(perCast, step, r.level);
          const whole = raisedTotal(rote, r.level, flat);
          return (
            <tr key={r.level}>
              <td className={NUM_CELL}>{r.level}</td>
              {numCells([
                num(r.target),
                num(cast),
                `${Math.round((cast / r.target) * 100)}%`,
                raisedCasts(rote, r.level, flat),
                num(whole),
                `${Math.round((whole / r.target) * 100)}%`,
                num(r.step),
                r.factor.toFixed(2),
              ])}
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
};

/**
 * Renders the best single-spell turn against the attunement limit, one line per vocation level.
 *
 * @param {TreesLimitChartProps} props - Caster, placement, limits and labels.
 * @returns {React.ReactElement} Limit chart.
 */
export const TreesLimitChart = (
  props: TreesLimitChartProps,
): React.ReactElement => {
  const native = props.peer
    ? peerCasts(parseTargets(props.peer)[0], Number(props.cap))
    : nativeByLevel(loadTreesCorpus().spells, DEFAULT_KNOBS);
  const [placement] = parsePlacements(props.placement);
  const limits = numbers(props.limits);
  return ladder({
    categories: limits.map(String),
    log: true,
    format: 'num0',
    yLabel: props.yLabel,
    xLabel: props.xLabel,
    ariaLabel: props.ariaLabel,
    lines: coloured(
      numbers(props.at).map((level) => ({
        name: `level ${level}`,
        values: limits.map(
          (x) =>
            bestTurn(
              native,
              topSpellLevel(level, Number(props.pace), Number(props.cap)),
              castsPerTurn(placement, level, Number(props.perUse)),
              Number(props.add),
              x,
            ).damage,
        ),
      })),
    ),
  });
};
