import { api } from '../../../shared/api/api';

/** Real analytics is enabled per environment after deployment readiness is confirmed. */
export function createTaskAnalyticsSource({
  demoClient = null,
  apiClient = api,
  demoEnabled = import.meta.env.DEV,
  analyticsEnabled = false,
} = {}) {
  const useDemo = Boolean(demoEnabled && demoClient);
  const client = useDemo ? demoClient : apiClient;
  const summaryEnabled = useDemo || analyticsEnabled;

  return {
    mode: useDemo ? 'demo' : 'api',
    tasks: (signal) => client.tasks(signal),
    summary:
      summaryEnabled && typeof client.taskSummary === 'function'
        ? (date, username, taskId, signal) => client.taskSummary(date, username, taskId, signal)
        : null,
    productivity:
      summaryEnabled && typeof client.taskProductivity === 'function'
        ? (taskId, date, username, signal) =>
            client.taskProductivity(taskId, date, username, signal)
        : null,
    timeline:
      summaryEnabled && typeof client.taskTimeline === 'function'
        ? (taskId, date, username, signal) => client.taskTimeline(taskId, date, username, signal)
        : null,
  };
}
