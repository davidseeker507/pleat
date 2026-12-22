import { describe, expect, it } from 'vitest';
import { solve } from './engine/solver';
import { TUTORIAL } from './tutorial';

describe('tutorial lessons', () => {
  it.each(TUTORIAL.map((s, i) => [i + 1, s] as const))('lesson %i is solvable in exactly par folds', (_, step) => {
    const { sheet, target, par } = step;
    expect(sheet.front).toHaveLength(sheet.w * sheet.h);
    expect(sheet.back).toHaveLength(sheet.w * sheet.h);
    const sol = solve(sheet, target);
    expect(sol).not.toBeNull();
    expect(sol!.length).toBe(par);
  });
});
