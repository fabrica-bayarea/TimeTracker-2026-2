import { ApiError, request, validateResponse } from '../core/httpClient';
import {
  validJwtAccessToken,
  validManager,
  validManagerProfile,
  validManagerToken,
} from '../validators';

/** @param {unknown} credentials */
function managerCredentialsBody(credentials) {
  if (!credentials || typeof credentials !== 'object' || Array.isArray(credentials)) {
    throw new ApiError('Credenciais inválidas', { type: 'client' });
  }

  const payload = /** @type {Record<string, unknown>} */ (credentials);
  const { email, password } = payload;
  if (
    typeof email !== 'string' ||
    email.trim().length === 0 ||
    typeof password !== 'string' ||
    password.length === 0
  ) {
    throw new ApiError('Credenciais inválidas', { type: 'client' });
  }

  return { email, password };
}

/** @type {Pick<import('../contracts').ApiClient, 'registerManager' | 'loginManager' | 'getCurrentManager' | 'getAssociationCode'>} */
export const authService = {
  registerManager: async (credentials, signal) =>
    validateResponse(
      request('/auth/register', {
        method: 'POST',
        body: JSON.stringify(managerCredentialsBody(credentials)),
        signal,
        omitErrorDetails: true,
      }),
      validManager,
    ),
  loginManager: async (credentials, signal) =>
    validateResponse(
      request('/auth/login', {
        method: 'POST',
        body: JSON.stringify(managerCredentialsBody(credentials)),
        signal,
        omitErrorDetails: true,
      }),
      validManagerToken,
    ),
  getCurrentManager: async (accessToken, signal) => {
    if (!validJwtAccessToken(accessToken)) {
      throw new ApiError('Token JWT inválido', { type: 'client' });
    }

    return validateResponse(
      request('/auth/me', {
        signal,
        headers: { Authorization: `Bearer ${accessToken}` },
        omitErrorDetails: true,
      }),
      validManagerProfile,
    );
  },
  getAssociationCode: async (signal) => {
    const manager = await validateResponse(
      request('/auth/me', { signal, authenticated: true, omitErrorDetails: true }),
      validManagerProfile,
    );
    return manager.association_code;
  },
};
