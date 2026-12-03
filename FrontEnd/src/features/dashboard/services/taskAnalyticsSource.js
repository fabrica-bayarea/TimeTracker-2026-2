import { api } from '../../../shared/api/api';

/** Real analytics requires explicit activation after Backend contract verification. */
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
  };
}
