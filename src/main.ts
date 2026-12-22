import { formatCountdown, formatPuzzleDate, msUntilNextPuzzle, puzzleNumberFor } from './daily';
import {
  applyFold,
  bottomColors,
  initialState,
  isSolved,
  movesToString,
  parseMoves,
  replay,
  topColors,
  TARGET_H,
  TARGET_W,
  type Move,
  type Sheet,
  type State,
} from './engine/fold';
import type { Puzzle } from './engine/generate';
import { solve } from './engine/solver';
import { getPuzzle } from './puzzles';
import { shareText } from './share';
import { computeStats, load, newRecord, save, starsFor, type GameRecord, type Theme } from './store';
import { TUTORIAL } from './tutorial';
import { Board, COLOR_NAMES, glyph, miniGrid, reducedMotion } from './ui/board';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const data = load();
let today = puzzleNumberFor();

interface Game {
  id: number;
  puzzle: Puzzle;
  rec: GameRecord;
  moves: Move[];
  state: State;
  archive: boolean;
}
let game!: Game;
let replaying = false;
let hintShownAt = -1;

const finished = () => game.rec.solved || game.rec.gaveUp;

// ---------- small helpers ----------

/** Count an anonymous event in GoatCounter (no cookies, no personal data). No-op if the script is blocked. */
function track(event: string) {
  try {
    (window as unknown as { goatcounter?: { count?: (o: object) => void } }).goatcounter?.count?.({
      path: event,
      title: event,
      event: true,
    });
  } catch {
    /* stats are optional */
  }
}

function say(msg: string, good = false, srOnly = '') {
  const el = $('status');
  el.textContent = msg;
  if (srOnly) {
    const span = document.createElement('span');
    span.className = 'sr-only';
    span.textContent = ` ${srOnly}`;
    el.append(span);
  }
  el.classList.toggle('good', good);
}

let toastTimer = 0;
function toast(msg: string, action?: { label: string; run: () => void }) {
  const el = $('toast');
  el.innerHTML = '';
  el.append(msg);
  if (action) {
    const b = document.createElement('button');
    b.className = 'link';
    b.textContent = action.label;
    b.onclick = () => {
      clearTimeout(toastTimer);
      el.hidden = true;
      action.run();
    };
    el.append(b);
  }
  // Everything outside an open modal dialog is hidden behind it and inert, so put the toast inside it.
  const dialog = document.getElementById('dlg') as HTMLDialogElement;
  (dialog.open ? dialog : document.body).append(el);
  const hide = () => (el.hidden = true);
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(hide, action ? 8000 : 2600);
}

function describeMove(m: Move, s: State): string {
  const dim = m.axis === 'v' ? s.w : s.h;
  const n = m.dir === 1 ? m.k : dim - m.k;
  if (m.axis === 'v') {
    const what = `${n} column${n > 1 ? 's' : ''}`;
    return m.dir === 1 ? `the left ${what} over to the right` : `the right ${what} over to the left`;
  }
  const what = `${n} row${n > 1 ? 's' : ''}`;
  return m.dir === 1 ? `the top ${what} down` : `the bottom ${what} up`;
}

function availSize() {
  const w = Math.min(window.innerWidth, 560) - 40;
  const h = Math.max(170, window.innerHeight - (window.innerHeight < 700 ? 330 : 400));
  return { w, h };
}

function persist() {
  game.rec.moves = movesToString(game.moves);
  if (game.rec.folds > 0 || finished()) data.games[game.id] = game.rec;
  save(data);
}

// ---------- the main board ----------

const board = new Board($('stage'), {
  label: 'Paper',
  canFold: () => !!game && !finished() && !replaying,
  onFold: (m) => onFold(m),
  onInvalid: (r) => say(r),
});

function onFold(m: Move) {
  const prev = game.state;
  const next = applyFold(prev, m);
  game.state = next;
  game.moves.push(m);
  board.show(next, m, prev);
  if (replaying) return;
  game.rec.folds++;
  persist();
  const folds = $('folds');
  folds.classList.remove('bump');
  void folds.offsetWidth;
  folds.classList.add('bump');
  updateCounter();
  afterChange(`Folded ${describeMove(m, prev)}.`);
}

