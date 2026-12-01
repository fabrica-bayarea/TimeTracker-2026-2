import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../../../shared/api/api';
import { useTaskAnalytics } from './useTaskAnalytics';
import { useAttendanceData } from './useAttendanceData';
import { AttendanceSummary } from '../components/AttendanceSummary';
import { TaskSummaryCard } from '../components/TaskSummaryCard';

vi.mock('../../../shared/api/api', () => ({
  api: { tasks: vi.fn(), taskSummary: vi.fn(), attendance: vi.fn() },
}));

const date = '2026-11-30';
const taskId = '550e8400-e29b-41d4-a716-446655440000';
const attendance = {
  date,
  timezone: 'America/Sao_Paulo',
  as_of: '2026-11-30T20:00:00Z',
  users: [{ username: 'ana', first_activity_at: '2026-11-30T11:00:00Z', last_activity_at: '2026-11-30T19:00:00Z' }],
};
const summary = {
  date,
  timezone: 'America/Sao_Paulo',
  tasks: [{ task_id: taskId, title: 'Relatório', total_seconds: 5400, collaborators: [] }],
};

beforeEach(() => {
  vi.resetAllMocks();
  api.tasks.mockResolvedValue([]);
  api.taskSummary.mockResolvedValue(summary);
  api.attendance.mockResolvedValue(attendance);
});
afterEach(() => vi.useRealTimers());

describe('integração candidata fora do modo demo', () => {
  it('mantém resumo e jornada desativados por padrão', async () => {
    const { result } = renderHook(() => useTaskAnalytics(null, date, '', ''));
    render(<AttendanceSummary date={date} username="" />);
    await waitFor(() => expect(result.current.tasksLoading).toBe(false));
    expect(api.taskSummary).not.toHaveBeenCalled();
    expect(api.attendance).not.toHaveBeenCalled();
  });

  it('permite fonte autenticada e exibe os horários de Brasília, sem marcar como demo', async () => {
    const { container } = render(<AttendanceSummary date={date} username="ana" scopeKey="A" analyticsEnabled />);
    expect(await screen.findByText('08:00')).toBeInTheDocument();
    expect(screen.getByText('16:00')).toBeInTheDocument();
    expect(container.querySelector('[data-mock-only]')).toBeNull();
    expect(api.attendance).toHaveBeenCalledWith(date, 'ana', expect.any(AbortSignal));
  });

  it('exibe a duração recebida pela fonte real injetada sem multiplicar o total', async () => {
    function TestCard() {
      const data = useTaskAnalytics(null, date, 'ana', taskId, { scopeKey: 'A', analyticsEnabled: true });
      return <TaskSummaryCard date={date} selectedTaskId={taskId} summary={data.summary} loading={data.summaryLoading} error={data.summaryError} />;
    }
    render(<TestCard />);
    expect(await screen.findByText('1h 30min')).toBeInTheDocument();
    expect(screen.getByText(/Resumo da API/)).toBeInTheDocument();
    expect(api.taskSummary).toHaveBeenCalledWith(date, 'ana', taskId, expect.any(AbortSignal));
  });

  it('descarta resumo antigo ao trocar sessão e usuário', async () => {
    let finish;
    let signal;
    api.taskSummary.mockImplementationOnce((_date, _user, _task, requestSignal) => {
      signal = requestSignal;
      return new Promise((resolve) => { finish = resolve; });
    });
    const fresh = { ...summary, tasks: [] };
    api.taskSummary.mockResolvedValueOnce(fresh);
    const { result, rerender, unmount } = renderHook(({ scopeKey, user }) => useTaskAnalytics(null, date, user, '', { scopeKey, analyticsEnabled: true }), { initialProps: { scopeKey: 'A', user: 'ana' } });
    await waitFor(() => expect(finish).toBeDefined());
    rerender({ scopeKey: 'B', user: 'bruno' });
    await waitFor(() => expect(result.current.summary).toEqual(fresh));
    expect(signal.aborted).toBe(true);
    await act(async () => finish(summary));
    expect(result.current.summary).toEqual(fresh);
    unmount();
  });

  it('cancela jornada de outra sessão e não exibe resposta atrasada', async () => {
    let finish;
    let signal;
    api.attendance.mockImplementationOnce((_date, _user, requestSignal) => {
      signal = requestSignal;
      return new Promise((resolve) => { finish = resolve; });
    });
    const fresh = { ...attendance, users: [] };
    api.attendance.mockResolvedValueOnce(fresh);
    const { result, rerender } = renderHook(({ scopeKey }) => useAttendanceData(api, date, '', scopeKey), { initialProps: { scopeKey: 'A' } });
    await waitFor(() => expect(finish).toBeDefined());
    rerender({ scopeKey: 'B' });
    await waitFor(() => expect(result.current.data).toEqual(fresh));
    expect(signal.aborted).toBe(true);
    await act(async () => finish(attendance));
    expect(result.current.data).toEqual(fresh);
  });

  it('desativa uma consulta analítica ativa sem manter dados anteriores', async () => {
    const { result, rerender } = renderHook(({ enabled }) => useTaskAnalytics(null, date, '', '', { analyticsEnabled: enabled }), { initialProps: { enabled: true } });
    await waitFor(() => expect(result.current.summary).toEqual(summary));
    rerender({ enabled: false });
    expect(result.current.summary).toBeNull();
    const calls = api.taskSummary.mock.calls.length;
    await act(async () => result.current.retrySummary());
    expect(api.taskSummary).toHaveBeenCalledTimes(calls);
  });
});
