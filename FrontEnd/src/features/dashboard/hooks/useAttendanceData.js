import { useCallback, useEffect, useRef, useState } from 'react';
import { validAttendance } from '../../../shared/api/validators';

export function useAttendanceData(source, date, username, scopeKey = '', refreshVersion = 0) {
  const query = JSON.stringify([scopeKey, date, username, refreshVersion]);
  const [state, setState] = useState({ query: null, loading: true, error: null, data: null });
  const active = useRef(null);

  const load = useCallback(async () => {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setState({ query, data: null, loading: true, error: null });
    try {
      const data = await source.attendance(date, username, controller.signal);
      if (!validAttendance(data) || data.date !== date) {
        throw new Error('A resposta de jornada é inválida ou não corresponde à data selecionada.');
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
    }
  }, [date, query, source, username]);

  useEffect(() => {
    void load();
    return () => active.current?.abort();
  }, [load]);

  const current = state.query === query ? state : { loading: true, error: null, data: null };
  return { loading: current.loading, error: current.error, data: current.data, refresh: load };
}