function afterChange(prefix = '') {
  const { puzzle, state } = game;
  board.setMarks(null);
  updateControls();
  if (isSolved(puzzle, state, puzzle.target)) return finish(true);
  if (state.w === TARGET_W && state.h === TARGET_H) {
    const tops = topColors(puzzle, state);
    const marks = tops.map((c, i) => c === puzzle.target[i]);
    board.setMarks(marks);
    const hits = marks.filter(Boolean).length;
    say(`${prefix} ${hits} of 4 squares match. Undo and try another fold.`.trim());
    return;
  }
  if (state.w < TARGET_W || state.h < TARGET_H) {
    say(`${prefix} That's too thin to make a 2×2. Undo a fold.`.trim());
    return;
  }
  say(`${prefix} The paper is ${state.w} by ${state.h} now.`.trim());
}

function updateCounter() {
  $('folds').textContent = String(game.rec.folds);
  $('folds-word').textContent = game.rec.folds === 1 ? 'fold' : 'folds';
  $('par').textContent = String(game.puzzle.par);
  $('folds').parentElement!.classList.toggle('over', game.rec.folds > game.puzzle.par);
}

function updateControls() {
  const done = finished();
  ($('btn-undo') as HTMLButtonElement).disabled = done || game.moves.length === 0;
  ($('btn-reset') as HTMLButtonElement).disabled = done || game.moves.length === 0;
  ($('btn-hint') as HTMLButtonElement).disabled = done;
  ($('btn-peek') as HTMLButtonElement).disabled = false;
  $('after').hidden = !done;
  $('btn-giveup').hidden = done;
  document.querySelector('.controls')!.toggleAttribute('hidden', done);
}

function startGame(id: number, archive: boolean, opts: { openResults?: boolean } = {}) {
  const puzzle = getPuzzle(id);
  const rec = { ...newRecord(), ...data.games[id] };
  let moves: Move[] = [];
  let state = initialState(puzzle);
  try {
    moves = parseMoves(rec.moves);
    state = replay(puzzle, moves);
  } catch {
    moves = [];
  }
  game = { id, puzzle, rec, moves, state, archive };
  hintShownAt = -1;
  board.setSheet(puzzle, state, availSize());
  setPeekButton(false);
  $('puzzle-title').textContent = `No. ${id} · ${formatPuzzleDate(id)}`;
  const target = $('target');
  target.replaceChildren(miniGrid(puzzle.target, 2));
  $('archive-note').hidden = !archive;
  updateCounter();
  updateControls();
  if (finished()) {
    if (rec.solved) board.setMarks(null);
    say(rec.solved ? `Solved in ${rec.folds} folds.` : 'You gave up on this one.', rec.solved);
    if (opts.openResults) openResults();
  } else {
    afterChange();
    if (!moves.length) say(`Fold the paper into a 2×2 that matches the picture. Par is ${puzzle.par}.`);
  }
}

function finish(solved: boolean) {
  game.rec.solved = solved;
  game.rec.gaveUp = !solved;
  game.rec.onDay = !game.archive;
  persist();
  updateControls();
  track(`${game.archive ? 'archive-' : ''}${solved ? `solve-${starsFor(game.rec, game.puzzle.par)}star` : 'give-up'}`);
  if (solved) {
    board.celebrate();
    $('target').firstElementChild?.classList.add('done');
    const stars = starsFor(game.rec, game.puzzle.par);
    say(`Folded! ${'★'.repeat(stars)} in ${game.rec.folds} folds.`, true);
  }
  setTimeout(openResults, reducedMotion() ? 200 : 1100);
}

// ---------- controls ----------

async function undo() {
  if (finished() || !game.moves.length || board.isBusy) return;
  const m = game.moves.pop()!;
  const folded = game.state;
  game.state = replay(game.puzzle, game.moves);
  persist();
  board.setMarks(null);
  await board.unfold(m, folded, game.state);
  afterChange('Undone.');
}

function restart() {
  if (finished() || !game.moves.length || board.isBusy) return;
  game.moves = [];
  game.state = initialState(game.puzzle);
  persist();
  board.show(game.state);
  afterChange('Back to a flat sheet. Your fold count stays.');
}

function setPeekButton(on: boolean) {
  $('btn-peek').setAttribute('aria-pressed', String(on));
}

