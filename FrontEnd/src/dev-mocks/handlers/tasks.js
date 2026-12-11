import { http, HttpResponse } from 'msw';
import {
  API_BASE_URL,
  getTasks,
  isDemoManagerRequest,
  setTasks,
  taskBodyIsValid,
  taskFromBody,
  unauthorizedResponse,
} from '../fixtures/demoData';
import { validTask } from '../../shared/api/validators';

export const taskHandlers = [
  http.get(`${API_BASE_URL}/tasks/`, ({ request }) => {
    if (!isDemoManagerRequest(request)) return unauthorizedResponse();
    return HttpResponse.json(getTasks());
  }),
  http.get(`${API_BASE_URL}/tasks/:task_id`, ({ params, request }) => {
    if (!isDemoManagerRequest(request)) return unauthorizedResponse();
    if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(params.task_id)) {
      return HttpResponse.json({ detail: 'ID de Task inválido' }, { status: 422 });
    }
    const task = getTasks().find((entry) => entry.id === params.task_id);
    return task
      ? HttpResponse.json(task)
      : HttpResponse.json({ detail: 'Task não encontrada' }, { status: 404 });
  }),
  http.post(`${API_BASE_URL}/tasks/`, async ({ request }) => {
    if (!isDemoManagerRequest(request)) return unauthorizedResponse();
    const body = await request.json().catch(() => null);
    if (!taskBodyIsValid(body)) {
      return HttpResponse.json({ detail: 'Descrição inválida' }, { status: 422 });
    }

    const task = taskFromBody(body);
    if (!validTask(task)) return HttpResponse.json({ detail: 'Task inválida' }, { status: 500 });
    setTasks([...getTasks(), task]);
    return HttpResponse.json(task, { status: 201 });
  }),
  http.put(`${API_BASE_URL}/tasks/:task_id`, async ({ params, request }) => {
    if (!isDemoManagerRequest(request)) return unauthorizedResponse();
    const body = await request.json().catch(() => null);
    if (!taskBodyIsValid(body, { partial: true })) {
      return HttpResponse.json({ detail: 'Descrição inválida' }, { status: 422 });
    }
    const index = getTasks().findIndex((task) => task.id === params.task_id);
    if (index < 0) return HttpResponse.json({ detail: 'Task não encontrada' }, { status: 404 });

    const task = taskFromBody(body, getTasks()[index]);
    if (!validTask(task)) return HttpResponse.json({ detail: 'Task inválida' }, { status: 500 });
    setTasks(getTasks().map((entry, current) => (current === index ? task : entry)));
    return HttpResponse.json(task);
  }),
  http.delete(`${API_BASE_URL}/tasks/:task_id`, ({ params, request }) => {
    if (!isDemoManagerRequest(request)) return unauthorizedResponse();
    const index = getTasks().findIndex((task) => task.id === params.task_id);
    if (index < 0) return HttpResponse.json({ detail: 'Task não encontrada' }, { status: 404 });
    setTasks(getTasks().filter((_, current) => current !== index));
    return new HttpResponse(null, { status: 204 });
  }),
];
