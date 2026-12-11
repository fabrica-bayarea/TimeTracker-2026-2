import { isIsoDate } from '../../lib/date';
import { ApiError, request } from '../core/httpClient';

function summaryPath(date, username = '') {
  if (!isIsoDate(date)) {
    throw new Error('Selecione uma data válida');
  }
  const query = new URLSearchParams({ date });
  if (username) query.set('username', username);
  return `/dashboard/summary?${query}`;
}

function exportPath(format, date, username = '') {
  if (!['csv', 'pdf'].includes(format)) throw new Error('Formato de exportação inválido');
  return summaryPath(date, username).replace('/summary?', `/export/${format}?`);
}

/** @type {Pick<import('../contracts').ApiClient, 'exportFile'>} */
export const reportsService = {
  async exportFile(format, date, username = '', signal) {
    return request(
      exportPath(format, date, username),
      { signal, authenticated: true },
      (response) => {
        const expectedType = format === 'csv' ? 'text/csv' : 'application/pdf';
        const contentType = response.headers?.get('content-type');
        if (!contentType || contentType.split(';')[0].trim().toLowerCase() !== expectedType) {
          throw new ApiError('Formato de resposta inválido', { type: 'invalid-response' });
        }
        return response.blob();
      },
    );
  },
};
