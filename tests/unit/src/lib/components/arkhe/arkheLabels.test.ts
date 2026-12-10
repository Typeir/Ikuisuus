/**
 * @fileoverview Tests for reading Arkhé's labels from the messages.
 * @module tests/unit/src/lib/components/arkhe/arkheLabels
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import {
  arkheLabels,
  ARKHE_NAMESPACE,
} from '@/lib/components/arkhe/arkheLabels';

describe('arkheLabels', () => {
  it('should read the arkhe namespace', () => {
    expect(ARKHE_NAMESPACE).toBe('arkhe');
    const arkhe = {
      close: 'Sulje',
      results: { one: '{count} tulos', other: '{count} tulosta' },
    };
    expect(arkheLabels({ arkhe, common: { ok: 'OK' } })).toBe(arkhe);
  });

  it('should return nothing when the locale has no arkhe namespace', () => {
    expect(arkheLabels({ common: { ok: 'OK' } })).toBeUndefined();
  });

  it('should return nothing when arkhe is a plain string', () => {
    expect(arkheLabels({ arkhe: 'Arkhé' })).toBeUndefined();
  });
});
