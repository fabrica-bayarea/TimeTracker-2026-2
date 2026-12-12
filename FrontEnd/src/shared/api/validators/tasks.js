import {
  TASK_COLLABORATOR_MAX,
  UUID_PATTERN,
  optionalText,
  uniqueBy,
  validTaskDescription,
  validTaskTimestamp,
  validTaskTitle,
  validUuid,
} from './primitives';

/** @param {unknown} value */
export function validTaskCreatePayload(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const payload = /** @type {Record<string, unknown>} */ (value);
  if (
    !Object.keys(payload).every((field) =>
      ['title', 'description', 'collaborator_ids'].includes(field),
    ) ||
    !validTaskTitle(payload.title) ||
    (Object.hasOwn(payload, 'description') && !validTaskDescription(payload.description))
  ) {
    return false;
  }
  if (!Object.hasOwn(payload, 'collaborator_ids')) return true;
  return (
    Array.isArray(payload.collaborator_ids) &&
    payload.collaborator_ids.length <= TASK_COLLABORATOR_MAX &&
    payload.collaborator_ids.every(validUuid) &&
    uniqueBy(payload.collaborator_ids, (id) => id)
  );
}

/** @param {unknown} value */
export function validTaskUpdatePayload(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const payload = /** @type {Record<string, unknown>} */ (value);
  const fields = Object.keys(payload);
  if (
    fields.length === 0 ||
    !fields.every((field) => ['title', 'description', 'collaborator_ids'].includes(field))
  ) {
    return false;
  }
  if (Object.hasOwn(payload, 'title') && !validTaskTitle(payload.title)) return false;
  if (Object.hasOwn(payload, 'description') && !validTaskDescription(payload.description)) {
    return false;
  }
  if (!Object.hasOwn(payload, 'collaborator_ids')) return true;
  return (
    Array.isArray(payload.collaborator_ids) &&
    payload.collaborator_ids.length <= TASK_COLLABORATOR_MAX &&
    payload.collaborator_ids.every(validUuid) &&
    uniqueBy(payload.collaborator_ids, (id) => id)
  );
}

export function validTaskCollaborator(value) {
  return Boolean(
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).every((field) => ['id', 'username', 'full_name'].includes(field)) &&
    typeof value.id === 'string' &&
    UUID_PATTERN.test(value.id) &&
    typeof value.username === 'string' &&
    value.username.trim().length > 0 &&
    optionalText(value.full_name),
  );
}

/** @param {any} value @returns {value is import('../contracts').Task} */
export function validTask(value) {
  return Boolean(
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).every((field) =>
      ['id', 'title', 'description', 'collaborators', 'created_at', 'updated_at'].includes(field),
    ) &&
    typeof value.id === 'string' &&
    UUID_PATTERN.test(value.id) &&
    validTaskTitle(value.title) &&
    validTaskDescription(value.description) &&
    Array.isArray(value.collaborators) &&
    value.collaborators.every(validTaskCollaborator) &&
    uniqueBy(value.collaborators, (collaborator) => collaborator.id) &&
    validTaskTimestamp(value.created_at) &&
    validTaskTimestamp(value.updated_at),
  );
}

/** @param {any} value @returns {value is import('../contracts').Task[]} */
export function validTasks(value) {
  return Array.isArray(value) && value.every(validTask) && uniqueBy(value, (task) => task.id);
}
