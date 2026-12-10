/**
 * @fileoverview JSON file holding one array of rows, for the filesystem backend.
 *
 * @module lib/db/auth/fsJsonStore
 * @version 2.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { randomUUID } from 'crypto';
import fs from 'fs/promises';
import path from 'path';

/**
 * Directory the filesystem backend keeps runtime state in.
 *
 * @type {string}
 */
const RUNTIME_DIR = '.meta/runtime';

/**
 * Key of the queues on the global object, shared by every bundled copy of this module.
 *
 * @type {symbol}
 */
const QUEUES_KEY = Symbol.for('ikuisuus.auth.fsJsonStore.queues');

/**
 * Error codes Windows gives a rename while another handle has the file open.
 *
 * @type {Set<string | undefined>}
 */
const BUSY_CODES = new Set<string | undefined>(['EPERM', 'EACCES', 'EBUSY']);

/**
 * Waits in milliseconds before each retry of a busy rename.
 *
 * @type {number[]}
 */
const RENAME_RETRY_MS = [10, 25, 50, 100, 200];

/**
 * Global object as the holder of the queues.
 *
 * @property {Map<string, Promise<void>>} [QUEUES_KEY] - Queue tail of each file
 */
type QueueHost = typeof globalThis & {
  [QUEUES_KEY]?: Map<string, Promise<void>>;
};

/**
 * Returns the tail of the operation queue of each file, which never rejects.
 *
 * @returns {Map<string, Promise<void>>} Queue tails by file path
 */
function queueTails(): Map<string, Promise<void>> {
  const host: QueueHost = globalThis;
  host[QUEUES_KEY] ??= new Map<string, Promise<void>>();
  return host[QUEUES_KEY];
}

/**
 * New rows of a change and the value the change hands back.
 *
 * @template T, R
 * @property {T[]} rows - Rows to store
 * @property {R} result - Value for the caller
 */
export interface StoreChange<T, R> {
  rows: T[];
  result: R;
}

/**
 * Reads and replaces the rows of one JSON file, one operation at a time.
 *
 * @template T
 * @property {() => Promise<T[]>} read - Returns every row, or none when the file is absent
 * @property {(rows: T[]) => Promise<void>} write - Replaces every row
 * @property {<R>(mutate: (rows: T[]) => StoreChange<T, R>) => Promise<R>} update - Reads, changes and writes the rows with no other operation in between
 */
export interface FsJsonStore<T> {
  read: () => Promise<T[]>;
  write: (rows: T[]) => Promise<void>;
  update: <R>(mutate: (rows: T[]) => StoreChange<T, R>) => Promise<R>;
}

/**
 * Settles a queue tail whatever the outcome of the task before it.
 *
 * @returns {void}
 */
function settle(): void {}

/**
 * Runs a task after every earlier task on the same file.
 *
 * @template R
 * @param {string} filePath - File the task touches
 * @param {() => Promise<R>} task - Work to run
 * @returns {Promise<R>} Result of the task
 */
function enqueue<R>(filePath: string, task: () => Promise<R>): Promise<R> {
  const queues = queueTails();
  const next = (queues.get(filePath) ?? Promise.resolve()).then(task);
  queues.set(filePath, next.then(settle, settle));
  return next;
}

/**
 * Reads the rows of a file.
 *
 * @template T
 * @param {string} filePath - Absolute path
 * @returns {Promise<T[]>} The rows, or none when the file is absent
 * @throws {Error} When the file cannot be read or does not hold a JSON array
 */
async function readRows<T>(filePath: string): Promise<T[]> {
  let text: string;
  try {
    text = await fs.readFile(filePath, 'utf-8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
  const data: unknown = JSON.parse(text);
  if (!Array.isArray(data)) {
    throw new Error(`Not a JSON array: ${path.basename(filePath)}`);
  }
  return data;
}

/**
 * Renames a file, trying again while another handle keeps the target busy.
 *
 * @param {string} from - File to move
 * @param {string} to - Path to replace
 * @returns {Promise<void>}
 * @throws {Error} When the rename fails for another reason or stays busy
 */
async function renameWhenFree(from: string, to: string): Promise<void> {
  for (const wait of RENAME_RETRY_MS) {
    try {
      return await fs.rename(from, to);
    } catch (error) {
      if (!BUSY_CODES.has((error as NodeJS.ErrnoException).code)) throw error;
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
  }
  await fs.rename(from, to);
}

/**
 * Replaces the rows of a file through a temporary file and a rename.
 *
 * @template T
 * @param {string} filePath - Absolute path
 * @param {T[]} rows - Rows to store
 * @returns {Promise<void>}
 */
async function writeRows<T>(filePath: string, rows: T[]): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const temp = `${filePath}.${randomUUID()}.tmp`;
  await fs.writeFile(temp, JSON.stringify(rows, null, 2), {
    encoding: 'utf-8',
    mode: 0o600,
  });
  try {
    await renameWhenFree(temp, filePath);
  } catch (error) {
    await fs.rm(temp, { force: true });
    throw error;
  }
}

/**
 * Makes a store over one file of the runtime directory.
 *
 * @template T
 * @param {string} fileName - File name inside the runtime directory
 * @returns {FsJsonStore<T>} The store
 */
export function createFsJsonStore<T>(fileName: string): FsJsonStore<T> {
  const filePath = path.resolve(process.cwd(), RUNTIME_DIR, fileName);

  return {
    read: () => enqueue(filePath, () => readRows<T>(filePath)),
    write: (rows) => enqueue(filePath, () => writeRows(filePath, rows)),
    update: (mutate) =>
      enqueue(filePath, async () => {
        const change = mutate(await readRows<T>(filePath));
        await writeRows(filePath, change.rows);
        return change.result;
      }),
  };
}
