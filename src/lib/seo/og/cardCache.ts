/**
 * @fileoverview Disk cache of rendered OG cards, keyed by everything a card is drawn from.
 *
 * @module lib/seo/og/cardCache
 * @version 1.0.0
 * @author Typeir
 * @since 2026-11-28
 */

import { createHash } from 'crypto';
import { mkdir, readdir, readFile, rename, rm, writeFile } from 'fs/promises';
import path from 'path';

/** Environment variable that overrides the cache directory. */
const CACHE_DIR_VARIABLE = 'OG_CARD_CACHE_DIR';

/** Hex characters kept from the key digest. */
const KEY_LENGTH = 16;

/**
 * Inputs a card is drawn from.
 *
 * @interface CardKeyInput
 * @property {string | undefined} versionHash - Content hash of the card's metadata record.
 * @property {string | undefined} sourceVersion - Hash of the card rendering source, set at build time.
 * @property {(Uint8Array | undefined)[]} pictures - Bytes of each picture on the card, in a fixed order.
 */
export interface CardKeyInput {
  versionHash: string | undefined;
  sourceVersion: string | undefined;
  pictures: (Uint8Array | undefined)[];
}

/**
 * Address of one cached card.
 *
 * @interface CardAddress
 * @property {string} path - Library slug path of the page, e.g. `items/heirlooms/deep-dredge`.
 * @property {string} key - Cache key from `cardCacheKey`.
 */
export interface CardAddress {
  path: string;
  key: string;
}

/**
 * Returns the directory cached cards are stored in.
 *
 * @returns {string} `OG_CARD_CACHE_DIR`, else `.cache/og-cards` under the working directory.
 */
export function cardCacheDir(): string {
  return (
    process.env[CACHE_DIR_VARIABLE] ||
    path.join(process.cwd(), '.cache', 'og-cards')
  );
}

/**
 * Computes the cache key of a card.
 *
 * @param {CardKeyInput} input - Everything the card is drawn from.
 * @returns {string | null} 16 hex characters, or null when the content hash or source version is unknown.
 */
export function cardCacheKey(input: CardKeyInput): string | null {
  if (!input.versionHash || !input.sourceVersion) return null;

  const hash = createHash('sha256');
  hash.update(`${input.sourceVersion}\n${input.versionHash}\n`);
  for (const picture of input.pictures) {
    hash.update(picture ? `${picture.byteLength}:` : 'none:');
    if (picture) hash.update(picture);
  }
  return hash.digest('hex').slice(0, KEY_LENGTH);
}

/** Shape of one path segment or key that may become part of a cache file name. */
const SAFE_NAME = /^[a-z0-9][a-z0-9._-]*$/i;

/**
 * Error thrown for a card address that would leave the cache directory.
 *
 * @class UnsafeCardAddressError
 * @augments Error
 */
class UnsafeCardAddressError extends Error {}

/**
 * Builds the cache file path of a card.
 *
 * @param {CardAddress} address - Card address.
 * @returns {string} Absolute path of `<path>.<key>.jpg`.
 * @throws {UnsafeCardAddressError} When a segment or the key is empty, a dot segment, or holds a separator.
 */
function cardFile(address: CardAddress): string {
  const segments = address.path.split('/');
  const safe =
    segments.length > 0 &&
    [...segments, address.key].every(
      (name) => SAFE_NAME.test(name) && !name.includes('..'),
    );
  if (!safe) throw new UnsafeCardAddressError(address.path);

  const leaf = segments.pop() ?? '';
  return path.join(cardCacheDir(), ...segments, `${leaf}.${address.key}.jpg`);
}

/**
 * Reads a cached card.
 *
 * @param {CardAddress} address - Card address.
 * @returns {Promise<Uint8Array<ArrayBuffer> | undefined>} JPEG bytes, or undefined on a miss.
 */
export async function readCachedCard(
  address: CardAddress,
): Promise<Uint8Array<ArrayBuffer> | undefined> {
  try {
    return new Uint8Array(await readFile(cardFile(address)));
  } catch {
    return undefined;
  }
}

/**
 * Removes the cached cards of a page that were stored under another key.
 *
 * @param {CardAddress} address - Card address whose key is kept.
 * @returns {Promise<void>}
 */
async function removeStaleCards(address: CardAddress): Promise<void> {
  const dir = path.dirname(cardFile(address));
  const keep = path.basename(cardFile(address));
  const stem = keep.slice(0, keep.length - `${address.key}.jpg`.length);
  const names = await readdir(dir);

  await Promise.all(
    names
      .filter(
        (name) =>
          name !== keep &&
          name.startsWith(stem) &&
          name.length === keep.length,
      )
      .map((name) => rm(path.join(dir, name), { force: true })),
  );
}

/**
 * Stores a rendered card and drops the page's older cards.
 *
 * @param {CardAddress} address - Card address.
 * @param {Uint8Array} jpeg - JPEG bytes.
 * @returns {Promise<void>} Resolves when stored; a failed write or an unsafe address is ignored.
 */
export async function writeCachedCard(
  address: CardAddress,
  jpeg: Uint8Array,
): Promise<void> {
  let temporary = '';

  try {
    const file = cardFile(address);
    temporary = `${file}.${process.pid}.tmp`;
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(temporary, jpeg);
    await rename(temporary, file);
    await removeStaleCards(address);
  } catch {
    if (temporary) await rm(temporary, { force: true }).catch(() => undefined);
  }
}
