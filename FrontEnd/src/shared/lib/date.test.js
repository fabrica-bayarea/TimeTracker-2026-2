import { afterEach, describe, expect, it, vi } from 'vitest';
import { todayIso } from './date';

describe('todayIso', () => {
  afterEach(() => vi.useRealTimers());

  it('usa o dia civil de America/Sao_Paulo perto da meia-noite UTC', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-04T02:30:00.000Z'));

    expect(todayIso()).toBe('2026-12-03');
  });

  it('avança para a nova data quando o dia começa em São Paulo', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-04T03:00:00.000Z'));

    expect(todayIso()).toBe('2026-12-04');
  });
});
