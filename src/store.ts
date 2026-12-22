/** Everything is saved in localStorage under one key. No accounts, no server. */

export interface GameRecord {
  moves: string; // folds currently applied (after undos), e.g. "v2+h1-"
  folds: number; // total folds made, including ones later undone
  hints: number;
  solved: boolean;
  gaveUp: boolean;
  /** true if finished on the puzzle's own day (counts toward streaks and stats) */
  onDay: boolean;
}

export type Theme = 'light' | 'dark';

export interface SaveData {
  v: 1;
  games: Record<string, GameRecord>;
  tutorialDone: boolean;
  theme: Theme | null;
}

const KEY = 'pleat:v1';

export function emptySave(): SaveData {
  return { v: 1, games: {}, tutorialDone: false, theme: null };
}

export function load(storage: Storage | undefined = globalThis.localStorage): SaveData {
  try {
    const raw = storage?.getItem(KEY);
    if (!raw) return emptySave();
    const parsed = JSON.parse(raw);
    if (parsed?.v !== 1 || typeof parsed.games !== 'object') return emptySave();
    return { ...emptySave(), ...parsed };
  } catch {
    return emptySave();
  }
}

export function save(data: SaveData, storage: Storage | undefined = globalThis.localStorage): void {
  try {
    storage?.setItem(KEY, JSON.stringify(data));
  } catch {
    /* private mode or storage full: the game still works, it just won't remember */
  }
}

export function newRecord(): GameRecord {
  return { moves: '', folds: 0, hints: 0, solved: false, gaveUp: false, onDay: false };
}

/** 3 stars at par, 2 within par+2, otherwise 1. Each hint costs one star (minimum 1). Giving up scores 0. */
export function starsFor(rec: GameRecord, par: number): number {
  if (!rec.solved) return 0;
  const base = rec.folds <= par ? 3 : rec.folds <= par + 2 ? 2 : 1;
  return Math.max(1, base - rec.hints);
}

export interface Stats {
  played: number;
  solved: number;
  winRate: number;
  currentStreak: number;
  maxStreak: number;
  /** count of finished daily games by stars: index 0 = gave up, 1..3 = stars */
  distribution: [number, number, number, number];
}

export function computeStats(data: SaveData, today: number, parOf: (id: number) => number): Stats {
  const daily = Object.entries(data.games)
    .map(([id, g]) => [Number(id), g] as const)
    .filter(([, g]) => g.onDay && (g.solved || g.gaveUp));
  const won = (id: number) => {
    const g = data.games[id];
    return !!g && g.onDay && g.solved;
  };
  const distribution: Stats['distribution'] = [0, 0, 0, 0];
  for (const [id, g] of daily) distribution[starsFor(g, parOf(id))]++;

  // Current streak: consecutive daily wins ending today, or yesterday if today isn't won yet.
  let currentStreak = 0;
  let n = won(today) ? today : today - 1;
  while (won(n)) {
    currentStreak++;
    n--;
  }
  let maxStreak = 0;
  let run = 0;
  const ids = daily.map(([id]) => id).sort((a, b) => a - b);
  let prev = -Infinity;
  for (const id of ids) {
    if (!won(id)) {
      run = 0;
    } else {
      run = id === prev + 1 && won(prev) ? run + 1 : 1;
    }
    maxStreak = Math.max(maxStreak, run);
    prev = id;
  }
  const played = daily.length;
  const solved = daily.filter(([, g]) => g.solved).length;
  return {
    played,
    solved,
    winRate: played ? Math.round((solved / played) * 100) : 0,
    currentStreak,
    maxStreak: Math.max(maxStreak, currentStreak),
    distribution,
  };
}
