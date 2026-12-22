import { describe, expect, it } from 'vitest';
import { shareText } from './share';
import { computeStats, emptySave, load, newRecord, save, starsFor, type GameRecord, type SaveData } from './store';

const win = (folds: number, extra: Partial<GameRecord> = {}): GameRecord => ({
  ...newRecord(),
  folds,
  solved: true,
  onDay: true,
  ...extra,
});

function memoryStorage(): Storage {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
    clear: () => m.clear(),
    key: (i) => [...m.keys()][i] ?? null,
    get length() {
      return m.size;
    },
  };
}

describe('stars', () => {
  it('scores by folds against par, hints cost a star, giving up is zero', () => {
    expect(starsFor(win(4), 4)).toBe(3);
    expect(starsFor(win(6), 4)).toBe(2);
    expect(starsFor(win(7), 4)).toBe(1);
    expect(starsFor(win(4, { hints: 1 }), 4)).toBe(2);
    expect(starsFor(win(9, { hints: 3 }), 4)).toBe(1);
    expect(starsFor({ ...newRecord(), gaveUp: true, onDay: true }, 4)).toBe(0);
  });
});

describe('streaks and stats', () => {
  const par = () => 3;
  it('counts consecutive daily wins ending today or yesterday', () => {
    const d: SaveData = emptySave();
    d.games = { 10: win(3), 11: win(4), 12: win(3) };
    expect(computeStats(d, 12, par).currentStreak).toBe(3);
    expect(computeStats(d, 13, par).currentStreak).toBe(3); // today not played yet
    expect(computeStats(d, 14, par).currentStreak).toBe(0); // missed a day
    expect(computeStats(d, 14, par).maxStreak).toBe(3);
  });

  it('archive plays and give-ups do not extend streaks', () => {
    const d: SaveData = emptySave();
    d.games = {
      1: win(3),
      2: win(3),
      3: { ...newRecord(), gaveUp: true, onDay: true },
      4: win(3),
      5: win(3, { onDay: false }),
    };
    const s = computeStats(d, 6, par);
    expect(s.currentStreak).toBe(0);
    expect(s.maxStreak).toBe(2);
    expect(s.played).toBe(4);
    expect(s.solved).toBe(3);
    expect(s.winRate).toBe(75);
    expect(s.distribution).toEqual([1, 0, 0, 3]);
  });

  it('ignores games in progress', () => {
    const d = emptySave();
    d.games = { 7: { ...newRecord(), moves: 'v1+', folds: 1 } };
    expect(computeStats(d, 7, par).played).toBe(0);
  });
});

describe('persistence', () => {
  it('round-trips and survives garbage', () => {
    const st = memoryStorage();
    const d = emptySave();
    d.games[3] = win(5);
    d.theme = 'dark';
    save(d, st);
    expect(load(st)).toEqual(d);
    st.setItem('pleat:v1', '{not json');
    expect(load(st)).toEqual(emptySave());
    expect(load(undefined)).toEqual(emptySave());
  });
});

describe('share text', () => {
  it('is spoiler-free and shows folds against par', () => {
    const t = shareText(42, 4, win(6, { hints: 1 }), { archive: false, streak: 5 });
    expect(t).toBe(
      'Pleat #42 ⭐☆☆\n🟩🟩🟩🟩🟨🟨💡\n6 folds · par 4\n🔥 5-day streak\nPlay today\'s puzzle: https://davidseeker507.github.io/pleat/?ref=share',
    );
    expect(t).not.toMatch(/[vh]\d[+-]/);
    // short enough for an X post (emoji count double there)
    expect([...t].length + (t.match(/\p{Extended_Pictographic}/gu)?.length ?? 0)).toBeLessThan(280);
  });

  it('marks archive games and give-ups', () => {
    expect(shareText(3, 3, win(3), { archive: true, streak: 9 })).toMatch(/^Pleat #3 \(archive\) ⭐⭐⭐\n🟩🟩🟩\n3 folds/);
    expect(shareText(3, 3, { ...newRecord(), gaveUp: true }, { archive: false, streak: 0 })).toMatch(/🏳️/);
  });
});
