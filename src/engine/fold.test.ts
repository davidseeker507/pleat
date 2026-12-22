import { describe, expect, it } from 'vitest';
import {
  applyFold,
  bottomColors,
  canFold,
  initialState,
  isSolved,
  legalMoves,
  moveFromSwipe,
  movesToString,
  parseMoves,
  replay,
  topColors,
  type Sheet,
} from './fold';

// 4×2 sheet; front = id % 4, back = 3 - (id % 4) so every square is two-sided.
const sheet42: Sheet = { w: 4, h: 2, front: [0, 1, 2, 3, 0, 1, 2, 3], back: [3, 2, 1, 0, 3, 2, 1, 0] };

describe('applyFold', () => {
  it('folds the left half over the right: mirrored, flipped, on top', () => {
    const s = applyFold(initialState(sheet42), { axis: 'v', k: 2, dir: 1 });
    expect(s.w).toBe(2);
    expect(s.h).toBe(2);
    // new col 0 = old col 2 with old col 1 on top (flipped); new col 1 = old col 3 with old col 0 on top
    expect(s.stacks[0]).toEqual([2 * 2, 1 * 2 + 1]);
    expect(s.stacks[1]).toEqual([3 * 2, 0 * 2 + 1]);
    expect(topColors(sheet42, s)).toEqual([2, 3, 2, 3]); // backs of 1 and 0
  });

  it('folds the right half over the left', () => {
    const s = applyFold(initialState(sheet42), { axis: 'v', k: 2, dir: -1 });
    expect(s.stacks[0]).toEqual([0, 3 * 2 + 1]);
    expect(s.stacks[1]).toEqual([2, 2 * 2 + 1]);
  });

  it('handles an uneven fold where the moving part overhangs', () => {
    // fold only column 3 leftwards: width becomes 3, nothing overhangs
    const a = applyFold(initialState(sheet42), { axis: 'v', k: 3, dir: -1 });
    expect(a.w).toBe(3);
    expect(a.stacks[2]).toEqual([4, 7]);
    // fold the right 3 columns over column 0: width 3, they overhang to the left
    const b = applyFold(initialState(sheet42), { axis: 'v', k: 1, dir: -1 });
    expect(b.w).toBe(3);
    // old col 1 lands on old col 0 (new col 2); old col 3 hangs out at new col 0
    expect(b.stacks[2]).toEqual([0, 3]);
    expect(b.stacks[0]).toEqual([7]);
    expect(b.stacks[1]).toEqual([5]);
  });

  it('keeps every layer exactly once', () => {
    let s = initialState(sheet42);
    s = applyFold(s, { axis: 'v', k: 1, dir: 1 });
    s = applyFold(s, { axis: 'h', k: 1, dir: -1 });
    s = applyFold(s, { axis: 'v', k: 1, dir: -1 });
    const ids = s.stacks.flat().map((l) => l >> 1).sort((a, b) => a - b);
    expect(ids).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });

  it('a layer folded twice is face-up again', () => {
    const sq: Sheet = { w: 2, h: 2, front: [0, 0, 0, 0], back: [1, 1, 1, 1] };
    let s = applyFold(initialState(sq), { axis: 'v', k: 1, dir: 1 });
    s = applyFold(s, { axis: 'h', k: 1, dir: 1 });
    // single stack of 4; square 0 was folded twice so it is face-up again
    expect(s.stacks[0]).toEqual([6, 5, 0, 3]);
  });

  it('fold order matters', () => {
    const sq: Sheet = { w: 2, h: 2, front: [0, 1, 2, 3], back: [3, 2, 1, 0] };
    const a = replay(sq, parseMoves('v1+h1+'));
    const b = replay(sq, parseMoves('h1+v1+'));
    expect(a.stacks[0]).not.toEqual(b.stacks[0]);
  });

  it('rejects illegal folds', () => {
    const s = initialState(sheet42);
    expect(canFold(s, { axis: 'v', k: 0, dir: 1 })).toBe(false);
    expect(canFold(s, { axis: 'v', k: 4, dir: 1 })).toBe(false);
    expect(canFold(s, { axis: 'h', k: 2, dir: 1 })).toBe(false);
    expect(() => applyFold(s, { axis: 'h', k: 2, dir: 1 })).toThrow();
    expect(legalMoves(s)).toHaveLength(3 * 2 + 1 * 2);
  });

  it('every fold shrinks the sheet', () => {
    const s = initialState({ w: 5, h: 5, front: Array(25).fill(0), back: Array(25).fill(1) });
    for (const m of legalMoves(s)) {
      const n = applyFold(s, m);
      expect(n.w * n.h).toBeLessThan(25);
    }
  });
});

describe('helpers', () => {
  it('round-trips move notation', () => {
    const str = 'v2+h1-v1-';
    expect(movesToString(parseMoves(str))).toBe(str);
  });

  it('maps swipes from a square to folds', () => {
    const s = initialState(sheet42);
    expect(moveFromSwipe(s, 1, 0, 30, 2)).toEqual({ axis: 'v', k: 2, dir: 1 });
    expect(moveFromSwipe(s, 1, 0, -30, 2)).toEqual({ axis: 'v', k: 1, dir: -1 });
    expect(moveFromSwipe(s, 3, 0, 30, 0)).toBeNull(); // nothing to the right of the last column
    expect(moveFromSwipe(s, 0, 0, 0, 40)).toEqual({ axis: 'h', k: 1, dir: 1 });
    expect(moveFromSwipe(s, 0, 1, 0, -40)).toEqual({ axis: 'h', k: 1, dir: -1 });
  });

  it('reports bottom faces and solved state', () => {
    const s = replay(sheet42, parseMoves('v2+'));
    expect(bottomColors(sheet42, s)).toEqual([1, 0, 1, 0]);
    expect(isSolved(sheet42, s, [2, 3, 2, 3])).toBe(true);
    expect(isSolved(sheet42, s, [2, 3, 2, 2])).toBe(false);
    expect(isSolved(sheet42, initialState(sheet42), [0, 0, 0, 0])).toBe(false);
  });
});
