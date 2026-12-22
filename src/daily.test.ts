import { describe, expect, it } from 'vitest';
import {
  dateOfPuzzle,
  formatCountdown,
  msUntilNextPuzzle,
  puzzleNumberFor,
  weekdayOfPuzzle,
} from './daily';

// These run under several TZ values (npm run test:tz) as well as the machine's own.
describe(`daily calendar (TZ=${process.env.TZ ?? 'local'})`, () => {
  it('puzzle #1 is 1 Dec 2026 and launch day is #22', () => {
    expect(puzzleNumberFor(new Date(2026, 11, 1, 0, 0, 0))).toBe(1);
    expect(puzzleNumberFor(new Date(2026, 11, 22, 12))).toBe(22);
    expect(dateOfPuzzle(22).toISOString().slice(0, 10)).toBe('2026-12-22');
  });

  it('switches exactly at local midnight', () => {
    const before = new Date(2027, 2, 13, 23, 59, 59, 999);
    const after = new Date(2027, 2, 14, 0, 0, 0, 0);
    expect(puzzleNumberFor(after)).toBe(puzzleNumberFor(before) + 1);
    expect(msUntilNextPuzzle(before)).toBe(1);
  });

  it('is one puzzle per calendar day through DST changes and year ends', () => {
    let prev = puzzleNumberFor(new Date(2026, 11, 1, 12));
    for (let d = 1; d < 900; d++) {
      const n = puzzleNumberFor(new Date(2026, 11, 1 + d, 12));
      expect(n).toBe(prev + 1);
      // the same day at 00:30 and 23:30 gets the same number
      expect(puzzleNumberFor(new Date(2026, 11, 1 + d, 0, 30))).toBe(n);
      expect(puzzleNumberFor(new Date(2026, 11, 1 + d, 23, 30))).toBe(n);
      prev = n;
    }
  });

  it('weekday follows the calendar date', () => {
    expect(weekdayOfPuzzle(1)).toBe(2); // 1 Dec 2026 is a Tuesday
    expect(weekdayOfPuzzle(22)).toBe(2);
    expect(weekdayOfPuzzle(27)).toBe(0);
  });

  it('countdown is never longer than a day (25h on a DST fall-back day) and formats cleanly', () => {
    const ms = msUntilNextPuzzle(new Date(2027, 5, 1, 0, 0, 0));
    expect(ms).toBeGreaterThan(22 * 3600_000);
    expect(ms).toBeLessThanOrEqual(25 * 3600_000);
    expect(formatCountdown(3_723_400)).toBe('01:02:04');
    expect(formatCountdown(-5)).toBe('00:00:00');
  });
});
