import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../../../shared/api/api';
import { useReportUsers } from './useReportUsers';

vi.mock('../../../shared/api/api', () => ({ api: { users: vi.fn() } }));

beforeEach(() => {
  vi.clearAllMocks();
  api.users.mockResolvedValue([]);
});

afterEach(() => vi.restoreAllMocks());

describe('useReportUsers', () => {
  it('deduplicates an in-flight refresh and accepts a later refresh', async () => {
    let finishFirst;
    api.users.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finishFirst = resolve;
        }),
    );
    const { result } = renderHook(() => useReportUsers());
    await waitFor(() => expect(finishFirst).toBeDefined());
    const firstSignal = api.users.mock.calls[0][0];

    await act(async () => result.current.loadUsers());
    expect(api.users).toHaveBeenCalledOnce();
    expect(firstSignal.aborted).toBe(false);

    await act(async () => finishFirst([{ username: 'ana' }]));
    await waitFor(() => expect(result.current.loadingUsers).toBe(false));
    await act(async () => result.current.loadUsers());
    await waitFor(() => expect(api.users).toHaveBeenCalledTimes(2));
    expect(api.users.mock.calls[1][0]).toBeInstanceOf(AbortSignal);
  });

  it('aborts a pending request on unmount and ignores its late result', async () => {
    let finish;
    api.users.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const { unmount } = renderHook(() => useReportUsers());
    await waitFor(() => expect(finish).toBeDefined());
    const signal = api.users.mock.calls[0][0];

    unmount();
    expect(signal.aborted).toBe(true);
    await act(async () => finish([{ username: 'late' }]));
  });
});
