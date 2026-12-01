import { describe, expect, it } from 'vitest';
import { fmtDuration } from './duration';

describe('fmtDuration', () => {
  it('rejects NaN as an invalid duration', () => {
    expect(fmtDuration(NaN)).toBe('\u2014');
  });

  it('formats whole hours and minutes, including a numeric string', () => {
    expect(fmtDuration()).toBe('0h 00min');
    expect(fmtDuration(0)).toBe('0h 00min');
    expect(fmtDuration(1)).toBe('1s');
    expect(fmtDuration(3599)).toBe('0h 59min');
    expect(fmtDuration('3600')).toBe('1h 00min');
    expect(fmtDuration(900)).toBe('0h 15min');
    expect(fmtDuration(1800)).toBe('0h 30min');
    expect(fmtDuration(15)).toBe('15s');
    expect(fmtDuration(59)).toBe('59s');
    expect(fmtDuration(60)).toBe('0h 01min');
  });

  it('formats 90 minutes and preserves totals above 24 hours', () => {
    expect(fmtDuration(5400)).toBe('1h 30min');
    expect(fmtDuration(28800)).toBe('8h 00min');
    expect(fmtDuration(86400)).toBe('24h 00min');
    expect(fmtDuration(90000)).toBe('25h 00min');
    expect(fmtDuration(172800)).toBe('48h 00min');
  });

  it.each([null, '', '   ', false, true, []])(
    'rejects absent or non-numeric duration: %j',
    (value) => {
      expect(fmtDuration(value)).toBe('—');
    },
  );

  it('returns an em dash for negative, fractional, unsafe or non-finite values', () => {
    expect(fmtDuration(-1)).toBe('—');
    expect(fmtDuration('invalid')).toBe('—');
    expect(fmtDuration(Infinity)).toBe('—');
    expect(fmtDuration(1.5)).toBe('—');
    expect(fmtDuration(Number.MAX_SAFE_INTEGER + 1)).toBe('—');
  });
});
