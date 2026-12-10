/**
 * @fileoverview Unit tests for the command-line entry of the master-user seed script.
 *
 * @module tests/unit/scripts/auth/seedAdmin.cli.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { fsUserAdapter } from '@/lib/db/auth/fsUserAdapter';
import { fileURLToPath } from 'url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const TEST_SECRET = 'test-passphrase-value';

const SCRIPT_PATH = fileURLToPath(
  new URL('../../../../scripts/auth/seedAdmin.ts', import.meta.url),
);

const log = vi.hoisted(() => ({ message: vi.fn(), error: vi.fn() }));

const readCredentials = vi.hoisted(() => vi.fn());

vi.mock('@/lib/logging/logger', () => ({ createLogger: () => log }));

vi.mock('../../../../scripts/auth/adminSeed', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../../../scripts/auth/adminSeed')>();
  readCredentials.mockImplementation(actual.readAdminCredentials);
  return { ...actual, readAdminCredentials: readCredentials };
});

vi.mock('@/lib/db/auth/fsSessionAdapter', () => ({
  fsSessionAdapter: { deleteForUser: vi.fn() },
}));

vi.mock('@/lib/db/auth/fsUserAdapter', () => ({
  fsUserAdapter: {
    findByUsername: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    listAll: vi.fn(),
    delete: vi.fn(),
  },
}));

describe('seedAdmin command-line entry', () => {
  const argv = process.argv;
  let exit: ReturnType<typeof vi.spyOn>;

  /**
   * Loads the script afresh as Node would when it runs the given path.
   *
   * @param {string[]} args - Process arguments after the Node binary
   * @returns {Promise<void>}
   */
  const runAs = async (args: string[]): Promise<void> => {
    process.argv = [argv[0], ...args];
    vi.resetModules();
    await import('../../../../scripts/auth/seedAdmin');
  };

  beforeEach(() => {
    vi.spyOn(process, 'cwd').mockReturnValue('/test-no-such-directory');
    exit = vi
      .spyOn(process, 'exit')
      .mockImplementation((() => undefined) as never);
    vi.stubEnv('METADATA_BACKEND', 'fs');
    vi.stubEnv('ADMIN_NAME', 'Test-Master');
    vi.stubEnv('ADMIN_PASSWORD', TEST_SECRET);
  });

  afterEach(() => {
    process.argv = argv;
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    log.message.mockReset();
    log.error.mockReset();
    readCredentials.mockClear();
    vi.mocked(fsUserAdapter.findByUsername).mockReset();
    vi.mocked(fsUserAdapter.create).mockReset();
  });

  it('seeds and logs the backend when run as the main script', async () => {
    vi.mocked(fsUserAdapter.findByUsername).mockResolvedValue(null);

    await runAs([SCRIPT_PATH]);

    await vi.waitFor(() =>
      expect(log.message).toHaveBeenCalledWith('Master user written.', {
        backend: 'fs',
      }),
    );
    expect(fsUserAdapter.create).toHaveBeenCalledWith(
      expect.objectContaining({ username: 'test-master' }),
    );
    expect(exit).not.toHaveBeenCalled();
  });

  it('logs the error message and exits 1 when seeding throws', async () => {
    vi.stubEnv('METADATA_BACKEND', 'sqlite');

    await runAs([SCRIPT_PATH]);

    await vi.waitFor(() => expect(exit).toHaveBeenCalledWith(1));
    expect(log.error).toHaveBeenCalledWith('seed-admin failed', {
      error: 'Unsupported METADATA_BACKEND: sqlite',
    });
  });

  it('logs a non-Error rejection as text', async () => {
    vi.mocked(fsUserAdapter.findByUsername).mockRejectedValue(
      'test-plain-failure',
    );

    await runAs([SCRIPT_PATH]);

    await vi.waitFor(() => expect(exit).toHaveBeenCalledWith(1));
    expect(log.error).toHaveBeenCalledWith('seed-admin failed', {
      error: 'test-plain-failure',
    });
  });

  it('does nothing when imported without a script path', async () => {
    await runAs([]);

    expect(readCredentials).not.toHaveBeenCalled();
    expect(log.message).not.toHaveBeenCalled();
    expect(exit).not.toHaveBeenCalled();
  });
});
