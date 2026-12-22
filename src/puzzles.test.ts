import { describe, expect, it } from 'vitest';
import data from './data/puzzles.json';
import { puzzleNumberFor, weekdayOfPuzzle } from './daily';
import { isSolved, parseMoves, replay, canFold, applyFold, initialState } from './engine/fold';
import { decodePuzzle, encodePuzzle, generatePuzzle, SCHEDULE } from './engine/generate';
import { solve } from './engine/solver';
import { getPuzzle, PREMADE_COUNT } from './puzzles';

const lines = data as string[];

describe('pre-made puzzle list', () => {
  it('covers at least a year from launch', () => {
    expect(lines.length).toBeGreaterThanOrEqual(365);
    const launch = puzzleNumberFor(new Date(2026, 11, 22));
    expect(lines.length - launch).toBeGreaterThanOrEqual(365);
  });

  it('every puzzle is well formed and matches its weekday difficulty', () => {
    lines.forEach((line, i) => {
      const p = decodePuzzle(i + 1, line);
      const sched = SCHEDULE[weekdayOfPuzzle(p.id)];
      expect(p.w).toBe(sched.w);
      expect(p.h).toBe(sched.h);
      expect(p.par).toBe(sched.par);
      expect(p.front).toHaveLength(p.w * p.h);
      expect(p.back).toHaveLength(p.w * p.h);
      expect(p.target).toHaveLength(4);
      p.front.forEach((f, j) => expect(p.back[j]).not.toBe(f));
      expect(encodePuzzle(p)).toBe(line);
    });
  });

  it('every stored solution is legal, reaches the target, and uses exactly par folds', () => {
    lines.forEach((line, i) => {
      const p = decodePuzzle(i + 1, line);
      const moves = parseMoves(p.solution);
      expect(moves).toHaveLength(p.par);
      let s = initialState(p);
      for (const m of moves) {
        expect(canFold(s, m)).toBe(true);
        s = applyFold(s, m);
      }
      expect(isSolved(p, s, p.target), `puzzle ${p.id}`).toBe(true);
    });
  });

  it('the solver independently proves par is the fewest folds for every puzzle', () => {
    lines.forEach((line, i) => {
      const p = decodePuzzle(i + 1, line);
      const best = solve(p, p.target);
      expect(best, `puzzle ${p.id} unsolvable`).not.toBeNull();
      expect(best!.length, `puzzle ${p.id}`).toBe(p.par);
    });
  });

  it('no two puzzles are identical', () => {
    expect(new Set(lines).size).toBe(lines.length);
  });
});

describe('after the list runs out', () => {
  it('generates solvable puzzles deterministically', () => {
    for (let id = PREMADE_COUNT + 1; id <= PREMADE_COUNT + 7; id++) {
      const a = getPuzzle(id);
      const b = generatePuzzle(id, weekdayOfPuzzle(id));
      expect(a).toEqual(b);
      expect(isSolved(a, replay(a, parseMoves(a.solution)), a.target)).toBe(true);
      expect(solve(a, a.target)!.length).toBe(a.par);
    }
  });

  it('the generator reproduces the stored list (same code, same puzzles)', () => {
    for (const id of [1, 2, 50, 365, PREMADE_COUNT]) {
      expect(encodePuzzle(generatePuzzle(id, weekdayOfPuzzle(id)))).toBe(lines[id - 1]);
    }
  });
});
