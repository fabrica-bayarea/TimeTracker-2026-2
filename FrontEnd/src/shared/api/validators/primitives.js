const BASE64URL_SEGMENT_PATTERN = /^[A-Za-z0-9_-]+$/;
export const UUID_PATTERN = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const OFFSET_TIMESTAMP_PATTERN = /(?:Z|[+-]\d{2}:\d{2})$/i;
export const TASK_TITLE_MAX_LENGTH = 200;
export const TASK_DESCRIPTION_MAX_LENGTH = 5000;
export const TASK_COLLABORATOR_MAX = 500;

export function canAssignAnotherCollaborator(count) {
  return Number.isSafeInteger(count) && count < TASK_COLLABORATOR_MAX;
}
const TASK_TIMESTAMP_PATTERN =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})?$/i;
const ASSOCIATION_CODE_PATTERN = /^\d{6}$/;

/** @param {unknown} value */
export function validJwtAccessToken(value) {
  if (typeof value !== 'string') return false;
  const segments = value.split('.');
  return (
    segments.length === 3 &&
    segments.every((segment) => BASE64URL_SEGMENT_PATTERN.test(segment) && segment.length % 4 !== 1)
  );
}

export function optionalText(value) {
  return value == null || typeof value === 'string';
}

export function optionalBoolean(value) {
  return value === undefined || typeof value === 'boolean';
}

export function optionalDateTime(value) {
  return value == null || (typeof value === 'string' && Number.isFinite(Date.parse(value)));
}

export function uniqueUsers(value) {
  return (
    Array.isArray(value) &&
    value.every((user) => user && typeof user.username === 'string' && user.username.length > 0) &&
    new Set(value.map((user) => user.username)).size === value.length
  );
}

export function validTimestamp(value) {
  return (
    typeof value === 'string' &&
    OFFSET_TIMESTAMP_PATTERN.test(value) &&
    Number.isFinite(Date.parse(value))
  );
}

export function timestampMatchesDate(value, date, timezone) {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(value));
  const values = Object.fromEntries(parts.map(({ type, value: part }) => [type, part]));
  return date === `${values.year}-${values.month}-${values.day}`;
}

export function uniqueBy(value, keyOf) {
  return Array.isArray(value) && new Set(value.map(keyOf)).size === value.length;
}

/** @param {unknown} value */
export function validUuid(value) {
  return typeof value === 'string' && UUID_PATTERN.test(value);
}

/** @param {unknown} value */
export function validAssociationCode(value) {
  return typeof value === 'string' && ASSOCIATION_CODE_PATTERN.test(value);
}

/** @param {unknown} value */
export function validTaskTimestamp(value) {
  return (
    typeof value === 'string' &&
    TASK_TIMESTAMP_PATTERN.test(value) &&
    Number.isFinite(Date.parse(value))
  );
}

/** @param {unknown} value */
export function validTaskDescription(value) {
  return (
    value === null ||
    (typeof value === 'string' && Array.from(value).length <= TASK_DESCRIPTION_MAX_LENGTH)
  );
}

/** @param {unknown} value */
export function validTaskTitle(value) {
  if (typeof value !== 'string') return false;
  const title = value.trim();
  return title.length > 0 && Array.from(title).length <= TASK_TITLE_MAX_LENGTH;
}
