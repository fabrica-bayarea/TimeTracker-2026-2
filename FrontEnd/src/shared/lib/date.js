export const DEFAULT_BUSINESS_TIMEZONE = 'America/Sao_Paulo';

export function isValidTimezone(timezone) {
  if (typeof timezone !== 'string' || !timezone.trim()) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone: timezone }).format(0);
    return true;
  } catch {
    return false;
  }
}

export function resolveLocalTimezone() {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return isValidTimezone(timezone) ? timezone : 'UTC';
}

export function resolveBusinessTimezone(configured = import.meta.env?.VITE_BUSINESS_TIMEZONE) {
  const timezone =
    typeof configured === 'string' && configured.trim()
      ? configured.trim()
      : DEFAULT_BUSINESS_TIMEZONE;
  if (!isValidTimezone(timezone)) {
    throw new RangeError(
      'VITE_BUSINESS_TIMEZONE deve conter um fuso IANA válido, como America/Sao_Paulo.',
    );
  }
  return timezone;
}

/** Returns the business civil date, independent of the browser timezone. */
export function todayIso(now = new Date(), timezone = resolveBusinessTimezone()) {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function isIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