function togglePeek() {
  if (board.isBusy) return;
  const on = !board.isPeeking;
  board.setPeek(on);
  setPeekButton(on);
  if (on) {
    const { puzzle, state } = game;
    const under = bottomColors(puzzle, state);
    const rows: string[] = [];
    for (let y = 0; y < state.h; y++) {
      const row: string[] = [];
      for (let x = state.w - 1; x >= 0; x--) row.push(COLOR_NAMES[under[y * state.w + x]].split(' ')[0]);
      rows.push(`row ${y + 1}: ${row.join(', ')}`);
    }
    say('Showing the underside, mirrored as if you turned the paper over.', false, `${rows.join('; ')}.`);
  } else {
    say('Back to the top side.');
  }
}

function hint() {
  if (finished() || board.isBusy) return;
  if (board.isPeeking) togglePeek();
  const sol = solve(game.puzzle, game.puzzle.target, game.state);
  if (!sol) {
    say("The target can't be reached from here. Undo a fold first.");
    $('btn-undo').classList.add('pulse');
    board.shake();
    return;
  }
  if (hintShownAt !== game.moves.length) {
    game.rec.hints++;
    hintShownAt = game.moves.length;
    persist();
  }
  board.showHint(sol[0]);
  say(`Hint: fold ${describeMove(sol[0], game.state)}. Each hint costs a star.`);
}

let giveUpArmed = 0;
async function giveUp() {
  if (finished() || board.isBusy) return;
  const btn = $('btn-giveup');
  if (!giveUpArmed) {
    btn.textContent = 'Tap again to give up';
    giveUpArmed = window.setTimeout(() => {
      giveUpArmed = 0;
      btn.textContent = 'Give up and show the solution';
    }, 3000);
    return;
  }
  clearTimeout(giveUpArmed);
  giveUpArmed = 0;
  btn.textContent = 'Give up and show the solution';
  replaying = true;
  board.setPeek(false);
  setPeekButton(false);
  game.moves = [];
  game.state = initialState(game.puzzle);
  board.show(game.state);
  say('Here is the shortest solution…');
  await new Promise((r) => setTimeout(r, 350));
  for (const m of parseMoves(game.puzzle.solution)) {
    await board.fold(m, 650);
    await new Promise((r) => setTimeout(r, 250));
  }
  replaying = false;
  finish(false);
}

$('btn-undo').onclick = undo;
$('btn-reset').onclick = restart;
$('btn-peek').onclick = togglePeek;
$('btn-hint').onclick = hint;
$('btn-giveup').onclick = giveUp;
$('btn-results').onclick = () => openResults();
$('btn-today').onclick = () => startGame(today, false);

document.addEventListener('keydown', (e) => {
  if (dlg.open || e.altKey || e.metaKey) return;
  if ((e.target as HTMLElement).closest('input, textarea')) return;
  const k = e.key.toLowerCase();
  if ((k === 'z' && e.ctrlKey) || (!e.ctrlKey && (k === 'u' || k === 'backspace'))) {
    e.preventDefault();
    undo();
  } else if (e.ctrlKey) {
    return;
  } else if (k === 'f') togglePeek();
  else if (k === 'h') hint();
});

let resizeT = 0;
window.addEventListener('resize', () => {
  clearTimeout(resizeT);
  resizeT = window.setTimeout(() => board.resize(availSize()), 120);
});

// ---------- dialogs ----------

const dlg = $<HTMLDialogElement>('dlg');
let onDialogClose: (() => void) | null = null;
$('dlg-close').onclick = () => dlg.close();
dlg.addEventListener('close', () => {
  const cb = onDialogClose;
  onDialogClose = null;
  cb?.();
});
dlg.addEventListener('click', (e) => {
  if (e.target === dlg) dlg.close(); // backdrop
});

function openDialog(title: string, body: HTMLElement | string, onClose?: () => void) {
  if (dlg.open) {
    onDialogClose = null;
    dlg.close();
  }
  $('dlg-title').textContent = title;
  const b = $('dlg-body');
  if (typeof body === 'string') b.innerHTML = body;
  else b.replaceChildren(body);
  onDialogClose = onClose ?? null;
  dlg.showModal();
  b.scrollTop = 0;
  b.focus();
}

function h(html: string): HTMLElement {
  const d = document.createElement('div');
  d.innerHTML = html;
  return d;
}

function countdownHTML() {
  return `<div class="countdown">Next sheet in<strong data-countdown>${formatCountdown(msUntilNextPuzzle())}</strong></div>`;
}

