/**
 * Pleat fold engine.
 *
 * A sheet is a w×h grid of squares. Square `id` has a front colour and a back
 * colour. While folding, every grid position holds a *stack* of layers
 * (bottom → top). A layer is encoded as `id * 2 + flipped`, where flipped = 1
 * means the square's back is facing up.
 *
 * A fold picks a crease (grid line `k` along an axis) and a direction, and
 * folds one side over the top of the other. The moved stacks are mirrored
 * across the crease, their layer order reversed and every layer flipped.
 */

export type Axis = 'v' | 'h';
export type Dir = 1 | -1;

/** v: vertical crease at x=k. dir 1 = left part folds over to the right, -1 = right part folds left.
 *  h: horizontal crease at y=k. dir 1 = top part folds down, -1 = bottom part folds up. */
export interface Move {
  axis: Axis;
  k: number;
  dir: Dir;
}

export interface Sheet {
  w: number;
  h: number;
  front: number[];
  back: number[];
}

export interface State {
  w: number;
  h: number;
  stacks: number[][];
}

export const TARGET_W = 2;
export const TARGET_H = 2;

export function initialState(sheet: Sheet): State {
  return {
    w: sheet.w,
    h: sheet.h,
    stacks: Array.from({ length: sheet.w * sheet.h }, (_, i) => [i * 2]),
  };
}

/** Colour of a layer's upward face. */
export function upColor(sheet: Sheet, layer: number): number {
  const id = layer >> 1;
  return layer & 1 ? sheet.back[id] : sheet.front[id];
}

/** Colour of a layer's downward face. */
export function downColor(sheet: Sheet, layer: number): number {
  const id = layer >> 1;
  return layer & 1 ? sheet.front[id] : sheet.back[id];
}

export function topColors(sheet: Sheet, s: State): number[] {
  return s.stacks.map((st) => upColor(sheet, st[st.length - 1]));
}

/** Colours of the bottom faces, in grid order (not mirrored). */
export function bottomColors(sheet: Sheet, s: State): number[] {
  return s.stacks.map((st) => downColor(sheet, st[0]));
}

export function canFold(s: State, m: Move): boolean {
  const dim = m.axis === 'v' ? s.w : s.h;
  return Number.isInteger(m.k) && m.k >= 1 && m.k <= dim - 1 && (m.dir === 1 || m.dir === -1);
}

/** Size along the fold axis after folding. */
export function foldedDim(dim: number, k: number): number {
  return Math.max(k, dim - k);
}

/** True when the coordinate `c` (along the fold axis) is on the moving side. */
export function isMovingCoord(m: Move, c: number): boolean {
  return m.dir === 1 ? c < m.k : c >= m.k;
}

/** Where an old coordinate along the fold axis lands after the fold. */
export function mapCoord(dim: number, m: Move, c: number): number {
  const { k, dir } = m;
  const moving = isMovingCoord(m, c);
  const offset = dir === 1 ? -k : Math.max(0, dim - 2 * k);
  return (moving ? 2 * k - 1 - c : c) + offset;
}

export function applyFold(s: State, m: Move): State {
  if (!canFold(s, m)) throw new Error(`illegal fold ${moveToString(m)} on ${s.w}x${s.h}`);
  const vertical = m.axis === 'v';
  const dim = vertical ? s.w : s.h;
  const nd = foldedDim(dim, m.k);
  const nw = vertical ? nd : s.w;
  const nh = vertical ? s.h : nd;
  const stacks: number[][] = Array.from({ length: nw * nh }, () => []);
  const moving: Array<[number, number[]]> = [];
  for (let y = 0; y < s.h; y++) {
    for (let x = 0; x < s.w; x++) {
      const c = vertical ? x : y;
      const nc = mapCoord(dim, m, c);
      const nx = vertical ? nc : x;
      const ny = vertical ? y : nc;
      const idx = ny * nw + nx;
      const st = s.stacks[y * s.w + x];
      if (isMovingCoord(m, c)) moving.push([idx, st]);
      else stacks[idx] = st.slice();
    }
  }
  for (const [idx, st] of moving) {
    for (let i = st.length - 1; i >= 0; i--) stacks[idx].push(st[i] ^ 1);
  }
  return { w: nw, h: nh, stacks };
}

export function legalMoves(s: State): Move[] {
  const out: Move[] = [];
  for (let k = 1; k < s.w; k++) out.push({ axis: 'v', k, dir: 1 }, { axis: 'v', k, dir: -1 });
  for (let k = 1; k < s.h; k++) out.push({ axis: 'h', k, dir: 1 }, { axis: 'h', k, dir: -1 });
  return out;
}

export function isSolved(sheet: Sheet, s: State, target: number[]): boolean {
  if (s.w !== TARGET_W || s.h !== TARGET_H) return false;
  const tops = topColors(sheet, s);
  return tops.every((c, i) => c === target[i]);
}

export function stateKey(s: State): string {
  return `${s.w}x${s.h}:${s.stacks.map((st) => st.join(',')).join('|')}`;
}

/** Compact move notation, e.g. "v2+" or "h1-". */
export function moveToString(m: Move): string {
  return `${m.axis}${m.k}${m.dir === 1 ? '+' : '-'}`;
}

export function parseMoves(str: string): Move[] {
  const out: Move[] = [];
  const re = /([vh])(\d)([+-])/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(str))) {
    out.push({ axis: match[1] as Axis, k: Number(match[2]), dir: match[3] === '+' ? 1 : -1 });
  }
  return out;
}

export function movesToString(moves: Move[]): string {
  return moves.map(moveToString).join('');
}

/** Move for a swipe starting on grid cell (x, y) in a screen direction. */
export function moveFromSwipe(s: State, x: number, y: number, dx: number, dy: number): Move | null {
  let m: Move;
  if (Math.abs(dx) >= Math.abs(dy)) {
    m = dx > 0 ? { axis: 'v', k: x + 1, dir: 1 } : { axis: 'v', k: x, dir: -1 };
  } else {
    m = dy > 0 ? { axis: 'h', k: y + 1, dir: 1 } : { axis: 'h', k: y, dir: -1 };
  }
  return canFold(s, m) ? m : null;
}

export function replay(sheet: Sheet, moves: Move[]): State {
  return moves.reduce(applyFold, initialState(sheet));
}
