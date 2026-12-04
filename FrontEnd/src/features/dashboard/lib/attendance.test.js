import { describe, expect, it } from 'vitest';
import {
  formatAttendanceDateTime,
  formatAttendanceTime,
  isCurrentDateInTimezone,
} from './attendance';

const timezone = 'America/Sao_Paulo';

describe('attendance date and timestamp formatting', () => {
  it('formats the same timestamp explicitly in different browser timezones', () => {
    const timestamp = '2026-11-30T11:00:00Z';
    expect(formatAttendanceTime(timestamp, 'America/Sao_Paulo')).toBe('08:00');
    expect(formatAttendanceTime(timestamp, 'UTC')).toBe('11:00');
    expect(formatAttendanceTime(timestamp, 'America/New_York')).toBe('06:00');
    expect(formatAttendanceTime(timestamp, 'Europe/Lisbon')).toBe('11:00');
  });

  it('shows the server as_of instant in the API timezone', () => {
    expect(formatAttendanceDateTime('2026-11-30T20:00:00Z', timezone)).toBe('30/11/2026, 17:00');
  });

  it('applies the Sao Paulo civil-date boundary at the UTC midnight rollover', () => {
    expect(isCurrentDateInTimezone('2026-11-30', timezone, new Date('2026-12-01T02:50:00Z'))).toBe(
      true,
    );
    expect(isCurrentDateInTimezone('2026-11-30', timezone, new Date('2026-12-01T03:10:00Z'))).toBe(
      false,
    );
    expect(isCurrentDateInTimezone('2026-12-01', timezone, new Date('2026-12-01T03:10:00Z'))).toBe(
      true,
    );
  });

  it('formats UTC timestamps on the Sao Paulo business date', () => {
    expect(formatAttendanceTime('2026-10-13T11:15:00Z', timezone)).toBe('08:15');
    expect(formatAttendanceTime('2026-10-14T02:42:00Z', timezone)).toBe('23:42');
  });

  it('uses the business date across a UTC midnight rollover', () => {
    expect(isCurrentDateInTimezone('2026-10-13', timezone, new Date('2026-10-14T02:59:00Z'))).toBe(
      true,
    );
    expect(isCurrentDateInTimezone('2026-10-13', timezone, new Date('2026-10-14T03:01:00Z'))).toBe(
      false,
    );
    expect(isCurrentDateInTimezone('2026-10-14', timezone, new Date('2026-10-14T03:01:00Z'))).toBe(
      true,
    );
  });
});
