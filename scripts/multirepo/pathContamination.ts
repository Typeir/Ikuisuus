/**
 * @fileoverview Detects machine PATH entries copied into the user PATH, the damage `setx PATH "%PATH%;..."` leaves.
 *
 * @module scripts/multirepo/pathContamination
 * @author Typeir
 *
 * @version 1.0.0
 * @since 2026-12-06
 * @deprecated A Glaux TUI over Google `repo` or another multirepo manager replaces the in-house `ik`.
 * @todo Replace `ik` with a Glaux TUI over Google `repo` or another multirepo manager.
 */

/**
 * How many copied entries the message names before it stops listing.
 */
const SAMPLE_SIZE = 2;

/**
 * Splits a raw `;`-separated PATH value into its non-empty entries.
 *
 * @param {string} raw - PATH value as the registry returns it.
 * @returns {string[]} The entries in order.
 */
export function splitPath(raw: string): string[] {
  return raw
    .trim()
    .split(';')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

/**
 * Reduces a PATH entry to the form two spellings of one folder share.
 *
 * @param {string} entry - One PATH entry.
 * @returns {string} The entry lowercased, with trailing slashes removed.
 */
export function normalizePathEntry(entry: string): string {
  return entry.trim().replace(/[\\/]+$/, '').toLowerCase();
}

/**
 * Describes the machine PATH entries the user PATH repeats, or returns null when it repeats none.
 *
 * @param {string[]} userEntries - Entries of the user PATH.
 * @param {string[]} machineEntries - Entries of the machine PATH.
 * @returns {string | null} A sentence naming the copied entries, or null.
 */
export function describeMachineContamination(
  userEntries: readonly string[],
  machineEntries: readonly string[],
): string | null {
  const machine = new Set(machineEntries.map(normalizePathEntry));
  const copied = userEntries.filter((entry) =>
    machine.has(normalizePathEntry(entry)),
  );
  if (copied.length === 0) return null;

  const sample = copied.slice(0, SAMPLE_SIZE).join(', ');
  const more = copied.length > SAMPLE_SIZE ? ', ...' : '';
  const noun = copied.length === 1 ? 'entry' : 'entries';
  return `Your user PATH repeats ${copied.length} machine PATH ${noun} (${sample}${more}).`;
}
