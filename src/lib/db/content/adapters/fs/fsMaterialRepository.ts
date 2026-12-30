/**
 * @fileoverview Filesystem Material Repository
 * @description Implements `MaterialRepository` by reading `.metadata.json` sidecar
 * files from `src/content/{locale}/items/materials/`.
 *
 * @module lib/db/content/adapters/fs/fsMaterialRepository
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-29
 */

import 'server-only';

import path from 'path';
import type { MaterialRepository } from '../../repositories/materialRepository';
import type { MaterialMetadata } from '../../schemas/materialMetadata';
import { FsMetadataRepository } from './FsMetadataRepository';

/**
 * Filesystem-backed material repository.
 *
 * @class FsMaterialRepository
 * @extends {FsMetadataRepository<MaterialMetadata>}
 * @implements {MaterialRepository}
 *
 * @description
 * Reads `.metadata.json` sidecar files from `items/materials/`.
 */
class FsMaterialRepository
  extends FsMetadataRepository<MaterialMetadata>
  implements MaterialRepository
{
  constructor() {
    super(path.join('items', 'materials'));
  }
}

/** @type {MaterialRepository} */
export const fsMaterialRepository: MaterialRepository = new FsMaterialRepository();
