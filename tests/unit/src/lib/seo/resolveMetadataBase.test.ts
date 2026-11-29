/**
 * @fileoverview Tests for the metadataBase URL resolver.
 *
 * @module tests/unit/src/lib/seo/resolveMetadataBase.test
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

describe('resolveMetadataBase', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('returns SITE_URL when the env variable is set', async () => {
    vi.stubEnv('SITE_URL', 'https://library.example.com');
    const { resolveMetadataBase } =
      await import('@/lib/seo/resolveMetadataBase');
    expect(resolveMetadataBase().href).toBe('https://library.example.com/');
  });

  it('prepends https:// when SITE_URL has no protocol', async () => {
    vi.stubEnv('SITE_URL', 'ikuisuus.typeir.dev');
    const { resolveMetadataBase } =
      await import('@/lib/seo/resolveMetadataBase');
    expect(resolveMetadataBase().href).toBe('https://ikuisuus.typeir.dev/');
  });

  it('falls back to localhost when no env variables are set', async () => {
    vi.stubEnv('SITE_URL', '');
    const { resolveMetadataBase } =
      await import('@/lib/seo/resolveMetadataBase');
    expect(resolveMetadataBase().href).toBe('http://localhost:3000/');
  });
});
