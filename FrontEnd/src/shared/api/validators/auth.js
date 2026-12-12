import { validAssociationCode, validJwtAccessToken } from './primitives';

/** @param {any} value @returns {value is import('../contracts').Manager} */
export function validManager(value) {
  const manager = /** @type {Record<string, unknown>} */ (value);
  return Boolean(
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).every((field) =>
      ['id', 'email', 'created_at', 'association_code'].includes(field),
    ) &&
    typeof value.id === 'string' &&
    /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value.id) &&
    typeof value.email === 'string' &&
    value.email.length > 0 &&
    !/\s/.test(value.email) &&
    value.email.includes('@') &&
    typeof value.created_at === 'string' &&
    Number.isFinite(Date.parse(value.created_at)) &&
    (manager.association_code === undefined || validAssociationCode(manager.association_code)),
  );
}

/** @param {unknown} value @returns {value is import('../contracts').ManagerProfile} */
export function validManagerProfile(value) {
  return (
    validManager(value) &&
    validAssociationCode(/** @type {Record<string, unknown>} */ (value).association_code)
  );
}

/** @param {any} value @returns {value is import('../contracts').ManagerToken} */
export function validManagerToken(value) {
  return Boolean(
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).every((field) =>
      ['access_token', 'token_type', 'expires_in'].includes(field),
    ) &&
    validJwtAccessToken(value.access_token) &&
    value.token_type === 'bearer' &&
    Number.isSafeInteger(value.expires_in) &&
    value.expires_in > 0,
  );
}
