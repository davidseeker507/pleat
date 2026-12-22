import { movesToString, type Sheet } from './fold';
import { reachableTargets, solve } from './solver';

export const COLORS = 4;

export interface Puzzle extends Sheet {
  id: number;
  target: number[];
  par: number;
  solution: string;
}

/** Difficulty by weekday (0 = Sunday). Monday is gentle, the weekend is the big one. */
export const SCHEDULE: Record<number, { w: number; h: number; par: number }> = {
  1: { w: 4, h: 3, par: 2 },
  2: { w: 4, h: 3, par: 3 },
  3: { w: 4, h: 4, par: 3 },
  4: { w: 4, h: 4, par: 4 },
  5: { w: 5, h: 4, par: 4 },
  6: { w: 5, h: 4, par: 5 },
  0: { w: 5, h: 5, par: 5 },
};

/** mulberry32: tiny, fast, deterministic. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomSheet(rand: () => number, w: number, h: number): Sheet {
  const n = w * h;
  const front: number[] = [];
  const back: number[] = [];
  for (let i = 0; i < n; i++) {
    const f = Math.floor(rand() * COLORS);
    // the back is always a different colour from the front, so flipping matters
    const b = (f + 1 + Math.floor(rand() * (COLORS - 1))) % COLORS;
    front.push(f);
    back.push(b);
  }
  return { w, h, front, back };
}

/**
 * Build the puzzle for one day. Deterministic for a given (id, weekday):
 * the same code always produces the same puzzle.
 *
 * A target is accepted only if the solver proves its fewest-fold solution is
 * exactly `par`, it uses at least 3 colours, and very few fold sequences reach it.
 */
export function generatePuzzle(id: number, weekday: number): Puzzle {
  const { w, h, par } = SCHEDULE[weekday];
  const rand = rng(0x9e3779b1 ^ Math.imul(id, 2654435761));
  let best: { sheet: Sheet; target: number[]; count: number } | null = null;
  for (let attempt = 0; attempt < 60; attempt++) {
    const sheet = randomSheet(rand, w, h);
    const targets = reachableTargets(sheet);
    const candidates = [...targets.values()].filter(
      (t) => t.depth === par && new Set(t.target).size >= 3,
    );
    if (!candidates.length) continue;
    candidates.sort((a, b) => a.count - b.count);
    const pick = candidates[0];
    if (!best || pick.count < best.count) best = { sheet, target: pick.target, count: pick.count };
    if (best.count <= 2) break;
  }
  if (!best) throw new Error(`could not generate puzzle ${id}`);
  const solution = solve(best.sheet, best.target)!;
  return { id, ...best.sheet, target: best.target, par, solution: movesToString(solution) };
}

/** Compact one-line form used in puzzles.json: "WH|front|back|target|par|solution". */
export function encodePuzzle(p: Puzzle): string {
  return `${p.w}${p.h}|${p.front.join('')}|${p.back.join('')}|${p.target.join('')}|${p.par}|${p.solution}`;
}

export function decodePuzzle(id: number, line: string): Puzzle {
  const [dims, f, b, t, par, solution] = line.split('|');
  const digits = (s: string) => [...s].map(Number);
  return {
    id,
    w: Number(dims[0]),
    h: Number(dims[1]),
    front: digits(f),
    back: digits(b),
    target: digits(t),
    par: Number(par),
    solution,
  };
}
