import { request, validateResponse } from '../core/httpClient';
import { validRealtime, validTaskCollaborators, validUsers } from '../validators';

/** @type {Pick<import('../contracts').ApiClient, 'users' | 'collaborators' | 'realtime'>} */
export const usersService = {
  users: (signal) =>
    validateResponse(request('/users/', { signal, authenticated: true }), validUsers),
  collaborators: (signal) =>
    validateResponse(request('/users/', { signal, authenticated: true }), validTaskCollaborators),
  realtime: (signal) =>
    validateResponse(
      request('/activities/realtime', { signal, authenticated: true }),
      validRealtime,
    ),
};
