/**
 * @fileoverview Tests for the PostgreSQL TLS setting.
 *
 * @module tests/unit/src/lib/db/orm/databaseSsl.test
 */

import { databaseSsl } from '@/lib/db/orm/databaseSsl';
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('databaseSsl', () => {
  it.each([undefined, '', 'true'])(
    'verifies the certificate when DATABASE_SSL is %s',
    (value) => {
      vi.stubEnv('DATABASE_SSL', value);

      expect(databaseSsl()).toEqual({ rejectUnauthorized: true });
    },
  );

  it('turns TLS off when DATABASE_SSL is false', () => {
    vi.stubEnv('DATABASE_SSL', 'false');

    expect(databaseSsl()).toBe(false);
  });
});
