/**
 * @fileoverview Table of every material page.
 * @description Loads material metadata and draws it with MetadataTable.
 *
 * @module src/modules/metadata-tables/presentation/MaterialTable/MaterialTable
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-29
 *
 * @example
 * <MaterialTable />
 */
'use client';

import MetadataTable from '@/lib/components/mdx/metadataTables/metadataTable';
import { MetadataTableSkeleton } from '@/lib/components/mdx/metadataTables/metadataTableSkeleton';
import { REGEX_EXTENSION, stripContentSuffix } from '@/lib/constants/content';
import { useMetadataTableData } from '@/modules/metadata-tables/application/hooks/useMetadataTableData';
import { fetchMaterialMetadata } from '@/modules/metadata-tables/infrastructure/api-clients/metadataTableClient';
import { buildMaterialColumns } from '@/modules/metadata-tables/presentation/MaterialTable/MaterialTable.columns';
import { useTranslations } from 'next-intl';
import { useParams } from 'next/navigation';
import tableStatus from '../tableStatus.module.scss';

/**
 * A material row as the API returns it.
 *
 * @property {string} slug - Page slug
 * @property {string} title - Material name
 * @property {string[]} [forms] - Forms the material has
 * @property {string} [quality] - Quality rung
 * @property {string} [availability] - Where the material is found
 * @property {string} [price] - Price as the page writes it
 * @property {string} [weight] - Burden in its native unit
 */
type MaterialRow = {
  slug: string;
  title: string;
  forms?: string[];
  quality?: string;
  availability?: string;
  price?: string;
  weight?: string;
  [key: string]: unknown;
};

/**
 * Props of the material table.
 *
 * @property {string} [locale] - Locale to load instead of the route's
 */
type MaterialTableProps = {
  locale?: string;
};

/**
 * Draws the table of materials.
 *
 * @param {MaterialTableProps} props - Table props
 * @returns {JSX.Element} Table, skeleton, error or empty state
 */
const MaterialTable = ({ locale: localeProp }: MaterialTableProps = {}) => {
  const t = useTranslations('tables.materials');
  const tColumns = useTranslations('tables.materials.columns');
  const tCommon = useTranslations('common');
  const params = useParams();
  const locale = localeProp || (params?.locale as string) || 'en';
  const { data, loading, error } = useMetadataTableData<MaterialRow>(
    fetchMaterialMetadata,
    locale,
    'materials',
  );

  if (loading) {
    return (
      <MetadataTableSkeleton
        rows={10}
        columns={6}
        filters={[{ label: 'Form', type: 'select' }]}
      />
    );
  }

  if (error) {
    return (
      <div className={`${tableStatus.status} ${tableStatus.error}`}>
        {tCommon('error')}: {error}
      </div>
    );
  }

  if (data.length === 0) {
    return <div className={tableStatus.status}>{t('noMaterials')}</div>;
  }

  return (
    <MetadataTable
      searchScope='materials'
      data={data}
      columns={buildMaterialColumns(tColumns)}
      getRowSlug={(row) =>
        `/items/materials/${stripContentSuffix(row.slug.replace(REGEX_EXTENSION, ''))}`
      }
      searchKeys={['title', 'forms', 'quality', 'availability']}
      defaultSort={{ key: 'title', direction: 'asc' }}
    />
  );
};

export default MaterialTable;
