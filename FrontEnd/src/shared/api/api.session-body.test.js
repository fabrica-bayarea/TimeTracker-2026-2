import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from './api';
import { MANAGER_ACCESS_TOKEN_KEY } from '../auth/sessionStorage';

beforeEach(() => sessionStorage.setItem(MANAGER_ACCESS_TOKEN_KEY, 'manager-A'));
afterEach(() => {
  sessionStorage.removeItem(MANAGER_ACCESS_TOKEN_KEY);
  vi.unstubAllGlobals();
});

describe('authenticated response body session isolation', () => {
  it('discards a response when the manager changes while JSON is being read', async () => {
    let finishBody;
    let markBodyStarted;
    const bodyStarted = new Promise((resolve) => {
      markBodyStarted = resolve;
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        status: 200,
        json: () => {
          markBodyStarted();
          return new Promise((resolve) => {
            finishBody = resolve;
          });
        },
      })),
    );

    const pending = api.users();
    await bodyStarted;
    sessionStorage.setItem(MANAGER_ACCESS_TOKEN_KEY, 'manager-B');
    finishBody([]);

    await expect(pending).rejects.toMatchObject({ type: 'canceled' });
    expect(sessionStorage.getItem(MANAGER_ACCESS_TOKEN_KEY)).toBe('manager-B');
  });
});
