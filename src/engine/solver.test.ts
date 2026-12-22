import { describe, expect, it } from 'vitest';
import { isSolved, replay, type Sheet } from './fold';
import { reachableTargets, solve } from './solver';

const sheet: Sheet = {
  w: 4,
  h: 4,
  front: [0, 1, 2, 3, 1, 2, 3, 0, 2, 3, 0, 1, 3, 0, 1, 2],
  back: [3, 3, 0, 0, 1, 1, 2, 2, 0, 1, 2, 3, 2, 2, 1, 0],
};

describe('solver', () => {
  it('finds every reachable 2×2 pattern with its fewest folds', () => {
    const targets = reachableTargets(sheet);
    expect(targets.size).toBeGreaterThan(5);
    for (const info of targets.values()) {
      expect(info.depth).toBeGreaterThanOrEqual(2);
      expect(info.depth).toBeLessThanOrEqual(4);
      const moves = solve(sheet, info.target)!;
      expect(moves).toHaveLength(info.depth);
      expect(isSolved(sheet, replay(sheet, moves), info.target)).toBe(true);
    }
  });

  it('returns null for an impossible target', () => {
    const mono: Sheet = { w: 2, h: 2, front: [0, 0, 0, 0], back: [1, 1, 1, 1] };
    expect(solve(mono, [3, 3, 3, 3])).toBeNull();
  });
});
