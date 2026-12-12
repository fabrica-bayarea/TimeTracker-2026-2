import { resolveBusinessTimezone, isIsoDate } from '../../lib/date';
import { analyticsPath } from '../analyticsCandidate';
import { ApiError, request, requestValidated, validateResponse } from '../core/httpClient';
import { validAttendance, validSummary, validTaskSummary } from '../validators';

function summaryPath(date, username = '') {
  if (!isIsoDate(date)) {
    throw new Error('Selecione uma data válida');
  }
  const query = new URLSearchParams({ date });
  if (username) query.set('username', username);
  return `/dashboard/summary?${query}`;
}

/** @type {Pick<import('../contracts').ApiClient, 'summary' | 'attendance' | 'taskSummary'>} */
export const dashboardService = {
  summary: async (date, username = '', signal) =>
    validateResponse(
      request(summaryPath(date, username), { signal, authenticated: true }),
      validSummary,
    ),
  // Endpoints analíticos implementados no Backend; flags controlam a ativação por ambiente.
  attendance: async (date, username = '', signal) => {
    const expectedTimezone = resolveBusinessTimezone();
    const data = await requestValidated(
      analyticsPath('attendance', date, username),
      validAttendance,
      { signal, authenticated: true },
    );
    if (data.timezone !== expectedTimezone) {
      throw new ApiError(
        'A API e o Frontend usam fusos de negócio diferentes. Alinhe BUSINESS_TIMEZONE e VITE_BUSINESS_TIMEZONE antes de consultar estes dados.',
        { type: 'invalid-response' },
      );
    }
    if (data.date !== date || (username && data.users.some((user) => user.username !== username))) {
      throw new ApiError('Resposta de jornada incompatível com os filtros', {
        type: 'invalid-response',
      });
    }
    return data;
  },
  taskSummary: async (date, username = '', taskId = '', signal) => {
    const expectedTimezone = resolveBusinessTimezone();
    const data = await requestValidated(
      analyticsPath('tasks-summary', date, username, taskId),
      validTaskSummary,
      { signal, authenticated: true },
    );
    if (data.timezone !== expectedTimezone) {
      throw new ApiError(
        'A API e o Frontend usam fusos de negócio diferentes. Alinhe BUSINESS_TIMEZONE e VITE_BUSINESS_TIMEZONE antes de consultar estes dados.',
        { type: 'invalid-response' },
      );
    }
    if (
      data.date !== date ||
      (username &&
        data.tasks.some((task) =>
          task.collaborators.some((person) => person.username !== username),
        )) ||
      (taskId && data.tasks.some((task) => task.task_id !== taskId))
    ) {
      throw new ApiError('Resposta de resumo incompatível com os filtros', {
        type: 'invalid-response',
      });
    }
    return data;
  },
};
