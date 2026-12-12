import { ApiError, request, requestNoContent, validateResponse } from '../core/httpClient';
import {
  validTask,
  validTaskCreatePayload,
  validTasks,
  validTaskUpdatePayload,
  validUuid,
} from '../validators';

/** @type {Pick<import('../contracts').ApiClient, 'tasks' | 'getTask' | 'createTask' | 'updateTask' | 'deleteTask'>} */
export const tasksService = {
  tasks: (signal) =>
    validateResponse(request('/tasks/', { signal, authenticated: true }), validTasks),
  getTask: async (taskId, signal) => {
    if (!validUuid(taskId)) throw new ApiError('ID de Task inválido', { type: 'client' });
    return validateResponse(
      request(`/tasks/${taskId}`, { signal, authenticated: true }),
      validTask,
    );
  },
  createTask: async (payload, signal) => {
    if (!validTaskCreatePayload(payload)) {
      throw new ApiError('Dados inválidos para criar a Task', { type: 'client' });
    }
    return validateResponse(
      request('/tasks/', {
        method: 'POST',
        body: JSON.stringify(payload),
        signal,
        authenticated: true,
      }),
      validTask,
    );
  },
  updateTask: async (taskId, payload, signal) => {
    if (!validUuid(taskId)) throw new ApiError('ID de Task inválido', { type: 'client' });
    if (!validTaskUpdatePayload(payload)) {
      throw new ApiError('Dados inválidos para atualizar a Task', { type: 'client' });
    }
    return validateResponse(
      request(`/tasks/${taskId}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
        signal,
        authenticated: true,
      }),
      validTask,
    );
  },
  deleteTask: async (taskId, signal) => {
    if (!validUuid(taskId)) throw new ApiError('ID de Task inválido', { type: 'client' });
    return requestNoContent(`/tasks/${taskId}`, {
      method: 'DELETE',
      signal,
      authenticated: true,
    });
  },
};