function statsHTML(highlight?: number) {
  const s = computeStats(data, today, (id) => getPuzzle(id).par);
  const max = Math.max(1, ...s.distribution);
  const labels = ['Gave up', '★', '★★', '★★★'];
  const bars = [3, 2, 1, 0]
    .map(
      (i) =>
        `<li><span aria-hidden="true">${labels[i]}</span><span class="bar${highlight === i ? ' today' : ''}" style="--w:${Math.round(
          (s.distribution[i] / max) * 100,
        )}%" aria-label="${i ? `${i} star${i > 1 ? 's' : ''}` : 'gave up'}: ${s.distribution[i]}">${s.distribution[i]}</span></li>`,
    )
    .join('');
  return `<dl class="stat-row">
      <div><dt>Played</dt><dd>${s.played}</dd></div>
      <div><dt>Solved %</dt><dd>${s.winRate}</dd></div>
      <div><dt>Streak</dt><dd>${s.currentStreak}</dd></div>
      <div><dt>Best</dt><dd>${s.maxStreak}</dd></div>
    </dl>
    <h3>Daily results</h3>
    <ul class="dist">${bars}</ul>`;
}

function openResults() {
  if (!finished()) return;
  const { rec, puzzle, archive, id } = game;
  const stars = starsFor(rec, puzzle.par);
  const streak = computeStats(data, today, (n) => getPuzzle(n).par).currentStreak;
  const text = shareText(id, puzzle.par, rec, { archive, streak });
  const title = rec.gaveUp ? 'Unfolded' : stars === 3 ? 'Perfect pleat!' : stars === 2 ? 'Nicely folded' : 'Folded!';
  const body = h(`
    <div class="stars" role="img" aria-label="${stars} of 3 stars">${[1, 2, 3]
      .map((i) => `<span class="${i <= stars ? 'on' : ''}" aria-hidden="true">★</span>`)
      .join('')}</div>
    <p class="result-line">${
      rec.solved
        ? `${rec.folds} fold${rec.folds === 1 ? '' : 's'} · par ${puzzle.par}${rec.hints ? ` · ${rec.hints} hint${rec.hints > 1 ? 's' : ''}` : ''}`
        : `Par was ${puzzle.par}. Tomorrow's yours.`
    }</p>
    <pre class="share-preview" aria-label="Share preview">${text}</pre>
    <div class="center"><button class="primary" id="btn-share"><svg aria-hidden="true"><use href="#i-share"/></svg>Share result</button></div>
    ${countdownHTML()}
    ${archive ? '' : `<h3>Your stats</h3>${statsHTML(stars)}`}
    <div class="center" style="margin-top:18px"><button class="secondary" id="btn-more">Play a past puzzle</button></div>
  `);
  body.querySelector<HTMLButtonElement>('#btn-share')!.onclick = () => shareResult(text);
  body.querySelector<HTMLButtonElement>('#btn-more')!.onclick = openArchive;
  openDialog(title, body);
}

async function shareResult(text: string) {
  track('share');
  const coarse = matchMedia('(pointer: coarse)').matches;
  if (navigator.share && coarse) {
    try {
      await navigator.share({ text });
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.append(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  toast('Copied! Paste it anywhere.');
}

function openStats() {
  openDialog('Statistics', h(`${statsHTML()}${countdownHTML()}`));
}

function openArchive() {
  const list = document.createElement('ul');
  list.className = 'archive-list';
  const oldest = Math.max(1, today - 30);
  for (let n = today - 1; n >= oldest; n--) {
    const g = data.games[n];
    const p = getPuzzle(n);
    const res = !g
      ? 'Not played'
      : g.solved
        ? '★'.repeat(starsFor(g, p.par)) + '☆'.repeat(3 - starsFor(g, p.par))
        : g.gaveUp
          ? 'Gave up'
          : 'In progress';
    const li = document.createElement('li');
    li.innerHTML = `<button><span class="when">No. ${n} · ${formatPuzzleDate(n)}</span><span class="res">${res}</span></button>`;
    const spoken = g?.solved ? `${starsFor(g, p.par)} of 3 stars` : res;
    li.querySelector('button')!.setAttribute('aria-label', `Puzzle ${n}, ${formatPuzzleDate(n)}: ${spoken}`);
    li.querySelector('button')!.onclick = () => {
      dlg.close();
      startGame(n, true, { openResults: false });
      $('play').focus();
    };
    list.append(li);
  }
  const wrap = h(`<p>Play any of the last ${today - oldest} days. Archive games don't count toward your streak.</p>`);
  if (!list.children.length) wrap.innerHTML = '<p>No past puzzles yet. Check back tomorrow.</p>';
  wrap.append(list);
  openDialog('Past puzzles', wrap);
}

