/**
 * @fileoverview Chart that places a material on the quality grades.
 * @description Maps the quality to chart input and renders the tree.
 *
 * @module modules/library/presentation/components/slots/item/MaterialChart
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-29
 */

'use client';

import { ladderChart } from '@/modules/labs-economy/domain/charts/ladder';
import {
  chartClass,
  SvgTree,
} from '@/modules/labs-economy/presentation/charts/SvgTree';
import { materialLadder } from '@/modules/library/domain/materialChart';
import {
  gradeIndex,
  MATERIAL_GRADES,
} from '@/modules/library/domain/materialGrades';
import { useTranslations } from 'next-intl';
import React from 'react';

/**
 * Props of the material chart.
 *
 * @property {unknown} quality - Quality slot value of the material
 */
export interface MaterialChartProps {
  quality: unknown;
}

/**
 * Draws the grades with the grade of the material marked.
 *
 * @param {MaterialChartProps} props - Chart props
 * @returns {JSX.Element | null} Figure, or null when the quality names no grade
 */
const MaterialChart: React.FC<MaterialChartProps> = ({ quality }) => {
  const t = useTranslations('library.material');
  const at = gradeIndex(quality);
  if (at < 0) return null;
  const node = ladderChart(
    materialLadder({
      grades: MATERIAL_GRADES,
      at,
      words: {
        title: t('chartTitle'),
        axis: t('lethality'),
        line: t('drops'),
        grade: (grade) => t(`grades.${grade.name}`),
        band: (grade) =>
          t(grade.from === grade.to ? 'tier' : 'tiers', {
            from: grade.from,
            to: grade.to,
          }),
      },
    }),
  );
  return (
    <figure className={chartClass('chart ladder')} data-material-chart>
      <SvgTree node={node} />
    </figure>
  );
};

MaterialChart.displayName = 'MaterialChart';

export default MaterialChart;
