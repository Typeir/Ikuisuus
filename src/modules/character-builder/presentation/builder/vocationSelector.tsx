/**
 * @fileoverview Vocation Selector Component
 * @description Renders bloodline, vocation, and specialization selection.
 *
 * @module modules/character-builder/presentation/builder/vocationSelector
 * @version 7.0.0
 * @author Typeir
 * @since 2026-05-08
 */

'use client';

import { Skeleton } from '@/lib/components/skeleton/skeleton';
import { FilterSelect } from '@/lib/components/ui/filterSelect';
import { useVocationMetadata } from '@/lib/hooks/data/useVocationMetadata';
import { useVocationBaseSync } from './useVocationBaseSync';
import type { VocationEntry } from '@/lib/types/character';
import { trackBuilderTask } from '@/modules/character-builder/application/builderCore/builderActivity';
import {
  bloodlinePatch,
  patchVocationAt,
  specializationEntryPatch,
  vocationEntryPatch,
} from '@/modules/character-builder/application/builderCore/builderMutations';
import {
  useSheetData,
  useSheetEditing,
  useSheetMutators,
} from '@/modules/character-builder/application/context/activeSheetContext';
import { createEmptyVocationEntry } from '@/modules/character-builder/lib/utils/characterStorage';
import { fetchFeatureShards } from '@/modules/character-builder/lib/utils/featureShards';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { BoonPicker } from './boonPicker';
import { IdentityRows } from './identityRows';
import { SummaryBar } from './summaryBar';
import { VocationEntryBlock } from './vocationEntryBlock';
import { IconButton } from '@/lib/components/ui/iconButton';
import styles from './vocationSelector.module.scss';

/**
 * Props for the VocationSelector component.
 *
 * @interface VocationSelectorProps
 * @property {boolean} [showBoonPicker] - Whether to render the BoonPicker beneath the selectors (default `true`)
 */
export interface VocationSelectorProps {
  showBoonPicker?: boolean;
}

/**
 * Converts a slug/title pair to a FilterSelect option.
 *
 * @function toOpt
 * @param {{ slug: string; title: string }} item - Source item
 * @returns {{ value: string; label: string }} Option object
 */
function toOpt(item: { slug: string; title: string }): {
  value: string;
  label: string;
} {
  return { value: item.slug, label: item.title };
}

/**
 * Selector panel for bloodline and multiple vocations.
 *
 * @component
 * @param {VocationSelectorProps} props - Component props
 * @param {boolean} [props.showBoonPicker=true] - Whether to render the BoonPicker beneath the selectors (default `true`)
 * @returns {JSX.Element} Rendered selector panel
 */