function openHelp() {
  const body = h(`
    <p>Fold the paper until it's a <b>2×2 square</b> whose top matches the picture. A new sheet comes every day at midnight.</p>
    <ol class="rules">
      <li><b>Drag</b> any part of the paper across a crease to fold it over the rest.</li>
      <li>Every square has a <b>different colour on its back</b>. Folding flips it. Use <b>Flip</b> to peek underneath.</li>
      <li>Undo is free, but <b>every fold counts</b>. Finish in par for ⭐⭐⭐, within 2 over par for ⭐⭐. Each hint costs a star.</li>
    </ol>
    <ul class="legend" aria-label="Colours">${COLOR_NAMES.map((n, i) => `<li><span class="cell c${i}">${glyph(i)}</span>${n}</li>`).join('')}</ul>
    <p>Each colour has its own shape, so you can play without telling colours apart.</p>
    <h3>Keyboard</h3>
    <p>Tab to the paper, use the arrow keys to pick a square, then <kbd>Shift</kbd>+arrow to fold from that square in that direction. <kbd>U</kbd> undo · <kbd>F</kbd> flip · <kbd>H</kbd> hint.</p>
    <h3>Difficulty</h3>
    <p>Mondays are gentle (par 2). Sundays are a big 5×5 sheet (par 5).</p>
    <div class="center" style="margin-top:16px"><button class="primary" id="btn-tut">Play the tutorial</button></div>
  `);
  body.querySelector<HTMLButtonElement>('#btn-tut')!.onclick = openTutorial;
  openDialog('How to play', body);
}

// ---------- tutorial ----------

function openTutorial() {
  let step = 0;
  let tb: Board | null = null;
  let tState: State;
  let tMoves: Move[] = [];
  const wrap = document.createElement('div');

  const finishTutorial = () => {
    data.tutorialDone = true;
    save(data);
  };

  const render = () => {
    tb = null;
    if (step >= TUTORIAL.length) {
      wrap.innerHTML = `
        <p class="tut-text">That's it! Each day brings one new sheet, the same for everyone. Match it in par for ⭐⭐⭐, then share your result.</p>
        <div class="center"><button class="primary" id="tut-go">Fold today's sheet</button></div>`;
      wrap.querySelector<HTMLButtonElement>('#tut-go')!.onclick = () => dlg.close();
      track('tutorial-done');
      wrap.querySelector<HTMLButtonElement>('#tut-go')!.focus();
      finishTutorial();
      return;
    }
    const s = TUTORIAL[step];
    tMoves = [];
    tState = initialState(s.sheet);
    wrap.innerHTML = `
      <p class="tut-text" id="tut-text">${s.text}</p>
      <div class="tut-row">
        <div class="dots" role="img" aria-label="Step ${step + 1} of ${TUTORIAL.length}">${TUTORIAL.map((_, i) => `<span class="${i <= step ? 'on' : ''}"></span>`).join('')}</div>
        <figure class="target"><div id="tut-target"></div><figcaption>Make this</figcaption></figure>
      </div>
      <div class="tut-stage" id="tut-stage"></div>
      <p class="status" id="tut-status" role="status" aria-live="polite"></p>
      <div class="tut-controls">
        <button class="ctl" id="tut-undo" disabled><svg aria-hidden="true"><use href="#i-undo"/></svg><span>Undo</span></button>
        ${s.peek ? '<button class="ctl" id="tut-peek" aria-pressed="false"><svg aria-hidden="true"><use href="#i-flip"/></svg><span>Flip</span></button>' : ''}
        <button class="ctl" id="tut-hint"><svg aria-hidden="true"><use href="#i-bulb"/></svg><span>Show me</span></button>
      </div>
      <div class="tut-foot"><button class="link" id="tut-skip">Skip tutorial</button></div>`;
    wrap.querySelector('#tut-target')!.append(miniGrid(s.target, 2));
    const status = wrap.querySelector<HTMLElement>('#tut-status')!;
    const undoBtn = wrap.querySelector<HTMLButtonElement>('#tut-undo')!;
    const sheet: Sheet = s.sheet;
    let solved = false;
    const b = new Board(wrap.querySelector('#tut-stage')!, {
      label: 'Tutorial paper',
      canFold: () => !solved,
      onInvalid: (r) => (status.textContent = r),
      onFold: (m) => {
        const prev = tState;
        tState = applyFold(prev, m);
        tMoves.push(m);
        b.show(tState, m, prev);
        undoBtn.disabled = false;
        if (isSolved(sheet, tState, s.target)) {
          solved = true;
          status.textContent = 'Nice!';
          status.classList.add('good');
          b.celebrate();
          setTimeout(() => {
            step++;
            if (dlg.open) render();
          }, reducedMotion() ? 300 : 1000);
        } else if (tState.w === 2 && tState.h === 2) {
          const tops = topColors(sheet, tState);
          b.setMarks(tops.map((c, i) => c === s.target[i]));
          status.textContent = 'Not quite. Undo and try again.';
        } else if (tState.w < 2 || tState.h < 2) {
          status.textContent = 'Too thin! Undo.';
        } else status.textContent = '';
      },
    });
    tb = b;
    const stageW = Math.min(window.innerWidth - 80, 360);
    b.setSheet(sheet, tState, { w: stageW, h: 200 });
    const showMe = () => {
      const sol = solve(sheet, s.target, tState);
      if (sol) b.showHint(sol[0]);
      else status.textContent = 'Undo first. That fold leads nowhere.';
    };
    if (s.autoHint) setTimeout(() => tb === b && !tMoves.length && showMe(), 600);
    undoBtn.onclick = () => {
      if (!tMoves.length || b.isBusy || solved) return;
      const m = tMoves.pop()!;
      const folded = tState;
      tState = replay(sheet, tMoves);
      b.setMarks(null);
      b.unfold(m, folded, tState);
      undoBtn.disabled = !tMoves.length;
      status.textContent = '';
    };
    const peekBtn = wrap.querySelector<HTMLButtonElement>('#tut-peek');
    if (peekBtn)
      peekBtn.onclick = () => {
        const on = !b.isPeeking;
        b.setPeek(on);
        peekBtn.setAttribute('aria-pressed', String(on));
        status.textContent = on ? 'This is the underside, mirrored as if you turned the paper over.' : '';
      };
    wrap.querySelector<HTMLButtonElement>('#tut-hint')!.onclick = showMe;
    wrap.querySelector<HTMLButtonElement>('#tut-skip')!.onclick = () => {
      track(`tutorial-skip-${step + 1}`);
      finishTutorial();
      dlg.close();
    };
  };
  render();
  openDialog('How to fold', wrap, () => {
    finishTutorial();
    $('play').focus();
  });
}

