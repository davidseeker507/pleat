/**
 * Calendar logic. Puzzle #1 is 1 December 2026. A new puzzle starts at the
 * player's local midnight, and puzzle #N belongs to the same calendar date
 * everywhere in the world.
 */
const DAY = 86_400_000;
export const EPOCH_UTC = Date.UTC(2026, 11, 1);

/** Calendar date as a UTC midnight timestamp, independent of DST. */
function localDateUTC(d: Date): number {
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
}

export function puzzleNumberFor(d: Date = new Date()): number {
  return Math.round((localDateUTC(d) - EPOCH_UTC) / DAY) + 1;
}

export function dateOfPuzzle(n: number): Date {
  return new Date(EPOCH_UTC + (n - 1) * DAY);
}

/** 0 = Sunday … 6 = Saturday, for the puzzle's calendar date. */
export function weekdayOfPuzzle(n: number): number {
  return dateOfPuzzle(n).getUTCDay();
}

export function formatPuzzleDate(n: number, locale?: string): string {
  return dateOfPuzzle(n).toLocaleDateString(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function msUntilNextPuzzle(now: Date = new Date()): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return next.getTime() - now.getTime();
}

export function formatCountdown(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return [hh, mm, ss].map((v) => String(v).padStart(2, '0')).join(':');
}
