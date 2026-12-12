import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '../../../shared/api/api';
import { useTaskAnalytics } from './useTaskAnalytics';

const TASK_ID = '01a2448e-1800-76b7-943a-0db7c4ebcb2b';
const EVENT_ID = '01a2448e-1826-7380-8b2b-8f2d94777fe6';

const taskList = [
  {
    id: TASK_ID,
    title: 'Integração API de Analytics',
    description: null,
    collaborators: [],
    created_at: '2026-12-05T04:00:00Z',
    updated_at: '2026-12-05T04:00:00Z',
  },
];

const summaryPayload = {
  date: '2026-12-05',
  timezone: 'America/Sao_Paulo',
  tasks: [],
};

const productivityPayload = {
  task_id: TASK_ID,
  title: 'Integração API de Analytics',
  registered_seconds: 1800,
  productive_seconds: 1200,
};

const timelinePayload = {
  task_id: TASK_ID,
  events: [
    {
      id: EVENT_ID,
      username: 'ana.silva',
      process_name: 'code.exe',
      window_title: 'dashboard.py',
      captured_at: '2026-12-05T01:54:51-03:00',
      duration_seconds: 300,
      is_idle: false,
    },
  ],
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useTaskAnalytics — produtividade e linha do tempo por Task', () => {
  it('carrega produtividade e timeline somente quando há Task selecionada', async () => {
    const tasksSpy = vi.spyOn(api, 'tasks').mockResolvedValue(taskList);
    const summarySpy = vi.spyOn(api, 'taskSummary').mockResolvedValue(summaryPayload);
    const prodSpy = vi.spyOn(api, 'taskProductivity').mockResolvedValue(productivityPayload);
    const timeSpy = vi.spyOn(api, 'taskTimeline').mockResolvedValue(timelinePayload);

    const { result, rerender } = renderHook(
      ({ taskId }) =>
        useTaskAnalytics(null, '2026-12-05', 'ana.silva', taskId, {
          scopeKey: 'mgr-1',
          enabled: true,
          analyticsEnabled: true,
        }),
      { initialProps: { taskId: '' } },
    );

    await waitFor(() => expect(tasksSpy).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(summarySpy).toHaveBeenCalledTimes(1));
    expect(prodSpy).not.toHaveBeenCalled();
    expect(timeSpy).not.toHaveBeenCalled();
    expect(result.current.productivityAvailable).toBe(true);
    expect(result.current.timelineAvailable).toBe(true);
    expect(result.current.productivity).toBeNull();
    expect(result.current.timeline).toBeNull();

    rerender({ taskId: TASK_ID });

    await waitFor(() => expect(result.current.productivity).toEqual(productivityPayload));
    await waitFor(() => expect(result.current.timeline).toEqual(timelinePayload));
    expect(prodSpy).toHaveBeenCalledWith(
      TASK_ID,
      '2026-12-05',
      'ana.silva',
      expect.any(AbortSignal),
    );
    expect(timeSpy).toHaveBeenCalledWith(
      TASK_ID,
      '2026-12-05',
      'ana.silva',
      expect.any(AbortSignal),
    );
  });
});

