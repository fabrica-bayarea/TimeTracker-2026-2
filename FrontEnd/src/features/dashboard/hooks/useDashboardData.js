import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../../../shared/api/api';
import { requestFailure } from '../../../shared/lib/requestFailure';
import { useAutoRefresh } from '../../../shared/hooks/useAutoRefresh';

export const USER_CATALOG_REFRESH_INTERVAL_MS = 5 * 60_000;

const initial = {
  key: null,
  loading: true,
  refreshing: false,
  error: null,
  data: null,
  updatedAt: null,
};

export function useDashboardData(date, username, scopeKey = '', enabled = true) {
  const [state, setState] = useState(initial);
  const active = useRef(null);
  const sequence = useRef(0);
  const previousQuery = useRef(null);
  const usersCache = useRef({ scopeKey: null, users: null, fetchedAt: 0 });

  const load = useCallback(
    async (forceUsers = false) => {
      const query = `${scopeKey}|${date}|${username}`;
      if (active.current?.query === query && !active.current.controller.signal.aborted) return;
      active.current?.controller.abort();
      const controller = new AbortController();
      active.current = { controller, query };
      const current = ++sequence.current;
      if (!enabled) {
        previousQuery.current = query;
        setState({ ...initial, key: query, loading: false });
        active.current = null;
        return;
      }
      const changed = previousQuery.current !== query;
      previousQuery.current = query;
      const cache = usersCache.current;
      const refreshUsers =
        forceUsers ||
        cache.scopeKey !== scopeKey ||
        cache.users === null ||
        Date.now() - cache.fetchedAt >= USER_CATALOG_REFRESH_INTERVAL_MS;
      setState((previous) => ({
        ...previous,
        key: query,
        data: changed ? null : previous.data,
        updatedAt: changed ? null : previous.updatedAt,
        loading: changed || !previous.data,
        refreshing: !changed && !!previous.data,
        error: null,
      }));
      try {
        const [summary, users, realtime] = await Promise.allSettled([
          api.summary(date, username, controller.signal),
          refreshUsers
            ? api.users(controller.signal).then((value) => {
                if (!controller.signal.aborted) {
                  usersCache.current = { scopeKey, users: value, fetchedAt: Date.now() };
                }
                return value;
              })
            : Promise.resolve(cache.users),
          api.realtime(controller.signal),
        ]);
        if (controller.signal.aborted || current !== sequence.current) return;
        const cachedUsers =
          usersCache.current.scopeKey === scopeKey ? usersCache.current.users : null;
        const hasUsers = users.status === 'fulfilled' || cachedUsers !== null;
        const availability = {
          summary:
            summary.status === 'fulfilled' &&
            summary.value.date === date &&
            (!username || summary.value.users.every((user) => user.username === username)),
          users: hasUsers,
          usersFresh: refreshUsers && users.status === 'fulfilled',
          realtime: realtime.status === 'fulfilled',
        };
        setState({
          key: query,
          loading: false,
          refreshing: false,
          error:
            [
              requestFailure(summary, availability.summary, 'Resumo'),
              requestFailure(users, users.status === 'fulfilled', 'Usuários'),
              requestFailure(realtime, availability.realtime, 'Atividade'),
            ]
              .filter(Boolean)
              .join('; ') || null,
          data: {
            summary: availability.summary ? summary.value : null,
            users: users.status === 'fulfilled' ? users.value : cachedUsers || [],
            realtime: availability.realtime ? realtime.value : [],
            availability,
          },
          updatedAt: availability.summary || availability.realtime ? new Date() : null,
        });
      } finally {
        if (active.current?.controller === controller) active.current = null;
      }
    },
    [date, enabled, scopeKey, username],
  );

  useEffect(() => {
    load();
    return () => active.current?.controller.abort();
  }, [load]);
  useAutoRefresh(load, enabled);

  const currentState = state.key === `${scopeKey}|${date}|${username}` ? state : initial;
  return { ...currentState, refresh: () => load(true) };
}
