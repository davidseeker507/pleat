import {
  applyFold,
  initialState,
  isSolved,
  legalMoves,
  stateKey,
  topColors,
  TARGET_H,
  TARGET_W,
  type Move,
  type Sheet,
  type State,
} from './fold';

interface Node {
  state: State;
  depth: number;
  count: number; // number of distinct shortest move sequences reaching this state
  parent: string | null;
  move: Move | null;
}

/** A state can still reach the 2×2 target only if both sides are ≥ 2. */
function alive(s: State): boolean {
  return s.w >= TARGET_W && s.h >= TARGET_H;
}

/** Breadth-first search over every reachable state (the graph is a DAG: each fold shrinks the sheet). */
export function explore(sheet: Sheet, start: State = initialState(sheet)): Map<string, Node> {
  const nodes = new Map<string, Node>();
  const startKey = stateKey(start);
  nodes.set(startKey, { state: start, depth: 0, count: 1, parent: null, move: null });
  let frontier = [startKey];
  while (frontier.length) {
    const next: string[] = [];
    for (const key of frontier) {
      const node = nodes.get(key)!;
      if (node.state.w === TARGET_W && node.state.h === TARGET_H) continue;
      for (const m of legalMoves(node.state)) {
        const child = applyFold(node.state, m);
        if (!alive(child)) continue;
        const ck = stateKey(child);
        const existing = nodes.get(ck);
        if (!existing) {
          nodes.set(ck, { state: child, depth: node.depth + 1, count: node.count, parent: key, move: m });
          next.push(ck);
        } else if (existing.depth === node.depth + 1) {
          existing.count += node.count;
        }
      }
    }
    frontier = next;
  }
  return nodes;
}

export interface TargetInfo {
  target: number[];
  depth: number; // fewest folds needed
  count: number; // number of shortest fold sequences
  stateKey: string;
}

/** Every distinct 2×2 top pattern reachable, with its minimum fold count. */
export function reachableTargets(sheet: Sheet): Map<string, TargetInfo> {
  const nodes = explore(sheet);
  const out = new Map<string, TargetInfo>();
  for (const [key, n] of nodes) {
    if (n.state.w !== TARGET_W || n.state.h !== TARGET_H) continue;
    const target = topColors(sheet, n.state);
    const tk = target.join('');
    const prev = out.get(tk);
    if (!prev || n.depth < prev.depth) out.set(tk, { target, depth: n.depth, count: n.count, stateKey: key });
    else if (n.depth === prev.depth) prev.count += n.count;
  }
  return out;
}

/** Shortest fold sequence from `start` that matches the target, or null if impossible. */
export function solve(sheet: Sheet, target: number[], start: State = initialState(sheet)): Move[] | null {
  const nodes = explore(sheet, start);
  let best: { key: string; depth: number } | null = null;
  for (const [key, n] of nodes) {
    if (isSolved(sheet, n.state, target) && (!best || n.depth < best.depth)) best = { key, depth: n.depth };
  }
  if (!best) return null;
  const moves: Move[] = [];
  let cur: string | null = best.key;
  while (cur) {
    const n: Node = nodes.get(cur)!;
    if (n.move) moves.unshift(n.move);
    cur = n.parent;
  }
  return moves;
}
