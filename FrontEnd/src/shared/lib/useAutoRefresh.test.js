import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_REFRESH_INTERVAL_MS, useAutoRefresh } from './useAutoRefresh';

describe('useAutoRefresh', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
  });
  afterEach(() => vi.useRealTimers());

  it('atualiza no intervalo quando habilitado', () => {
    const refresh = vi.fn();
    renderHook(() => useAutoRefresh(refresh));
    act(() => vi.advanceTimersByTime(DEFAULT_REFRESH_INTERVAL_MS));
    expect(refresh).toHaveBeenCalledOnce();
  });

  it('pausa em segundo plano e atualiza ao retornar', () => {
    const refresh = vi.fn();
    renderHook(() => useAutoRefresh(refresh));
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    act(() => document.dispatchEvent(new Event('visibilitychange')));
    act(() => vi.advanceTimersByTime(DEFAULT_REFRESH_INTERVAL_MS * 2));
    expect(refresh).not.toHaveBeenCalled();
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    act(() => document.dispatchEvent(new Event('visibilitychange')));
    expect(refresh).toHaveBeenCalledOnce();
  });

  it('não cria timer quando está desabilitado e limpa o timer ao sair', () => {
    const refresh = vi.fn();
    const { unmount } = renderHook(() => useAutoRefresh(refresh, false));
    expect(vi.getTimerCount()).toBe(0);
    unmount();
    renderHook(() => useAutoRefresh(refresh));
    expect(vi.getTimerCount()).toBe(1);
  });
});
