import { http, HttpResponse } from 'msw';
import { API_BASE_URL } from '../fixtures/demoData';
import { authHandlers } from './auth';
import { dashboardHandlers } from './dashboard';
import { taskHandlers } from './tasks';
import { usersHandlers } from './users';

export { resetMockData } from '../fixtures/demoData';

export const handlers = [
  ...authHandlers,
  ...usersHandlers,
  ...taskHandlers,
  ...dashboardHandlers,
  http.all(`${API_BASE_URL}/*`, ({ request }) => {
    const { pathname } = new URL(request.url);
    return HttpResponse.json(
      {
        detail: `Sem mock de desenvolvimento para ${request.method} ${pathname}; chamada real bloqueada.`,
      },
      { status: 501 },
    );
  }),
];
