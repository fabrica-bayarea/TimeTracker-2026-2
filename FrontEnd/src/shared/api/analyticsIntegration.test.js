import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from './api';
import { AUTH_REQUIRED_EVENT, MANAGER_ACCESS_TOKEN_KEY } from '../auth/sessionStorage';

const date = '2026-11-30';
const taskId = '550e8400-e29b-41d4-a716-446655440000';
const token = 'old-manager-token';
const attendance = {
  date,
  timezone: 'America/Sao_Paulo',
  as_of: '2026-11-30T20:00:00Z',
  users: [
    {
      username: 'ana',
      first_activity_at: '2026-11-30T11:00:00Z',
      last_activity_at: '2026-11-30T19:00:00Z',
    },
  ],
};
const summary = {
  date,
  timezone: 'America/Sao_Paulo',
  tasks: [{ task_id: taskId, title: 'Relatório', total_seconds: 5400, collaborators: [] }],
};

beforeEach(() => sessionStorage.setItem(MANAGER_ACCESS_TOKEN_KEY, token));
afterEach(() => {
  sessionStorage.removeItem(MANAGER_ACCESS_TOKEN_KEY);
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function mockResponse(body, status = 200) {
  return { ok: status === 200, status, json: async () => body };
}

describe('analytics autenticado', () => {
  it('consulta as duas rotas com Bearer, filtros e os totais intactos', async () => {
    const fetchMock = vi.fn(async (url) =>
      mockResponse(url.includes('/attendance') ? attendance : summary),
    );
    vi.stubGlobal('fetch', fetchMock);
    await expect(api.attendance(date, 'ana')).resolves.toEqual(attendance);
    await expect(api.taskSummary(date, 'ana', taskId)).resolves.toEqual(summary);
    for (const [url, options] of fetchMock.mock.calls) {
      const parsed = new URL(url, 'https://frontend.example.test');
      expect(parsed.searchParams.get('date')).toBe(date);
      expect(parsed.searchParams.get('username')).toBe('ana');
      expect(options.headers.get('Authorization')).toBe(`Bearer ${token}`);
    }
    expect(
      new URL(fetchMock.mock.calls[1][0], 'https://frontend.example.test').searchParams.get(
        'task_id',
      ),
    ).toBe(taskId);
  });

  it('não faz requisição com data ou Task inválida', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(api.attendance('2026-02-30')).rejects.toThrow();
    await expect(api.taskSummary(date, '', 'invalida')).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejeita resposta de outra data, colaborador ou Task', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => mockResponse(attendance)),
    );
    await expect(api.attendance(date, 'bruno')).rejects.toMatchObject({ type: 'invalid-response' });
    await expect(api.attendance('2026-11-29')).rejects.toMatchObject({ type: 'invalid-response' });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => mockResponse(summary)),
    );
    await expect(
      api.taskSummary(date, '', '123e4567-e89b-42d3-a456-426614174000'),
    ).rejects.toMatchObject({ type: 'invalid-response' });
  });

  it('rejeita linhas analíticas com colaboradores fora do filtro de username', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        mockResponse({
          ...summary,
          tasks: [
            {
              ...summary.tasks[0],
              collaborators: [{ id: 'd94a4d6c-8542-4c3e-889b-89db302ef4cc', username: 'bruno' }],
            },
          ],
        }),
      ),
    );
    await expect(api.taskSummary(date, 'ana')).rejects.toMatchObject({ type: 'invalid-response' });
  });

  it('aceita qualquer fuso IANA válido quando alinhado e comunica incompatibilidade de configuração', async () => {
    const otherTimezone = { ...summary, timezone: 'UTC' };
    vi.stubEnv('VITE_BUSINESS_TIMEZONE', 'UTC');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => mockResponse(otherTimezone)),
    );
    await expect(api.taskSummary(date)).resolves.toEqual(otherTimezone);

    vi.stubEnv('VITE_BUSINESS_TIMEZONE', 'America/Sao_Paulo');
    await expect(api.taskSummary(date)).rejects.toThrow(/fusos de negócio diferentes/);

    vi.stubEnv('VITE_BUSINESS_TIMEZONE', 'UTC');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => mockResponse(attendance)),
    );
    await expect(api.attendance(date)).rejects.toThrow(/fusos de negócio diferentes/);
  });

  it('rejeita durações inválidas e distingue rota ausente de lista vazia', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        mockResponse({ ...summary, tasks: [{ ...summary.tasks[0], total_seconds: null }] }),
      ),
    );
    await expect(api.taskSummary(date)).rejects.toMatchObject({ type: 'invalid-response' });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => mockResponse({}, 404)),
    );
    await expect(api.taskSummary(date)).rejects.toMatchObject({ status: 404 });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => mockResponse({ ...summary, tasks: [] })),
    );
    await expect(api.taskSummary(date)).resolves.toEqual({ ...summary, tasks: [] });
  });

  it('rejeita dados analíticos sem sessão antes de fetch', async () => {
    sessionStorage.removeItem(MANAGER_ACCESS_TOKEN_KEY);
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(api.attendance(date)).rejects.toMatchObject({ status: 401 });
    await expect(api.taskSummary(date)).rejects.toMatchObject({ status: 401 });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('não encerra a sessão nova quando uma consulta antiga retorna 401', async () => {
    let respond;
    vi.stubGlobal(
      'fetch',
      vi.fn(
        () =>
          new Promise((resolve) => {
            respond = resolve;
          }),
      ),
    );
    const handler = vi.fn();
    window.addEventListener(AUTH_REQUIRED_EVENT, handler);
    try {
      const pending = api.users();
      sessionStorage.setItem(MANAGER_ACCESS_TOKEN_KEY, 'new-manager-token');
      respond(mockResponse({}, 401));
      await expect(pending).rejects.toMatchObject({ status: 401 });
      expect(handler).not.toHaveBeenCalled();
      expect(sessionStorage.getItem(MANAGER_ACCESS_TOKEN_KEY)).toBe('new-manager-token');
    } finally {
      window.removeEventListener(AUTH_REQUIRED_EVENT, handler);
    }
  });

  it('mantém a notificação de 401 quando o token pertence à sessão atual', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => mockResponse({}, 401)),
    );
    const handler = vi.fn();
    window.addEventListener(AUTH_REQUIRED_EVENT, handler);
    try {
      await expect(api.users()).rejects.toMatchObject({ status: 401 });
      expect(handler).toHaveBeenCalledTimes(1);
    } finally {
      window.removeEventListener(AUTH_REQUIRED_EVENT, handler);
    }
  });
});
