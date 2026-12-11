import { http, HttpResponse } from 'msw';
import {
  API_BASE_URL,
  DEMO_MANAGER_TOKEN,
  credentialsAreValid,
  demoManager,
  demoManagerProfile,
  setDemoManagerEmail,
} from '../fixtures/demoData';
import { validManager, validManagerProfile, validManagerToken } from '../../shared/api/validators';

export const authHandlers = [
  http.post(`${API_BASE_URL}/auth/register`, async ({ request }) => {
    const body = await request.json().catch(() => null);
    if (!credentialsAreValid(body, { register: true })) {
      return HttpResponse.json({ detail: 'Credenciais inválidas' }, { status: 422 });
    }
    setDemoManagerEmail(body.email);
    const manager = demoManager();
    return validManager(manager)
      ? HttpResponse.json(manager, { status: 201 })
      : HttpResponse.json({ detail: 'Gestor demonstrativo inválido' }, { status: 500 });
  }),
  http.post(`${API_BASE_URL}/auth/login`, async ({ request }) => {
    const body = await request.json().catch(() => null);
    if (!credentialsAreValid(body)) {
      return HttpResponse.json({ detail: 'Credenciais inválidas' }, { status: 422 });
    }
    setDemoManagerEmail(body.email);
    const token = { access_token: DEMO_MANAGER_TOKEN, token_type: 'bearer', expires_in: 3600 };
    return validManagerToken(token)
      ? HttpResponse.json(token)
      : HttpResponse.json({ detail: 'Token demonstrativo inválido' }, { status: 500 });
  }),
  http.get(`${API_BASE_URL}/auth/me`, ({ request }) => {
    if (request.headers.get('authorization') !== `Bearer ${DEMO_MANAGER_TOKEN}`) {
      return HttpResponse.json({ detail: 'Token demonstrativo inválido' }, { status: 401 });
    }
    const manager = demoManagerProfile();
    return validManagerProfile(manager)
      ? HttpResponse.json(manager)
      : HttpResponse.json({ detail: 'Gestor demonstrativo inválido' }, { status: 500 });
  }),
];
