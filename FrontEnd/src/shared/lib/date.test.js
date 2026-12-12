import { afterEach, describe, expect, it, vi } from 'vitest';
import { isValidTimezone, resolveBusinessTimezone, resolveLocalTimezone, todayIso } from './date';

describe('todayIso', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it('usa o dia civil do fuso de negócio perto da meia-noite UTC', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-04T02:30:00.000Z'));

    expect(todayIso()).toBe('2026-12-03');
  });

  it('avança para a nova data quando o dia começa em São Paulo', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-04T03:00:00.000Z'));

    expect(todayIso()).toBe('2026-12-04');
  });

  it('usa VITE_BUSINESS_TIMEZONE em vez do fuso do navegador', () => {
    vi.stubEnv('VITE_BUSINESS_TIMEZONE', 'Pacific/Auckland');
    expect(todayIso(new Date('2026-12-03T12:30:00.000Z'))).toBe('2026-12-04');
  });

  it('aceita fusos IANA válidos e rejeita configuração inválida antes do uso', () => {
    expect(isValidTimezone('Europe/Lisbon')).toBe(true);
    expect(isValidTimezone('Not/A_Timezone')).toBe(false);
    expect(resolveBusinessTimezone('  ')).toBe('America/Sao_Paulo');
    expect(() => resolveBusinessTimezone('Not/A_Timezone')).toThrow(/fuso IANA válido/);
  });

  it('resolve o fuso local do navegador separadamente do fuso de negócio', () => {
    expect(resolveLocalTimezone()).toBe(Intl.DateTimeFormat().resolvedOptions().timeZone);
    expect(resolveBusinessTimezone('Pacific/Auckland')).toBe('Pacific/Auckland');
  });
});
