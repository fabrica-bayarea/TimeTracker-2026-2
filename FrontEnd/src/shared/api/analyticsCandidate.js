import { isIsoDate } from '../lib/date';
import { validUuid } from './validators';

/** Query paths for the authenticated analytics routes introduced for #140/#157. */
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
