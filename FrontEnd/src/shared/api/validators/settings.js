import { optionalDateTime } from './primitives';

/** @param {any} value @returns {value is import('../contracts').SystemSettings} */
export function validSettings(value) {
  return (
    Number.isSafeInteger(value?.capture_interval_seconds) &&
    value.capture_interval_seconds > 0 &&
    Number.isSafeInteger(value?.idle_timeout_seconds) &&
    value.idle_timeout_seconds > 0 &&
    optionalDateTime(value.updated_at)
  );
}
