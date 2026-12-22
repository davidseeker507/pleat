import data from './data/puzzles.json';
import { weekdayOfPuzzle } from './daily';
import { decodePuzzle, generatePuzzle, type Puzzle } from './engine/generate';

const lines = data as string[];
export const PREMADE_COUNT = lines.length;

const cache = new Map<number, Puzzle>();

/**
 * Puzzle #id. Days 1…PREMADE_COUNT come from the pre-made, pre-verified list.
 * After that, the same deterministic generator runs in the browser, so the
 * game never runs out (every player still gets the same puzzle for a date).
 */
export function getPuzzle(id: number): Puzzle {
  let p = cache.get(id);
  if (!p) {
    p = id >= 1 && id <= PREMADE_COUNT ? decodePuzzle(id, lines[id - 1]) : generatePuzzle(id, weekdayOfPuzzle(id));
    cache.set(id, p);
  }
  return p;
}
