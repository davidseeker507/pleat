import {
  downColor,
  isMovingCoord,
  mapCoord,
  moveFromSwipe,
  upColor,
  type Move,
  type Sheet,
  type State,
} from '../engine/fold';

export const COLOR_NAMES = ['coral circle', 'teal triangle', 'gold diamond', 'indigo cross'];

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface BoardOptions {
  label: string;
  /** Called once a fold has finished animating. The owner applies it and calls board.show(). */
  onFold: (m: Move) => void;
  onInvalid?: (reason: string) => void;
  canFold: () => boolean;
  /** Extra keyboard shortcuts while a square has focus (undo, peek, hint…). Return true if handled. */
  onKey?: (e: KeyboardEvent) => boolean;
}

interface Flap {
  el: HTMLElement;
  move: Move;
  extent: number;
  set(angle: number, ms?: number): Promise<void>;
  remove(): void;
}

export function glyph(color: number): string {
  return `<svg class="glyph" aria-hidden="true" viewBox="0 0 24 24"><use href="#g${color}"/></svg>`;
}

export function miniGrid(colors: number[], w: number, cls = 'mini'): HTMLElement {
  const el = document.createElement('div');
  el.className = cls;
  el.style.setProperty('--cols', String(w));
  el.setAttribute('role', 'img');
  el.setAttribute(
    'aria-label',
    `Target: top left ${COLOR_NAMES[colors[0]]}, top right ${COLOR_NAMES[colors[1]]}, bottom left ${COLOR_NAMES[colors[2]]}, bottom right ${COLOR_NAMES[colors[3]]}`,
  );
  el.innerHTML = colors.map((c) => `<span class="cell c${c}">${glyph(c)}</span>`).join('');
  return el;
}

export class Board {
  readonly el: HTMLElement;
  private sheetEl: HTMLElement;
  private innerEl: HTMLElement;
  private frontEl: HTMLElement;
  private backEl: HTMLElement;
  private overlayEl: HTMLElement;
  private sheet!: Sheet;
  private state!: State;
  private cs = 60;
  private maxW = 4;
  private maxH = 4;
  private busy = false;
  private peeking = false;
  private focus = { x: 0, y: 0 };
  private marks: boolean[] | null = null;
  private drag: {
    id: number;
    x: number;
    y: number;
    sx: number;
    sy: number;
    t: number;
    flap: Flap | null;
    invalid: boolean;
    angle: number;
  } | null = null;

  constructor(
    root: HTMLElement,
    private opts: BoardOptions,
  ) {
    this.el = document.createElement('div');
    this.el.className = 'board';
    this.sheetEl = document.createElement('div');
    this.sheetEl.className = 'sheet';
    this.innerEl = document.createElement('div');
    this.innerEl.className = 'sheet-inner';
    this.frontEl = document.createElement('div');
    this.frontEl.className = 'face-grid front';
    this.frontEl.setAttribute('role', 'grid');
    this.frontEl.setAttribute('aria-roledescription', 'paper');
    this.backEl = document.createElement('div');
    this.backEl.className = 'face-grid back';
    this.backEl.setAttribute('aria-hidden', 'true');
    this.overlayEl = document.createElement('div');
    this.overlayEl.className = 'overlay';
    this.overlayEl.setAttribute('aria-hidden', 'true');
    this.innerEl.append(this.frontEl, this.backEl);
    this.sheetEl.append(this.innerEl, this.overlayEl);
    this.el.append(this.sheetEl);
    root.append(this.el);

    this.frontEl.addEventListener('pointerdown', (e) => this.onDown(e));
    this.frontEl.addEventListener('pointermove', (e) => this.onMove(e));
    this.frontEl.addEventListener('pointerup', (e) => this.onUp(e));
    this.frontEl.addEventListener('pointercancel', (e) => this.onUp(e, true));
    this.frontEl.addEventListener('keydown', (e) => this.onKey(e));
    this.frontEl.addEventListener('focusin', (e) => {
      const t = (e.target as HTMLElement).closest<HTMLElement>('.cell');
      if (t) this.focus = { x: Number(t.dataset.x), y: Number(t.dataset.y) };
    });
  }

