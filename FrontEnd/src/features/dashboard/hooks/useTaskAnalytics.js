import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createTaskAnalyticsSource } from '../services/taskAnalyticsSource';
import {
  validTaskProductivity,
  validTaskSummary,
  validTaskTimeline,
} from '../../../shared/api/validators';
import { useAutoRefresh } from '../../../shared/hooks/useAutoRefresh';

const emptyTasks = { key: null, tasks: [], loading: true, error: null };
const emptySummary = { key: null, summary: null, loading: false, error: null };
const emptyProductivity = { key: null, metrics: null, loading: false, error: null };
const emptyTimeline = { key: null, data: null, loading: false, error: null };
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
  const productivityKey = JSON.stringify([
    tasksKey,
    date,
    username,
    taskId,
    Boolean(source.productivity),
  ]);
  const timelineKey = JSON.stringify([tasksKey, date, username, taskId, Boolean(source.timeline)]);
  const [tasksResult, setTasksResult] = useState(emptyTasks);
  const [summaryResult, setSummaryResult] = useState(emptySummary);
  const [productivityResult, setProductivityResult] = useState(emptyProductivity);
  const [timelineResult, setTimelineResult] = useState(emptyTimeline);
  const tasksRequest = useRef(null);
  const summaryRequest = useRef(null);
  const productivityRequest = useRef(null);
  const timelineRequest = useRef(null);
  const tasksSequence = useRef(0);
  const summarySequence = useRef(0);
  const productivitySequence = useRef(0);
  const timelineSequence = useRef(0);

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

  const loadProductivity = useCallback(async () => {
    if (productivityRequest.current && !productivityRequest.current.signal.aborted) {
      return;
    }
    const sequence = ++productivitySequence.current;
    if (!enabled || !source.productivity || !taskId) {
      setProductivityResult({ key: productivityKey, metrics: null, loading: false, error: null });
      return;
    }

    const controller = new AbortController();
    productivityRequest.current = controller;
    setProductivityResult({ key: productivityKey, metrics: null, loading: true, error: null });
    try {
      const response = await source.productivity(taskId, date, username, controller.signal);
      if (!validTaskProductivity(response) || response.task_id !== taskId) {
        throw new Error(
          'A resposta de produtividade é inválida ou não corresponde à Task selecionada.',
        );
      }
      if (!controller.signal.aborted && sequence === productivitySequence.current) {
        setProductivityResult({
          key: productivityKey,
          metrics: response,
          loading: false,
          error: null,
        });
      }
    } catch (cause) {
      if (!controller.signal.aborted && sequence === productivitySequence.current) {
        setProductivityResult({
          key: productivityKey,
          metrics: null,
          loading: false,
          error: cause?.message || 'Não foi possível carregar a produtividade da Task.',
        });
      }
    } finally {
      if (productivityRequest.current === controller) productivityRequest.current = null;
    }
  }, [date, enabled, productivityKey, source, taskId, username]);

  const loadTimeline = useCallback(async () => {
    if (timelineRequest.current && !timelineRequest.current.signal.aborted) {
      return;
    }
    const sequence = ++timelineSequence.current;
    if (!enabled || !source.timeline || !taskId) {
      setTimelineResult({ key: timelineKey, data: null, loading: false, error: null });
      return;
    }

    const controller = new AbortController();
    timelineRequest.current = controller;
    setTimelineResult({ key: timelineKey, data: null, loading: true, error: null });
    try {
      const response = await source.timeline(taskId, date, username, controller.signal);
      if (
        !validTaskTimeline(response) ||
        response.task_id !== taskId ||
        (username && response.events.some((event) => event.username !== username))
      ) {
        throw new Error(
          'A resposta da linha do tempo é inválida ou não corresponde aos filtros selecionados.',
        );
      }
      if (!controller.signal.aborted && sequence === timelineSequence.current) {
        setTimelineResult({ key: timelineKey, data: response, loading: false, error: null });
      }
    } catch (cause) {
      if (!controller.signal.aborted && sequence === timelineSequence.current) {
        setTimelineResult({
          key: timelineKey,
          data: null,
          loading: false,
          error: cause?.message || 'Não foi possível carregar a linha do tempo da Task.',
        });
      }
    } finally {
      if (timelineRequest.current === controller) timelineRequest.current = null;
    }
  }, [date, enabled, source, taskId, timelineKey, username]);

  useEffect(() => {
    void loadTasks();
    return () => tasksRequest.current?.abort();
  }, [loadTasks]);

  useEffect(() => {
    void loadSummary();
    return () => summaryRequest.current?.abort();
  }, [loadSummary]);

  useEffect(() => {
    void loadProductivity();
    return () => productivityRequest.current?.abort();
  }, [loadProductivity]);

  useEffect(() => {
    void loadTimeline();
    return () => timelineRequest.current?.abort();
  }, [loadTimeline]);

  const refresh = useCallback(
    () => Promise.all([loadTasks(), loadSummary(), loadProductivity(), loadTimeline()]),
    [loadProductivity, loadSummary, loadTasks, loadTimeline],
  );

  useAutoRefresh(loadTasks, enabled, TASK_CATALOG_REFRESH_INTERVAL_MS);
  useAutoRefresh(loadSummary, enabled && Boolean(source.summary));
  useAutoRefresh(loadProductivity, enabled && Boolean(source.productivity) && Boolean(taskId));
  useAutoRefresh(loadTimeline, enabled && Boolean(source.timeline) && Boolean(taskId));

  const retry = useCallback(() => {
    void refresh();
  }, [refresh]);
  const retryTasks = useCallback(() => loadTasks(), [loadTasks]);
  const currentTasks = tasksResult.key === tasksKey ? tasksResult : emptyTasks;
  const currentSummary = summaryResult.key === summaryKey ? summaryResult : emptySummary;
  const currentProductivity =
    productivityResult.key === productivityKey ? productivityResult : emptyProductivity;
  const currentTimeline = timelineResult.key === timelineKey ? timelineResult : emptyTimeline;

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
    productivityAvailable: enabled && Boolean(source.productivity),
    productivity: currentProductivity.metrics,
    productivityLoading: currentProductivity.loading,
    productivityError: currentProductivity.error,
    timelineAvailable: enabled && Boolean(source.timeline),
    timeline: currentTimeline.data,
    timelineLoading: currentTimeline.loading,
    timelineError: currentTimeline.error,
    retry,
    retryTasks,
    retrySummary: loadSummary,
    retryProductivity: loadProductivity,
    retryTimeline: loadTimeline,
  };
}
