import { resolveBusinessTimezone } from './date';

/** Format seconds elapsed since an activity record, as supplied by the API. */
export function formatLastRead(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '—';
  if (seconds < 60) return `${Math.floor(seconds)}s atrás`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}min atrás`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return remainingMinutes ? `${hours}h ${remainingMinutes}min atrás` : `${hours}h atrás`;
}

/** Advance the API age by monotonic session time elapsed since its response arrived. */
export function formatLastReadAt(seconds, observedAt, now) {
  if (!Number.isFinite(seconds) || seconds < 0) return '—';

  if (!Number.isFinite(observedAt) || !Number.isFinite(now)) return formatLastRead(seconds);

  const elapsedSeconds = Math.max(0, Math.floor((now - observedAt) / 1000));
  return formatLastRead(seconds + elapsedSeconds);
}

/** Format elapsed time since a monotonic timestamp. */
export function formatElapsedSince(observedAt, now) {
  if (!Number.isFinite(observedAt) || !Number.isFinite(now)) return '—';
  return formatLastRead(Math.max(0, Math.floor((now - observedAt) / 1000)));
}

function timestampDate(timestamp) {
  const timestampMs = typeof timestamp === 'number' ? timestamp : Date.parse(timestamp);
  return Number.isFinite(timestampMs) ? new Date(timestampMs) : null;
}

/** Format an API response receipt in the configured business timezone by default. */
export function formatQueryUpdatedAt(timestamp, timezone = resolveBusinessTimezone()) {
  const date = timestampDate(timestamp);
  if (!date) return '—';

  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: timezone,
  }).format(date);
}

/** Format a response receipt time without changing the explicitly chosen timezone. */
export function formatQueryTime(timestamp, timezone = resolveBusinessTimezone()) {
  const date = timestampDate(timestamp);
  if (!date) return '—';

  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: timezone,
  }).format(date);
}