  /** Load a new sheet. Cell size is fixed for the whole puzzle, so the paper visibly shrinks as it folds. */
  setSheet(sheet: Sheet, state: State, avail: { w: number; h: number }) {
    this.sheet = sheet;
    this.maxW = sheet.w;
    this.maxH = sheet.h;
    this.focus = { x: 0, y: 0 };
    this.peeking = false;
    this.innerEl.classList.remove('peek');
    this.resize(avail);
    this.show(state);
  }

  resize(avail: { w: number; h: number }) {
    this.cs = Math.max(34, Math.min(76, Math.floor(avail.w / this.maxW), Math.floor(avail.h / this.maxH)));
    this.el.style.setProperty('--cs', `${this.cs}px`);
    this.el.style.width = `${this.maxW * this.cs}px`;
    this.el.style.height = `${this.maxH * this.cs}px`;
    if (this.state) this.layout();
  }

  get isBusy() {
    return this.busy;
  }

  /** Mark cells as matching / not matching the target (null clears). */
  setMarks(marks: boolean[] | null) {
    this.marks = marks;
    this.renderCells();
  }

  show(state: State, fromMove?: Move, prev?: State) {
    this.state = state;
    this.focus.x = Math.min(this.focus.x, state.w - 1);
    this.focus.y = Math.min(this.focus.y, state.h - 1);
    this.clearHint();
    this.layout();
    this.renderCells();
    if (fromMove && prev) this.flipIn(fromMove, prev);
  }

  private left(w: number) {
    return ((this.maxW - w) * this.cs) / 2;
  }
  private top(h: number) {
    return ((this.maxH - h) * this.cs) / 2;
  }

  private layout() {
    const { w, h } = this.state;
    Object.assign(this.sheetEl.style, {
      left: `${this.left(w)}px`,
      top: `${this.top(h)}px`,
      width: `${w * this.cs}px`,
      height: `${h * this.cs}px`,
    });
    this.sheetEl.style.setProperty('--cols', String(w));
  }

  private renderCells() {
    const { w, h, stacks } = this.state;
    const hadFocus = this.frontEl.contains(document.activeElement);
    const maxLayers = Math.max(...stacks.map((s) => s.length));
    this.sheetEl.style.setProperty('--thick', String(Math.min(maxLayers, 8)));
    this.frontEl.setAttribute('aria-label', `${this.opts.label}: ${w} columns by ${h} rows`);
    let html = '';
    for (let y = 0; y < h; y++) {
      html += '<div role="row" class="row">';
      for (let x = 0; x < w; x++) {
        const st = stacks[y * w + x];
        const c = upColor(this.sheet, st[st.length - 1]);
        const mark = this.marks ? (this.marks[y * w + x] ? ' hit' : ' miss') : '';
        const focus = x === this.focus.x && y === this.focus.y;
        const layers = st.length;
        const label = `${COLOR_NAMES[c]}, ${layers} layer${layers > 1 ? 's' : ''}${mark === ' miss' ? ', does not match target' : mark === ' hit' ? ', matches target' : ''}`;
        html += `<div role="gridcell" class="cell c${c}${mark}" data-x="${x}" data-y="${y}" data-layers="${Math.min(layers, 4)}" tabindex="${focus ? 0 : -1}" aria-label="${label}" aria-rowindex="${y + 1}" aria-colindex="${x + 1}">${glyph(c)}${mark === ' miss' ? '<span class="x" aria-hidden="true">✕</span>' : ''}</div>`;
      }
      html += '</div>';
    }
    this.frontEl.innerHTML = html;
    // underside, mirrored left↔right as if you turned the paper over
    let back = '';
    for (let y = 0; y < h; y++) {
      for (let x = w - 1; x >= 0; x--) {
        const c = downColor(this.sheet, stacks[y * w + x][0]);
        back += `<div class="cell c${c}">${glyph(c)}</div>`;
      }
    }
    this.backEl.innerHTML = back;
    if (hadFocus) this.focusCell();
  }

