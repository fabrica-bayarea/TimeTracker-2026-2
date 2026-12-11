import { useCallback, useEffect, useRef, useState } from 'react';
import { validAttendance } from '../../../shared/api/validators';
import { useAutoRefresh } from '../../../shared/hooks/useAutoRefresh';
import { resolveBusinessTimezone } from '../../../shared/lib/date';
import { isCurrentDateInTimezone } from '../lib/attendance';

export function useAttendanceData(source, date, username, scopeKey = '', refreshVersion = 0) {
  const query = JSON.stringify([scopeKey, date, username, refreshVersion]);
  const [state, setState] = useState({ query: null, loading: true, error: null, data: null });
  const active = useRef(null);

  const load = useCallback(async () => {
    if (active.current && !active.current.signal.aborted) return;
    const controller = new AbortController();
    active.current = controller;
    setState({ query, data: null, loading: true, error: null });
    try {
      const data = await source.attendance(date, username, controller.signal);
      if (
        !validAttendance(data) ||
        data.date !== date ||
        (username && data.users.some((person) => person.username !== username))
      ) {
        throw new Error(
          'A resposta de jornada é inválida ou não corresponde aos filtros selecionados.',
        );
      }
      if (!controller.signal.aborted) setState({ query, loading: false, error: null, data });
    } catch (cause) {
      if (!controller.signal.aborted) {
        setState({
          query,
          loading: false,
          data: null,
          error: cause?.message || 'Fonte de jornada indisponível.',
        });
      }
    } finally {
      if (active.current === controller) active.current = null;
    }
  }, [date, query, source, username]);

  useEffect(() => {
    void load();
    return () => active.current?.abort();
  }, [load]);

  const currentBusinessDay = isCurrentDateInTimezone(date, resolveBusinessTimezone());
  useAutoRefresh(load, Boolean(currentBusinessDay));

  const current = state.query === query ? state : { loading: true, error: null, data: null };
  return { loading: current.loading, error: current.error, data: current.data, refresh: load };
}