// ---------- theme ----------

function applyTheme(t: Theme) {
  document.documentElement.dataset.theme = t;
  const btn = $('btn-theme');
  btn.setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  btn.querySelector('use')!.setAttribute('href', t === 'dark' ? '#i-sun' : '#i-moon');
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', bg));
}
const systemDark = matchMedia('(prefers-color-scheme: dark)');
applyTheme(data.theme ?? (systemDark.matches ? 'dark' : 'light'));
systemDark.addEventListener('change', (e) => {
  if (!data.theme) applyTheme(e.matches ? 'dark' : 'light');
});
$('btn-theme').onclick = () => {
  const next: Theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  data.theme = next;
  save(data);
  applyTheme(next);
};

$('btn-help').onclick = openHelp;
$('btn-stats').onclick = openStats;
$('btn-archive').onclick = openArchive;

// ---------- the clock: countdown + midnight switch-over ----------

function checkDay() {
  const n = puzzleNumberFor();
  if (n === today) return;
  const old = today;
  today = n;
  const onOldDaily = !game.archive && game.id === old;
  if (!onOldDaily) return;
  if (!finished() && game.moves.length) {
    toast(`A new sheet (No. ${n}) is ready.`, { label: 'Play it', run: () => startGame(n, false) });
  } else {
    if (dlg.open) dlg.close();
    startGame(n, false);
    toast(`A fresh sheet! No. ${n}`);
  }
}

setInterval(() => {
  checkDay();
  const left = formatCountdown(msUntilNextPuzzle());
  document.querySelectorAll('[data-countdown]').forEach((el) => (el.textContent = left));
}, 1000);
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && checkDay());

// ---------- go ----------

startGame(today, false, { openResults: true });
if (!data.tutorialDone) openTutorial();

// expose a tiny read-only hook for automated tests
(window as unknown as { __pleat: unknown }).__pleat = {
  get id() {
    return game.id;
  },
  get folds() {
    return game.rec.folds;
  },
};
