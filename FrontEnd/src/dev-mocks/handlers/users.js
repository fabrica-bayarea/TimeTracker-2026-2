import { http, HttpResponse } from 'msw';
import {
  API_BASE_URL,
  collaborators,
  isDemoManagerRequest,
  unauthorizedResponse,
} from '../fixtures/demoData';

export const usersHandlers = [
  http.get(`${API_BASE_URL}/users/`, ({ request }) => {
    if (!isDemoManagerRequest(request)) return unauthorizedResponse();
    return HttpResponse.json(collaborators);
  }),
];