  focusCell() {
    this.frontEl.querySelector<HTMLElement>(`[data-x="${this.focus.x}"][data-y="${this.focus.y}"]`)?.focus();
  }

  /** After a fold, slide the sheet from where the unmoved half was to its new centred spot. */
  private flipIn(m: Move, prev: State) {
    const v = m.axis === 'v';
    const oldDim = v ? prev.w : prev.h;
    const oldOrigin = m.dir === 1 ? m.k : 0;
    const newOrigin = m.dir === 1 ? 0 : Math.max(0, oldDim - 2 * m.k);
    const oldPos = (v ? this.left(prev.w) : this.top(prev.h)) + oldOrigin * this.cs;
    const newPos = (v ? this.left(this.state.w) : this.top(this.state.h)) + newOrigin * this.cs;
    const d = oldPos - newPos;
    // cells that received folded layers get a little "press"
    for (let y = 0; y < prev.h; y++) {
      for (let x = 0; x < prev.w; x++) {
        const c = v ? x : y;
        if (!isMovingCoord(m, c)) continue;
        const nc = mapCoord(oldDim, m, c);
        const nx = v ? nc : x;
        const ny = v ? y : nc;
        this.frontEl.querySelector(`[data-x="${nx}"][data-y="${ny}"]`)?.classList.add('landed');
      }
    }
    if (reducedMotion() || d === 0) return;
    const s = this.sheetEl.style;
    s.transition = 'none';
    s.transform = v ? `translateX(${d}px)` : `translateY(${d}px)`;
    void this.sheetEl.offsetWidth;
    s.transition = '';
    s.transform = '';
  }

  // ---------- folding ----------