export const VocationSelector: React.FC<VocationSelectorProps> = ({
  showBoonPicker = true,
}) => {
  const t = useTranslations('characterSheet');
  const locale = useLocale();
  const data = useSheetData();
  const editing = useSheetEditing();
  const { patch: onChange } = useSheetMutators();
  const {
    bloodlineSlug,
    vocations,
    selectedBoons,
    boonBudget,
  } = data;
  const bloodlineTitle = data.bloodlineTitle || '';
  const { bloodlines, vocOptions, specs, isLoading } = useVocationMetadata(
    editing,
    locale,
  );
  const [collapsed, setCollapsed] = useState(true);

  useEffect(() => {
    setCollapsed(!editing);
  }, [editing]);

  const summaryBar = (
    <SummaryBar
      collapsed={collapsed}
      onToggle={() => setCollapsed((c) => !c)}
      bloodlineTitle={bloodlineTitle}
      vocations={vocations}
    />
  );

  const handleBloodlineChange = useCallback(
    (slug: string) => {
      onChange(bloodlinePatch(slug, bloodlines.find((b) => b.slug === slug)));
    },
    [bloodlines, onChange],
  );

  const patchVocationEntry = useCallback(
    (index: number, patch: Partial<VocationEntry>) => {
      onChange({ vocations: patchVocationAt(vocations, index, patch) });
    },
    [vocations, onChange],
  );

  useVocationBaseSync(vocOptions);

  const handleVocationChange = useCallback(
    async (index: number, slug: string) => {
      const voc = vocOptions.find((v) => v.slug === slug);
      const vocationFeatures = voc
        ? await trackBuilderTask(
            fetchFeatureShards(
              slug,
              voc.file,
              voc.features,
              'vocation-feature',
              'vocations',
              locale,
            ),
          )
        : [];
      patchVocationEntry(index, vocationEntryPatch(slug, voc, vocationFeatures));
    },
    [vocOptions, locale, patchVocationEntry],
  );

  const handleSpecChange = useCallback(
    async (index: number, slug: string) => {
      const spec = specs.find((s) => s.slug === slug);
      const specializationFeatures = spec
        ? await trackBuilderTask(
            fetchFeatureShards(
              slug,
              spec.file,
              spec.features,
              'specialization-feature',
              'specializations',
              locale,
            ),
          )
        : [];
      patchVocationEntry(
        index,
        specializationEntryPatch(slug, spec, specializationFeatures),
      );
    },
    [specs, locale, patchVocationEntry],
  );

  const handleLevelChange = useCallback(
    (index: number, value: number) => {
      patchVocationEntry(index, { level: Math.max(1, value) });
    },
    [patchVocationEntry],
  );

  const handleAddVocation = useCallback(() => {
    onChange({ vocations: [...vocations, createEmptyVocationEntry()] });
  }, [vocations, onChange]);

  const handleRemoveVocation = useCallback(
    (index: number) => {
      onChange({ vocations: vocations.filter((_, i) => i !== index) });
    },
    [vocations, onChange],
  );

  const identityRows = (
    <IdentityRows
      bloodlineSlug={bloodlineSlug}
      bloodlineTitle={bloodlineTitle}
      vocations={vocations}
    />
  );

  if (!editing) {
    return (
      <div
        className={styles.vocationSelector}
        aria-label={t('ariaVocationSelectorView')}>
        {identityRows}
      </div>
    );
  }

  return (
    <div
      className={styles.vocationSelector}
      aria-label={t('ariaVocationSelector')}>
      {identityRows}
      <div className={styles.summaryPanel}>
        {summaryBar}
        {!collapsed && (
          <div className={styles.summaryBody}>
            <div className={styles.selectorRow}>
              <span className={styles.selectorLabel}>{t('colBloodline')}</span>
              <div
                className={styles.selectorInput}
                data-testid='builder-bloodline'
                data-screenshot-action='select-bloodline'>
                {isLoading ? (
                  <Skeleton variant='button' height='26px' />
                ) : (
                  <FilterSelect
                    id='bloodline-select'
                    value={bloodlineSlug ?? ''}
                    options={bloodlines.map(toOpt)}
                    onChange={handleBloodlineChange}
                    placeholder={t('selectBloodline')}
                    searchable
                    size='sm'
                    ariaLabel={t('colBloodline')}
                  />
                )}
              </div>
            </div>

            <div className={styles.entriesRowMulti}>
              {vocations.map((entry, index) => (
                <VocationEntryBlock
                  key={index}
                  entry={entry}
                  index={index}
                  isOnlyEntry={vocations.length === 1}
                  vocOptions={vocOptions}
                  specs={specs}
                  metaLoading={isLoading}
                  onVocationChange={handleVocationChange}
                  onSpecChange={handleSpecChange}
                  onLevelChange={handleLevelChange}
                  onRemove={handleRemoveVocation}
                />
              ))}
            </div>

            <span
              data-testid='builder-vocation-add'
              data-screenshot-action='add-vocation'>
              <IconButton
                kind='add'
                dashed
                size='s'
                onClick={handleAddVocation}
                className={styles.addVocationBtn}>
                {t('addVocation')}
              </IconButton>
            </span>
          </div>
        )}
      </div>

      {!collapsed && bloodlineSlug && showBoonPicker && (
        <BoonPicker
          bloodlineSlug={bloodlineSlug}
          selectedBoons={selectedBoons}
          boonBudget={boonBudget}
          onToggle={(boons) => onChange({ selectedBoons: boons })}
          locale={locale}
        />
      )}
    </div>
  );
};
