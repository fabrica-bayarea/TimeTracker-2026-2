import { isIsoDate, isValidTimezone } from '../../lib/date';
import {
  TASK_DESCRIPTION_MAX_LENGTH,
  UUID_PATTERN,
  uniqueBy,
  uniqueUsers,
  validTaskTitle,
  validTimestamp,
  timestampMatchesDate,
} from './primitives';
import { validTaskCollaborator } from './tasks';

/** @param {any} value @returns {value is import('../contracts').Attendance} */
export function validAttendance(value) {
  return Boolean(
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    isValidTimezone(value.timezone) &&
    isIsoDate(value.date) &&
    validTimestamp(value.as_of) &&
    Array.isArray(value.users) &&
    value.users.every((user) => {
      if (!user || typeof user.username !== 'string' || user.username.trim().length === 0) {
        return false;
      }

      const { first_activity_at: first, last_activity_at: last } = user;
      if (first === null && last === null) return true;
      if (!validTimestamp(first) || !validTimestamp(last)) return false;
      return (
        timestampMatchesDate(first, value.date, value.timezone) &&
        timestampMatchesDate(last, value.date, value.timezone) &&
        Date.parse(first) <= Date.parse(last)
      );
    }) &&
    uniqueBy(value.users, (user) => user.username),
  );
}

/** @param {any} value @returns {value is import('../contracts').TaskHours} */
export function validTaskHours(value) {
  return Boolean(
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    isIsoDate(value.start_date) &&
    isIsoDate(value.end_date) &&
    value.start_date <= value.end_date &&
    isValidTimezone(value.timezone) &&
    Array.isArray(value.tasks) &&
    value.tasks.every(
      (task) =>
        task &&
        typeof task.task_id === 'string' &&
        UUID_PATTERN.test(task.task_id) &&
        typeof task.description === 'string' &&
        task.description.trim().length > 0 &&
        Array.from(task.description).length <= TASK_DESCRIPTION_MAX_LENGTH &&
        Number.isSafeInteger(task.total_seconds) &&
        task.total_seconds >= 0,
    ) &&
    uniqueBy(value.tasks, (task) => task.task_id),
  );
}

/** @param {any} value @returns {value is import('../contracts').TaskSummary} */
export function validTaskSummary(value) {
  return Boolean(
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).every((field) => ['date', 'timezone', 'tasks'].includes(field)) &&
    isIsoDate(value.date) &&
    isValidTimezone(value.timezone) &&
    Array.isArray(value.tasks) &&
    value.tasks.every(
      (task) =>
        task &&
        typeof task === 'object' &&
        !Array.isArray(task) &&
        Object.keys(task).every((field) =>
          ['task_id', 'title', 'total_seconds', 'collaborators'].includes(field),
        ) &&
        (task.task_id === null ||
          (typeof task.task_id === 'string' && UUID_PATTERN.test(task.task_id))) &&
        validTaskTitle(task.title) &&
        Number.isSafeInteger(task.total_seconds) &&
        task.total_seconds >= 0 &&
        Array.isArray(task.collaborators) &&
        task.collaborators.every(validTaskCollaborator) &&
        uniqueBy(task.collaborators, (collaborator) => collaborator.id),
    ) &&
    uniqueBy(value.tasks, (task) => task.task_id ?? 'unassigned'),
  );
}

/** @param {any} value @returns {value is import('../contracts').DailySummary} */
export function validSummary(value) {
  return Boolean(
    value &&
    isIsoDate(value.date) &&
    uniqueUsers(value.users) &&
    value.users.every(
      (user) =>
        Number.isSafeInteger(user.total_seconds) &&
        user.total_seconds >= 0 &&
        Array.isArray(user.by_category) &&
        user.by_category.every(
          (category) =>
            category &&
            typeof category.category === 'string' &&
            (category.color === undefined || typeof category.color === 'string') &&
            Number.isSafeInteger(category.total_seconds) &&
            category.total_seconds >= 0,
        ),
    ),
  );
}
