import { isIsoDate } from '../lib/date';
import { validUuid } from './validators';

/** Candidate routes from #140/#157; do not activate without Backend verification. */
export function analyticsPath(kind, date, username = '', taskId = '') {
  if (!['attendance', 'tasks-summary'].includes(kind)) throw new Error('Consulta inválida');
  if (!isIsoDate(date)) throw new Error('Selecione uma data válida');
  if (taskId && (kind !== 'tasks-summary' || !validUuid(taskId))) {
    throw new Error('ID de Task inválido');
  }
  const query = new URLSearchParams({ date });
  if (username) query.set('username', username);
  if (taskId) query.set('task_id', taskId);
  return `/dashboard/${kind}?${query}`;
}
