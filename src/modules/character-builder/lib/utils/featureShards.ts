/**
 * @fileoverview Fetches vocation and specialization feature shards from the
 * content-shards API.
 *
 * @module modules/character-builder/lib/utils/featureShards
 * @version 1.0.0
 * @author Typeir
 * @since 2026-05-12
 */

import { fetcher } from '@/lib/fetch/fetcher';
import { urlForContentShard } from '@/lib/fetch/swrKeys';
import { buildFeatureShards } from '@/modules/character-builder/application/builderCore/builderMutations';
import type { ContentShardResponse } from '@/lib/types/api';
import type { CharacterShard } from '@/lib/types/character';
import type { FeatureEntry } from '@/lib/types/vocations';

/**
 * Fetches feature shards for a vocation or specialization from
 * `/api/content-shards/{endpoint}/{slug}` and assembles them into
 * {@link CharacterShard} objects.
 *
 * @async
 * @function fetchFeatureShards
 * @param {string} slug - Vocation or specialization slug (used in the URL and shard `id`)
 * @param {string} file - Full metadata file path (e.g. `src/content/en/character-creation/vocations/warlock/main.mdx`); used as `sourceFile` on each returned shard
 * @param {FeatureEntry[]} features - Feature list from vocation or specialization metadata
 * @param {'vocation-feature'|'specialization-feature'} category - Shard category tag
 * @param {'vocations'|'specializations'} endpoint - API endpoint segment
 * @param {string} locale - Content locale
 * @returns {Promise<CharacterShard[]>} Resolved feature shards; empty array on error
 */
export async function fetchFeatureShards(
  slug: string,
  file: string,
  features: FeatureEntry[],
  category: 'vocation-feature' | 'specialization-feature',
  endpoint: 'vocations' | 'specializations',
  locale: string,
): Promise<CharacterShard[]> {
  try {
    const data = await fetcher<ContentShardResponse>(
      urlForContentShard(endpoint, slug, locale),
    );
    return buildFeatureShards(slug, file, features, category, data.shards ?? []);
  } catch {
    return [];
  }
}
