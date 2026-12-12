import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createTaskAnalyticsSource } from '../services/taskAnalyticsSource';
import { validTaskSummary } from '../../../shared/api/validators';
import { useAutoRefresh } from '../../../shared/hooks/useAutoRefresh';

const emptyTasks = { key: null, tasks: [], loading: true, error: null };
const emptySummary = { key: null, summary: null, loading: false, error: null };
export const TASK_CATALOG_REFRESH_INTERVAL_MS = 5 * 60_000;

export function useTaskAnalytics(
  devApi,
  date,
  username,
  taskId,
  { scopeKey = '', enabled = true, analyticsEnabled = false } = {},
) {
  const source = useMemo(
    () => createTaskAnalyticsSource({ demoClient: devApi, analyticsEnabled }),
    [devApi, analyticsEnabled],
  );
  const tasksKey = JSON.stringify([scopeKey, enabled, source.mode]);
  const summaryKey = JSON.stringify([tasksKey, date, username, taskId, Boolean(source.summary)]);
  const [tasksResult, setTasksResult] = useState(emptyTasks);
  const [summaryResult, setSummaryResult] = useState(emptySummary);
  const tasksRequest = useRef(null);
  const summaryRequest = useRef(null);
  const tasksSequence = useRef(0);
  const summarySequence = useRef(0);

  const loadTasks = useCallback(async () => {
    if (tasksRequest.current && !tasksRequest.current.signal.aborted) {
      return;
    }
    if (!enabled) {
      setTasksResult({ key: tasksKey, tasks: [], loading: false, error: null });
      return;
    }
    const controller = new AbortController();
    tasksRequest.current = controller;
    const sequence = ++tasksSequence.current;
    setTasksResult({ key: tasksKey, tasks: [], loading: true, error: null });
    try {
      const response = await source.tasks(controller.signal);
      if (!controller.signal.aborted && sequence === tasksSequence.current) {
        setTasksResult({ key: tasksKey, tasks: response, loading: false, error: null });
      }
    } catch (cause) {
      if (!controller.signal.aborted && sequence === tasksSequence.current) {
        setTasksResult({
          key: tasksKey,
          tasks: [],
          loading: false,
          error: cause?.message || 'Não foi possível carregar a lista de Tasks.',
        });
      }
    } finally {
      if (tasksRequest.current === controller) tasksRequest.current = null;
    }
  }, [enabled, source, tasksKey]);

  const loadSummary = useCallback(async () => {
    if (summaryRequest.current && !summaryRequest.current.signal.aborted) {
      return;
    }
    const sequence = ++summarySequence.current;
    if (!enabled || !source.summary) {
      setSummaryResult({ key: summaryKey, summary: null, loading: false, error: null });
      return;
    }

    const controller = new AbortController();
    summaryRequest.current = controller;
    setSummaryResult({ key: summaryKey, summary: null, loading: true, error: null });
    try {
      const response = await source.summary(date, username, taskId, controller.signal);
      if (
        !validTaskSummary(response) ||
        response.date !== date ||
        (username &&
          response.tasks.some((task) =>
            task.collaborators.some((person) => person.username !== username),
          )) ||
        (taskId && response.tasks.some((task) => task.task_id !== taskId))
      ) {
        throw new Error(
          'A resposta do resumo é inválida ou não corresponde aos filtros selecionados.',
        );
      }
      if (!controller.signal.aborted && sequence === summarySequence.current) {
        setSummaryResult({ key: summaryKey, summary: response, loading: false, error: null });
      }
    } catch (cause) {
      if (!controller.signal.aborted && sequence === summarySequence.current) {
        setSummaryResult({
          key: summaryKey,
          summary: null,
          loading: false,
          error: cause?.message || 'Não foi possível carregar o resumo por Task.',
        });
      }
    } finally {
      if (summaryRequest.current === controller) summaryRequest.current = null;
    }
  }, [date, enabled, source, summaryKey, taskId, username]);

  useEffect(() => {
    void loadTasks();
    return () => tasksRequest.current?.abort();
  }, [loadTasks]);

  useEffect(() => {
    void loadSummary();
    return () => summaryRequest.current?.abort();
  }, [loadSummary]);

  const refresh = useCallback(
    () => Promise.all([loadTasks(), loadSummary()]),
    [loadSummary, loadTasks],
  );

  useAutoRefresh(loadTasks, enabled, TASK_CATALOG_REFRESH_INTERVAL_MS);
  useAutoRefresh(loadSummary, enabled && Boolean(source.summary));

  const retry = useCallback(() => {
    void refresh();
  }, [refresh]);
  const retryTasks = useCallback(() => loadTasks(), [loadTasks]);
  const currentTasks = tasksResult.key === tasksKey ? tasksResult : emptyTasks;
  const currentSummary = summaryResult.key === summaryKey ? summaryResult : emptySummary;

  return {
    tasks: currentTasks.tasks,
    tasksAvailable: enabled && !currentTasks.loading && !currentTasks.error,
    summaryAvailable: enabled && Boolean(source.summary),
    tasksLoading: currentTasks.loading,
    tasksError: currentTasks.error,
    summary: currentSummary.summary,
    summaryLoading: currentSummary.loading,
    summaryError: currentSummary.error,
    summaryMode: source.mode,
    retry,
    retryTasks,
    retrySummary: loadSummary,
  };
}
