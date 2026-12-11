import { ApiError, request, validateResponse } from '../core/httpClient';
import { validSettings } from '../validators';

/** @type {Pick<import('../contracts').ApiClient, 'settings' | 'saveSettings'>} */
export const settingsService = {
  settings: (signal) =>
    validateResponse(request('/config/', { signal, authenticated: true }), validSettings),
  saveSettings: async (payload, signal) => {
    if (import.meta.env?.VITE_ENABLE_SETTINGS_WRITES !== '1') {
      throw new ApiError('As configurações estão em somente leitura neste ambiente.', {
        type: 'client',
      });
    }
    return validateResponse(
      request('/config/', {
        method: 'PUT',
        body: JSON.stringify(payload),
        signal,
        authenticated: true,
      }),
      validSettings,
    );
  },
};
