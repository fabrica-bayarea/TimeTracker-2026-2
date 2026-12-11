import { uniqueUsers, optionalText, optionalBoolean, validUuid } from './primitives';

/** @param {any} value @returns {value is import('../contracts').User[]} */
export function validUsers(value) {
  return (
    uniqueUsers(value) &&
    value.every((user) => optionalText(user.full_name) && optionalText(user.department))
  );
}

/** @param {unknown} value @returns {value is import('../contracts').TaskCollaborator[]} */
export function validTaskCollaborators(value) {
  return validUsers(value) && value.every((user) => validUuid(user.id));
}

/** @param {any} value @returns {value is import('../contracts').RealtimeEntry[]} */
export function validRealtime(value) {
  return (
    uniqueUsers(value) &&
    value.every(
      (entry) =>
        ['online', 'ausente', 'offline'].includes(entry.status) &&
        Number.isSafeInteger(entry.seconds_since_last_activity) &&
        entry.seconds_since_last_activity >= 0 &&
        optionalText(entry.process_name) &&
        optionalText(entry.window_title) &&
        optionalText(entry.hostname) &&
        optionalText(entry.category) &&
        optionalBoolean(entry.is_idle),
    )
  );
}
