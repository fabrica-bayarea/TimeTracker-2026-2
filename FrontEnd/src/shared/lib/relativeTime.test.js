import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  formatElapsedSince,
  formatLastRead,
  formatLastReadAt,
  formatQueryTime,
  formatQueryUpdatedAt,
} from './relativeTime';

afterEach(() => vi.unstubAllEnvs());

describe('formatLastRead', () => {
  it.each([
    [32, '32s atrás'],
    [300, '5min atrás'],
    [4680, '1h 18min atrás'],
    [25200, '7h atrás'],
  ])('formats %i elapsed seconds', (seconds, expected) => {
    expect(formatLastRead(seconds)).toBe(expected);
  });

  it.each([undefined, null, Number.NaN, Number.POSITIVE_INFINITY, -1])(
    'uses an unavailable label for %s',
    (seconds) => {
      expect(formatLastRead(seconds)).toBe('—');
    },
  );
});

describe('relative time based on API response receipt', () => {
  it('advances the reported age by elapsed session time without another request', () => {
    expect(formatLastReadAt(20, 1_000, 61_000)).toBe('1min atrás');
    expect(formatLastReadAt(20, 61_000, 1_000)).toBe('20s atrás');
  });

  it('falls back safely for invalid ages and receipt timestamps', () => {
    expect(formatLastReadAt(-1, 1_000, 61_000)).toBe('—');
    expect(formatLastReadAt(20, 'invalid', 61_000)).toBe('20s atrás');
    expect(formatLastReadAt(20, 1_000, Number.NaN)).toBe('20s atrás');
    expect(formatElapsedSince(Number.NaN, 61_000)).toBe('—');
    expect(formatElapsedSince(1_000, 61_000)).toBe('1min atrás');
  });

  it('formats query receipt time in the configured business timezone', () => {
    vi.stubEnv('VITE_BUSINESS_TIMEZONE', 'America/Sao_Paulo');
    expect(formatQueryUpdatedAt(Date.parse('2026-10-16T12:00:00Z'))).toMatch(/16\/10\/2026.*09:00/);
    expect(formatQueryUpdatedAt('2026-10-16T12:00:00Z')).toMatch(/16\/10\/2026.*09:00/);
    expect(formatQueryUpdatedAt(Number.NaN)).toBe('—');
  });

  it('supports another business timezone and date rollover', () => {
    vi.stubEnv('VITE_BUSINESS_TIMEZONE', 'Pacific/Auckland');
    expect(formatQueryUpdatedAt('2026-12-03T12:30:00Z')).toMatch(/04\/12\/2026.*01:30/);
  });

  it('formats local query time explicitly when the browser timezone differs', () => {
    vi.stubEnv('VITE_BUSINESS_TIMEZONE', 'America/Sao_Paulo');
    const timestamp = '2026-10-16T12:00:00Z';
    expect(formatQueryUpdatedAt(timestamp)).toMatch(/09:00/);
    expect(formatQueryUpdatedAt(timestamp, 'UTC')).toMatch(/12:00/);
    expect(formatQueryTime(timestamp, 'UTC')).toMatch(/12:00/);
  });

  it('rejects an invalid configured timezone before formatting', () => {
    vi.stubEnv('VITE_BUSINESS_TIMEZONE', 'Not/A_Timezone');
    expect(() => formatQueryUpdatedAt('2026-10-16T12:00:00Z')).toThrow(/fuso IANA válido/);
  });
});
