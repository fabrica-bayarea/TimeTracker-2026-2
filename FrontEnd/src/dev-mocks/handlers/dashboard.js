import { http, HttpResponse } from 'msw';
import { isIsoDate } from '../../shared/lib/date';
import { validAttendance, validTaskHours, validTaskSummary } from '../../shared/api/validators';
import {
  API_BASE_URL,
  TIMEZONE,
  attendanceFor,
  isDemoManagerRequest,
  unauthorizedResponse,
} from '../fixtures/demoData';

export const dashboardHandlers = [
  http.get(`${API_BASE_URL}/dashboard/tasks-summary`, ({ request }) => {
    if (!isDemoManagerRequest(request)) return unauthorizedResponse();
    const url = new URL(request.url);
    const date = url.searchParams.get('date') || '';
    const taskId = url.searchParams.get('task_id');
    if (
      !isIsoDate(date) ||
      (taskId && !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(taskId))
    ) {
      return HttpResponse.json({ detail: 'Filtro inválido' }, { status: 422 });
    }
    const response = { date, timezone: TIMEZONE, tasks: [] };
    return validTaskSummary(response)
      ? HttpResponse.json(response)
      : HttpResponse.json({ detail: 'Resposta inválida' }, { status: 500 });
  }),
  http.get(`${API_BASE_URL}/dashboard/attendance`, ({ request }) => {
    if (!isDemoManagerRequest(request)) return unauthorizedResponse();
    const url = new URL(request.url);
    const date = url.searchParams.get('date') || '';
    if (!isIsoDate(date)) {
      return HttpResponse.json({ detail: 'Data inválida' }, { status: 422 });
    }
    const response = attendanceFor(date, url.searchParams.get('username') || '');
    if (!validAttendance(response)) {
      return HttpResponse.json({ detail: 'Resposta inválida' }, { status: 500 });
    }
    return HttpResponse.json(response);
  }),
  http.get(`${API_BASE_URL}/dashboard/task-hours`, ({ request }) => {
    if (!isDemoManagerRequest(request)) return unauthorizedResponse();
    const url = new URL(request.url);
    const startDate = url.searchParams.get('start_date') || '';
    const endDate = url.searchParams.get('end_date') || '';
    const taskId = url.searchParams.get('task_id');
    const response = {
      start_date: startDate,
      end_date: endDate,
      timezone: TIMEZONE,
      tasks: [],
    };
    if (
      !isIsoDate(startDate) ||
      !isIsoDate(endDate) ||
      startDate > endDate ||
      (taskId && !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(taskId))
    ) {
      return HttpResponse.json({ detail: 'Filtro inválido' }, { status: 422 });
    }
    return validTaskHours(response)
      ? HttpResponse.json(response)
      : HttpResponse.json({ detail: 'Resposta inválida' }, { status: 500 });
  }),
  http.get(`${API_BASE_URL}/agents/status`, ({ request }) => {
    if (!isDemoManagerRequest(request)) return unauthorizedResponse();
    const url = new URL(request.url);
    const username = url.searchParams.get('username') || '';
    const agents = [
      {
        username: 'ana',
        hostname: 'ESTACAO-01',
        last_record_at: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
        connection_status: 'online',
      },
      {
        username: 'bruno',
        hostname: 'ESTACAO-02',
        last_record_at: null,
        connection_status: 'unknown',
      },
    ];
    return HttpResponse.json({
      agents: username ? agents.filter((agent) => agent.username === username) : agents,
    });
  }),
];