  private makeFlap(m: Move): Flap {
    const { w, h, stacks } = this.state;
    const v = m.axis === 'v';
    const [x0, x1] = v ? (m.dir === 1 ? [0, m.k] : [m.k, w]) : [0, w];
    const [y0, y1] = v ? [0, h] : m.dir === 1 ? [0, m.k] : [m.k, h];
    const rw = x1 - x0;
    const rh = y1 - y0;
    const cs = this.cs;
    const el = document.createElement('div');
    el.className = 'flap';
    Object.assign(el.style, {
      left: `${x0 * cs}px`,
      top: `${y0 * cs}px`,
      width: `${rw * cs}px`,
      height: `${rh * cs}px`,
      transformOrigin: v ? (m.dir === 1 ? '100% 50%' : '0% 50%') : m.dir === 1 ? '50% 100%' : '50% 0%',
    });
    el.style.setProperty('--cols', String(rw));
    const front = document.createElement('div');
    front.className = 'flap-face';
    const back = document.createElement('div');
    back.className = `flap-face flap-back ${v ? 'by' : 'bx'}`;
    let fh = '';
    let bh = '';
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const st = stacks[y * w + x];
        const c = upColor(this.sheet, st[st.length - 1]);
        fh += `<div class="cell c${c}">${glyph(c)}</div>`;
        // the back face is itself rotated 180°, so list it mirrored along the fold axis
        const bx = v ? x1 - 1 - (x - x0) : x;
        const by = v ? y : y1 - 1 - (y - y0);
        const bc = downColor(this.sheet, stacks[by * w + bx][0]);
        bh += `<div class="cell c${bc}">${glyph(bc)}</div>`;
      }
    }
    front.innerHTML = fh;
    back.innerHTML = bh;
    el.append(front, back);
    this.innerEl.append(el);
    for (const cell of this.frontEl.querySelectorAll<HTMLElement>('.cell')) {
      const x = Number(cell.dataset.x);
      const y = Number(cell.dataset.y);
      if (x >= x0 && x < x1 && y >= y0 && y < y1) cell.classList.add('lifted');
    }
    const sign = v ? m.dir : -m.dir;
    const rot = v ? 'rotateY' : 'rotateX';
    const set = (angle: number, ms = 0) =>
      new Promise<void>((resolve) => {
        const dur = reducedMotion() ? 0 : ms;
        el.style.transition = dur ? `transform ${dur}ms cubic-bezier(.25,.8,.3,1)` : 'none';
        front.style.transition = back.style.transition = dur ? `filter ${dur}ms` : 'none';
        el.style.transform = `translateZ(2px) ${rot}(${sign * angle}deg)`;
        const shade = Math.sin((angle * Math.PI) / 180);
        front.style.filter = `brightness(${1 - 0.22 * shade})`;
        back.style.filter = `brightness(${1 - 0.22 * shade})`;
        if (!dur) return resolve();
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          resolve();
        };
        el.addEventListener('transitionend', finish, { once: true });
        setTimeout(finish, dur + 80);
      });
    return {
      el,
      move: m,
      extent: (v ? rw : rh) * cs,
      set,
      remove: () => {
        el.remove();
        this.frontEl.querySelectorAll('.lifted').forEach((c) => c.classList.remove('lifted'));
      },
    };
  }

  /** Animate a fold programmatically (keyboard, hints, replays). Resolves after onFold ran. */
  async fold(m: Move, ms = 420): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.setPeek(false);
    const flap = this.makeFlap(m);
    void flap.el.offsetWidth;
    await flap.set(180, ms);
    this.finishFold(flap);
  }

  /** Undo animation: show the unfolded state with the flap still folded over, then open it. */
  async unfold(m: Move, folded: State, unfolded: State, ms = 300): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    const v = m.axis === 'v';
    const oldDim = v ? unfolded.w : unfolded.h;
    const unfoldedOrigin = m.dir === 1 ? m.k : 0;
    const foldedOrigin = m.dir === 1 ? 0 : Math.max(0, oldDim - 2 * m.k);
    const d =
      (v ? this.left(folded.w) : this.top(folded.h)) +
      foldedOrigin * this.cs -
      ((v ? this.left(unfolded.w) : this.top(unfolded.h)) + unfoldedOrigin * this.cs);
    this.show(unfolded);
    const flap = this.makeFlap(m);
    await flap.set(180);
    if (!reducedMotion() && d) {
      const s = this.sheetEl.style;
      s.transition = 'none';
      s.transform = v ? `translateX(${d}px)` : `translateY(${d}px)`;
      void this.sheetEl.offsetWidth;
      s.transition = '';
      s.transform = '';
    }
    void flap.el.offsetWidth;
    await flap.set(0, ms);
    flap.remove();
    this.busy = false;
  }

  private finishFold(flap: Flap) {
    flap.remove();
    this.busy = false;
    navigator.vibrate?.(8);
    this.opts.onFold(flap.move);
  }

  // ---------- pointer input ----------

  private onDown(e: PointerEvent) {
    if (this.busy || this.drag || !this.opts.canFold() || this.peeking) return;
    const cell = (e.target as HTMLElement).closest<HTMLElement>('.cell');
    if (!cell) return;
    e.preventDefault();
    this.frontEl.setPointerCapture(e.pointerId);
    this.drag = {
      id: e.pointerId,
      x: Number(cell.dataset.x),
      y: Number(cell.dataset.y),
      sx: e.clientX,
      sy: e.clientY,
      t: performance.now(),
      flap: null,
      invalid: false,
      angle: 0,
    };
  }

  private onMove(e: PointerEvent) {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    if (!d.flap && !d.invalid) {
      if (Math.hypot(dx, dy) < 10) return;
      const m = moveFromSwipe(this.state, d.x, d.y, dx, dy);
      if (!m) {
        d.invalid = true;
        return;
      }
      d.flap = this.makeFlap(m);
      this.clearHint();
    }
    if (d.flap) {
      const m = d.flap.move;
      const along = m.axis === 'v' ? dx * m.dir : dy * m.dir;
      // the free edge travels extent·(1 − cos θ): solve for θ so it tracks the finger
      const r = Math.min(2, Math.max(0, along / d.flap.extent));
      d.angle = (Math.acos(1 - r) * 180) / Math.PI;
      d.flap.set(d.angle);
    }
  }

  private async onUp(e: PointerEvent, cancelled = false) {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    this.drag = null;
    if (d.invalid) {
      this.shake();
      this.opts.onInvalid?.('Nothing to fold that way from there. Grab the part you want to move and drag it across.');
      return;
    }
    if (!d.flap) return;
    const fast = performance.now() - d.t < 260 && d.angle > 25;
    if (!cancelled && (d.angle > 70 || fast)) {
      this.busy = true;
      await d.flap.set(180, 240 * (1 - d.angle / 180) + 90);
      this.finishFold(d.flap);
    } else {
      this.busy = true;
      await d.flap.set(0, 200);
      d.flap.remove();
      this.busy = false;
    }
  }

  // ---------- keyboard ----------

  private onKey(e: KeyboardEvent) {
    const dirs: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    };
    const dir = dirs[e.key];
    if (dir && e.shiftKey) {
      e.preventDefault();
      if (this.busy || !this.opts.canFold() || this.peeking) return;
      const m = moveFromSwipe(this.state, this.focus.x, this.focus.y, dir[0], dir[1]);
      if (!m) {
        this.shake();
        this.opts.onInvalid?.('Nothing to fold that way from this square.');
        return;
      }
      // keep focus on the square we folded from, wherever it lands
      const v = m.axis === 'v';
      const dim = v ? this.state.w : this.state.h;
      const nc = mapCoord(dim, m, v ? this.focus.x : this.focus.y);
      this.fold(m).then(() => {
        if (v) this.focus.x = nc;
        else this.focus.y = nc;
        this.focusCell();
      });
      return;
    }
    if (dir) {
      e.preventDefault();
      this.focus.x = Math.max(0, Math.min(this.state.w - 1, this.focus.x + dir[0]));
      this.focus.y = Math.max(0, Math.min(this.state.h - 1, this.focus.y + dir[1]));
      this.frontEl.querySelectorAll('[tabindex="0"]').forEach((c) => c.setAttribute('tabindex', '-1'));
      const cell = this.frontEl.querySelector<HTMLElement>(`[data-x="${this.focus.x}"][data-y="${this.focus.y}"]`);
      cell?.setAttribute('tabindex', '0');
      cell?.focus();
      return;
    }
    if (this.opts.onKey?.(e)) e.preventDefault();
  }

  // ---------- extras ----------

  setPeek(on: boolean) {
    this.peeking = on;
    this.innerEl.classList.toggle('peek', on);
    this.el.classList.toggle('peeking', on);
  }

  get isPeeking() {
    return this.peeking;
  }

  shake() {
    this.el.classList.remove('shake');
    void this.el.offsetWidth;
    this.el.classList.add('shake');
  }

  celebrate() {
    this.sheetEl.classList.remove('win');
    void this.sheetEl.offsetWidth;
    this.sheetEl.classList.add('win');
  }

  clearHint() {
    this.overlayEl.innerHTML = '';
  }

  /** Show where to grab and which way to drag for a move. */
  showHint(m: Move) {
    const { w, h } = this.state;
    const v = m.axis === 'v';
    const cs = this.cs;
    const gx = v ? (m.dir === 1 ? m.k - 1 : m.k) : Math.floor((w - 1) / 2);
    const gy = v ? Math.floor((h - 1) / 2) : m.dir === 1 ? m.k - 1 : m.k;
    const arrow = v ? (m.dir === 1 ? 'right' : 'left') : m.dir === 1 ? 'down' : 'up';
    const crease = v
      ? `left:${m.k * cs - 1}px;top:-6px;width:2px;height:${h * cs + 12}px`
      : `top:${m.k * cs - 1}px;left:-6px;height:2px;width:${w * cs + 12}px`;
    this.overlayEl.innerHTML = `<div class="crease" style="${crease}"></div><div class="hand ${arrow}" style="left:${gx * cs}px;top:${gy * cs}px"><span></span></div>`;
  }
}
