import { resolveBusinessTimezone, isIsoDate } from '../../lib/date';
import { analyticsPath } from '../analyticsCandidate';
import { ApiError, request, requestValidated, validateResponse } from '../core/httpClient';
import {
  validAttendance,
  validSummary,
  validTaskProductivity,
  validTaskSummary,
  validTaskTimeline,
  validUuid,
} from '../validators';

function summaryPath(date, username = '') {
  if (!isIsoDate(date)) {
    throw new Error('Selecione uma data válida');
  }
  const query = new URLSearchParams({ date });
  if (username) query.set('username', username);
  return `/dashboard/summary?${query}`;
}

/** @type {Pick<import('../contracts').ApiClient, 'summary' | 'attendance' | 'taskSummary' | 'taskProductivity' | 'taskTimeline'>} */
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
  taskProductivity: async (taskId, date, username = '', signal) => {
    if (!validUuid(taskId)) throw new ApiError('ID de Task inválido', { type: 'client' });
    if (!isIsoDate(date)) throw new ApiError('Selecione uma data válida', { type: 'client' });
    const query = new URLSearchParams({ date });
    if (username) query.set('username', username);
    const data = await requestValidated(
      `/dashboard/tasks/${taskId}/productivity?${query}`,
      validTaskProductivity,
      { signal, authenticated: true },
    );
    if (data.task_id !== taskId) {
      throw new ApiError('Resposta de produtividade incompatível com a Task selecionada', {
        type: 'invalid-response',
      });
    }
    return data;
  },
  taskTimeline: async (taskId, date, username = '', signal) => {
    if (!validUuid(taskId)) throw new ApiError('ID de Task inválido', { type: 'client' });
    if (!isIsoDate(date)) throw new ApiError('Selecione uma data válida', { type: 'client' });
    const query = new URLSearchParams({ date });
    if (username) query.set('username', username);
    const data = await requestValidated(
      `/dashboard/tasks/${taskId}/timeline?${query}`,
      validTaskTimeline,
      { signal, authenticated: true },
    );
    if (
      data.task_id !== taskId ||
      (username && data.events.some((event) => event.username !== username))
    ) {
      throw new ApiError('Resposta da linha do tempo incompatível com os filtros', {
        type: 'invalid-response',
      });
    }
    return data;
  },
};
