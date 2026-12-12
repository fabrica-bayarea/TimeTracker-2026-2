import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../../../shared/api/api';
import { useCollaboratorsData } from './useCollaboratorsData';

vi.mock('../../../shared/api/api', () => ({ api: { users: vi.fn(), realtime: vi.fn() } }));

beforeEach(() => vi.resetAllMocks());

describe('useCollaboratorsData', () => {
  it('preserves the last valid source data when a refresh partially fails', async () => {
    const users = [{ username: 'ana', full_name: 'Ana Souza', department: 'Produto' }];
    const realtime = [{ username: 'ana', status: 'online', process_name: 'Editor' }];
    api.users.mockResolvedValueOnce(users).mockRejectedValueOnce(new Error('source unavailable'));
    const updatedRealtime = [{ username: 'ana', status: 'ausente', process_name: 'Editor' }];
    api.realtime.mockResolvedValueOnce(realtime).mockResolvedValueOnce(updatedRealtime);

    const { result } = renderHook(() => useCollaboratorsData());
    await waitFor(() => expect(result.current.refreshState).toBe('complete'));
    const firstUsersRead = result.current.usersObservedAt;
    const firstRealtimeRead = result.current.realtimeObservedAt;
    expect(result.current.usersFresh).toBe(true);
    expect(result.current.realtimeFresh).toBe(true);

    act(() => result.current.refresh());
    await waitFor(() => expect(result.current.refreshState).toBe('partial'));

    expect(result.current.users).toEqual(users);
    expect(result.current.realtime).toEqual(updatedRealtime);
    expect(result.current.usersObservedAt).toBe(firstUsersRead);
    expect(result.current.realtimeObservedAt).not.toBe(firstRealtimeRead);
    expect(result.current.usersFresh).toBe(false);
    expect(result.current.realtimeFresh).toBe(true);
    expect(result.current.people[0]).toMatchObject({ username: 'ana', status: 'ausente' });
    expect(result.current.error).toContain('source unavailable');
  });

  it('preserves the last realtime response time and marks the data stale after realtime fails', async () => {
    const users = [{ username: 'ana', full_name: 'Ana Souza', department: 'Produto' }];
    const realtime = [{ username: 'ana', status: 'online', seconds_since_last_activity: 20 }];
    api.users.mockResolvedValue(users);
    api.realtime
      .mockResolvedValueOnce(realtime)
      .mockRejectedValueOnce(new Error('realtime offline'));

    const { result } = renderHook(() => useCollaboratorsData());
    await waitFor(() => expect(result.current.refreshState).toBe('complete'));
    const observedAt = result.current.realtimeObservedAt;
    const receivedAt = result.current.lastUpdatedAt;

    act(() => result.current.refresh());
    await waitFor(() => expect(result.current.refreshState).toBe('partial'));

    expect(result.current.realtime).toEqual(realtime);
    expect(result.current.realtimeObservedAt).toBe(observedAt);
    expect(result.current.lastUpdatedAt).toBeGreaterThanOrEqual(receivedAt);
    expect(result.current.realtimeFresh).toBe(false);
    expect(result.current.usersFresh).toBe(true);
    expect(result.current.error).toContain('realtime offline');
  });

  it('preserves both source snapshots and their timestamps when both refreshes fail', async () => {
    const users = [{ username: 'ana', full_name: 'Ana Souza' }];
    const realtime = [{ username: 'ana', status: 'online' }];
    api.users.mockResolvedValueOnce(users).mockRejectedValueOnce(new Error('users offline'));
    api.realtime
      .mockResolvedValueOnce(realtime)
      .mockRejectedValueOnce(new Error('realtime offline'));

    const { result } = renderHook(() => useCollaboratorsData());
    await waitFor(() => expect(result.current.refreshState).toBe('complete'));
    const usersObservedAt = result.current.usersObservedAt;
    const realtimeObservedAt = result.current.realtimeObservedAt;

    act(() => result.current.refresh());
    await waitFor(() => expect(result.current.refreshState).toBe('failed'));

    expect(result.current.users).toEqual(users);
    expect(result.current.realtime).toEqual(realtime);
    expect(result.current.usersObservedAt).toBe(usersObservedAt);
    expect(result.current.realtimeObservedAt).toBe(realtimeObservedAt);
    expect(result.current.usersFresh).toBe(false);
    expect(result.current.realtimeFresh).toBe(false);
    expect(result.current.error).toContain('users offline');
    expect(result.current.error).toContain('realtime offline');
  });

  it('keeps source data unavailable when the initial queries fail and marks it fresh on recovery', async () => {
    const users = [{ username: 'nova', full_name: 'Nova' }];
    const realtime = [{ username: 'nova', status: 'ausente' }];
    api.users.mockRejectedValueOnce(new Error('users offline')).mockResolvedValueOnce(users);
    api.realtime
      .mockRejectedValueOnce(new Error('realtime offline'))
      .mockResolvedValueOnce(realtime);

    const { result } = renderHook(() => useCollaboratorsData());
    await waitFor(() => expect(result.current.refreshState).toBe('failed'));
    expect(result.current.users).toBeNull();
    expect(result.current.realtime).toBeNull();
    expect(result.current.usersObservedAt).toBeNull();
    expect(result.current.realtimeObservedAt).toBeNull();

    act(() => result.current.refresh());
    await waitFor(() => expect(result.current.refreshState).toBe('complete'));
    expect(result.current.people[0]).toMatchObject({ username: 'nova', status: 'ausente' });
    expect(result.current.usersFresh).toBe(true);
    expect(result.current.realtimeFresh).toBe(true);
    expect(result.current.realtimeObservedAt).toEqual(expect.any(Number));
  });

  it('cancels both requests when the hook unmounts', () => {
    api.users.mockImplementation(() => new Promise(() => {}));
    api.realtime.mockImplementation(() => new Promise(() => {}));
    const { unmount } = renderHook(() => useCollaboratorsData());
    const signal = api.users.mock.calls[0][0];
    expect(api.realtime.mock.calls[0][0]).toBe(signal);
    expect(signal.aborted).toBe(false);
    unmount();
    expect(signal.aborted).toBe(true);
  });
});
