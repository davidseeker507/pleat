/**
 * Records launch media from the live (or local preview) site with Playwright:
 *   launch/media/pleat-clip.mp4        9:16 1080×1920 gameplay clip for Reels/TikTok/Shorts/X
 *   launch/media/pleat-solve.gif       360×640 GIF for Reddit/Discord/X
 *   launch/media/pleat-solve-small.gif 240×427 GIF (under 2 MB)
 *   launch/media/shot-*.png            phone screenshots (itch.io / Product Hunt / posts)
 *   launch/media/itch-cover.png        630×500 itch.io cover
 *   launch/media/ph-*.png              Product Hunt logo (240²) and gallery (1270×760)
 *   launch/media/link-previews.png     how the link unfurls (approximation, from the live tags)
 *
 * Usage: npm run media            (uses the live site)
 *        BASE_URL=http://localhost:4190/pleat/ npm run media
 * Needs ffmpeg on PATH for the mp4/gif.
 */
import { chromium, devices, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { parseMoves, type Move } from '../src/engine/fold';
import data from '../src/data/puzzles.json' with { type: 'json' };

const BASE = process.env.BASE_URL ?? 'https://davidseeker507.github.io/pleat/';
const OUT = new URL('../launch/media/', import.meta.url).pathname;
const TMP = new URL('../launch/.tmp/', import.meta.url).pathname;
const CLIP_PUZZLE = 3; // Thu 3 Dec 2026: an archive puzzle, so the clip spoils nothing upcoming
const lines = data as string[];
mkdirSync(OUT, { recursive: true });
rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const only = process.argv[2]; // optional: clip | shots | art | previews

async function prepare(page: Page, opts: { tutorialDone?: boolean; theme?: 'light' | 'dark'; day: number }) {
  await page.route(/gc\.zgo\.at|goatcounter\.com/, (r) => r.abort()); // never count our own recordings
  await page.addInitScript((o) => {
    if (!localStorage.getItem('pleat:v1'))
      localStorage.setItem('pleat:v1', JSON.stringify({ v: 1, games: {}, tutorialDone: o.tutorialDone, theme: o.theme }));
  }, { tutorialDone: opts.tutorialDone ?? true, theme: opts.theme ?? 'light' });
  // keep timers real so animations play; only the date is pinned
  await page.clock.setFixedTime(new Date(2026, 11, opts.day, 10, 0, 0));
}

/** A visible "finger" so viewers can see the swipes, plus a caption banner. */
async function addOverlays(page: Page) {
  await page.addStyleTag({
    content: `
    #finger{position:fixed;z-index:9999;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;
      background:rgba(255,255,255,.55);border:3px solid rgba(31,27,45,.85);box-shadow:0 6px 16px rgba(0,0,0,.3);
      pointer-events:none;opacity:0;transition:opacity .15s, transform .15s;transform:scale(.8)}
    #finger.down{opacity:1;transform:scale(1)}
    #cap{position:fixed;z-index:9998;inset:auto;margin:0;border:0;left:50%;top:14px;transform:translateX(-50%);width:calc(100% - 28px);
      padding:12px 16px;border-radius:16px;background:#1f1b2d;color:#fffaf1;text-align:center;
      font:700 21px/1.25 'Iowan Old Style',Palatino,Georgia,serif;box-shadow:0 10px 30px -10px rgba(0,0,0,.6);
      transition:opacity .3s, transform .3s}
    #cap.hide{opacity:0;transform:translateX(-50%) translateY(-12px)}
    #cap small{display:block;font:600 14px system-ui,sans-serif;opacity:.8;margin-top:4px}`,
  });
  await page.evaluate(() => {
    const f = document.createElement('div');
    f.id = 'finger';
    const c = document.createElement('div');
    c.id = 'cap';
    c.className = 'hide';
    c.setAttribute('popover', 'manual');
    document.body.append(f, c);
    addEventListener('pointerdown', (e) => {
      f.style.left = e.clientX + 'px';
      f.style.top = e.clientY + 'px';
      f.classList.add('down');
    }, true);
    addEventListener('pointermove', (e) => {
      f.style.left = e.clientX + 'px';
      f.style.top = e.clientY + 'px';
    }, true);
    addEventListener('pointerup', () => f.classList.remove('down'), true);
  });
}

async function caption(page: Page, html: string | null) {
  await page.evaluate((h) => {
    const c = document.getElementById('cap')!;
    if (h === null) return c.classList.add('hide');
    c.innerHTML = h;
    c.classList.remove('hide');
    // re-open as a popover so the caption stays above the results dialog (top layer)
    const pc = c as HTMLElement & { showPopover?: () => void; hidePopover?: () => void };
    if (c.matches(':popover-open')) pc.hidePopover?.();
    pc.showPopover?.();
  }, html);
}

async function slowDrag(page: Page, m: Move, ms = 900) {
  const x = m.axis === 'v' ? (m.dir === 1 ? m.k - 1 : m.k) : 1;
  const y = m.axis === 'h' ? (m.dir === 1 ? m.k - 1 : m.k) : 1;
  const cell = page.locator(`#stage .front .cell[data-x="${x}"][data-y="${y}"]`);
  const box = (await cell.boundingBox())!;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const dist = box.width * 2.4;
  const [dx, dy] = m.axis === 'v' ? [m.dir * dist, 0] : [0, m.dir * dist];
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await sleep(140);
  const steps = 26;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2; // ease in-out
    await page.mouse.move(cx + dx * e, cy + dy * e);
    await sleep(ms / steps);
  }
  await page.mouse.up();
  await sleep(450);
}

function ffmpeg(args: string[]) {
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });
}

// ---------------------------------------------------------------- clip + gif
async function recordClip() {
  const browser = await chromium.launch();
  // 432×768 CSS px at DPR 2.5 = 1080×1920 device px. Chrome's screencast captures device pixels,
  // so the clip is sharp (Playwright's recordVideo would capture CSS px and upscale).
  const ctx = await browser.newContext({ viewport: { width: 432, height: 768 }, deviceScaleFactor: 2.5, isMobile: true });
  const page = await ctx.newPage();
  await prepare(page, { day: CLIP_PUZZLE });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(BASE);
  await page.locator('#stage .front .cell').first().waitFor();
  await addOverlays(page);
  const sol = parseMoves(lines[CLIP_PUZZLE - 1].split('|')[5]);
  await sleep(400);

  const cdp = await ctx.newCDPSession(page);
  const frames: { file: string; t: number }[] = [];
  cdp.on('Page.screencastFrame', (f) => {
    const file = `${TMP}f${String(frames.length).padStart(5, '0')}.jpg`;
    writeFileSync(file, Buffer.from(f.data, 'base64'));
    frames.push({ file, t: f.metadata.timestamp ?? Date.now() / 1000 });
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1080, maxHeight: 1920 });
  // nudge a repaint so the first frame arrives immediately
  await page.evaluate(() => document.body.style.setProperty('--nudge', '1'));

  await caption(page, `Fold the paper to match the picture ↗<small>a new puzzle every day</small>`);
  await sleep(2200);
  await caption(page, `Drag any part over a crease…`);
  await slowDrag(page, sol[0]);
  await caption(page, `Every square has a different colour on its back<small>tap Flip to peek underneath</small>`);
  await sleep(500);
  await page.locator('#btn-peek').click();
  await sleep(1500);
  await page.locator('#btn-peek').click();
  await sleep(900);
  await caption(page, `Par is 4 folds. Can you do it?`);
  await slowDrag(page, sol[1], 800);
  await slowDrag(page, sol[2], 800);
  await caption(page, `Last fold…`);
  await slowDrag(page, sol[3], 900);
  await caption(page, null);
  await sleep(2600); // celebration + results
  await page.locator('#btn-share').click();
  await caption(page, `Pleat · free · no login<small>davidseeker507.github.io/pleat</small>`);
  await sleep(2800);
  const end = Date.now() / 1000;
  await cdp.send('Page.stopScreencast');
  await ctx.close();
  await browser.close();

  // frames arrive only when something changes: give each its real on-screen duration
  const list = frames
    .map((f, i) => `file '${f.file}'\nduration ${Math.max(0.001, (frames[i + 1]?.t ?? end) - f.t).toFixed(4)}`)
    .join('\n');
  writeFileSync(TMP + 'frames.txt', `${list}\nfile '${frames[frames.length - 1].file}'\n`);
  const input = ['-f', 'concat', '-safe', '0', '-i', TMP + 'frames.txt'];
  ffmpeg([...input, '-vf', 'fps=30,scale=1080:1920:flags=lanczos', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'slow', '-movflags', '+faststart', '-an', OUT + 'pleat-clip.mp4']);
  for (const [w, name, fps] of [[360, 'pleat-solve.gif', 12], [240, 'pleat-solve-small.gif', 10]] as const) {
    ffmpeg([...input, '-vf', `fps=${fps},scale=${w}:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle`, '-loop', '0', OUT + name]);
  }
  for (const f of ['pleat-clip.mp4', 'pleat-solve.gif', 'pleat-solve-small.gif'])
    console.log(`wrote ${f} (${(statSync(OUT + f).size / 1e6).toFixed(2)} MB)`);
  console.log(`clip: ${frames.length} frames, ${(end - frames[0].t).toFixed(1)}s`);
}

// ---------------------------------------------------------------- screenshots
async function screenshots() {
  const browser = await chromium.launch();
  const shot = async (name: string, theme: 'light' | 'dark', fn: (p: Page) => Promise<void>, tutorialDone = true) => {
    const { defaultBrowserType: _ignored, ...phone } = devices['iPhone 13']; void _ignored;
    const ctx = await browser.newContext({ ...phone, colorScheme: theme });
    const page = await ctx.newPage();
    await prepare(page, { day: CLIP_PUZZLE, theme, tutorialDone });
    await page.goto(BASE);
    await page.locator('#stage .front .cell').first().waitFor();
    await sleep(500);
    await fn(page);
    await page.screenshot({ path: OUT + name });
    console.log('wrote', name);
    await ctx.close();
  };
  const sol = parseMoves(lines[CLIP_PUZZLE - 1].split('|')[5]);
  await shot('shot-1-puzzle.png', 'light', async () => {});
  await shot('shot-2-folding.png', 'light', async (page) => {
    // freeze a fold mid-flip for the screenshot
    const m = sol[0];
    const x = m.dir === 1 ? m.k - 1 : m.k;
    const box = (await page.locator(`#stage .front .cell[data-x="${x}"][data-y="1"]`).boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + m.dir * box.width * 0.9, box.y + box.height / 2, { steps: 8 });
    await sleep(200);
  });
  await shot('shot-3-underside.png', 'dark', async (page) => {
    await page.keyboard.press('f');
    await sleep(800);
  });
  await shot('shot-4-solved.png', 'dark', async (page) => {
    for (const m of sol) {
      const x = m.axis === 'v' ? (m.dir === 1 ? m.k - 1 : m.k) : 0;
      const y = m.axis === 'h' ? (m.dir === 1 ? m.k - 1 : m.k) : 0;
      const key = m.axis === 'v' ? (m.dir === 1 ? 'ArrowRight' : 'ArrowLeft') : m.dir === 1 ? 'ArrowDown' : 'ArrowUp';
      await page.locator(`#stage .front .cell[data-x="${x}"][data-y="${y}"]`).focus();
      await page.keyboard.press(`Shift+${key}`);
      await sleep(700);
    }
    await sleep(1800);
  });
  await shot('shot-5-tutorial.png', 'light', async () => sleep(1200), false);
  await browser.close();
}

// ---------------------------------------------------------------- store art
const b64 = (f: string) => `data:image/png;base64,${readFileSync(OUT + f).toString('base64')}`;
const logo = (s: number) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><path d="M4 4h24v14L18 28H4z" fill="#f2be3a" stroke="#1f1b2d" stroke-width="1.6" stroke-linejoin="round"/><path d="M18 28V18h10z" fill="#e8643f" stroke="#1f1b2d" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
const frame = (w: number, h: number, body: string, dark = false) => `<!doctype html><html><head><style>
  *{box-sizing:border-box;margin:0}
  body{width:${w}px;height:${h}px;overflow:hidden;font-family:'Iowan Old Style',Palatino,Georgia,serif;
    background:${dark ? '#16141d' : '#f3eee4'};color:${dark ? '#f1eadc' : '#1f1b2d'};
    background-image:radial-gradient(${dark ? '#2c2838' : '#d9cfbd'} 1.5px,transparent 2px);background-size:28px 28px}
  .phone{border-radius:34px;border:9px solid #1f1b2d;box-shadow:0 30px 60px -20px rgba(0,0,0,.45);overflow:hidden;background:#1f1b2d}
  .phone img{display:block;width:100%}
  .sans{font-family:system-ui,-apple-system,sans-serif}
</style></head><body>${body}</body></html>`;

async function art() {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const render = async (name: string, w: number, h: number, html: string) => {
    await page.setViewportSize({ width: w, height: h });
    await page.setContent(html);
    await page.screenshot({ path: OUT + name });
    console.log('wrote', name);
  };
  const phone = (f: string, width: number, rot = 0) =>
    `<div class="phone" style="width:${width}px;transform:rotate(${rot}deg)"><img src="${b64(f)}"></div>`;

  await render('ph-logo-240.png', 240, 240, frame(240, 240, `<div style="display:grid;place-items:center;height:100%;background:#f3eee4">${logo(190)}</div>`));

  await render(
    'itch-cover.png',
    630,
    500,
    frame(
      630,
      500,
      `<div style="display:flex;align-items:center;height:100%;padding:0 0 0 44px;gap:26px">
        <div style="flex:1">
          <div style="display:flex;align-items:center;gap:12px">${logo(64)}<span style="font-size:78px;font-style:italic;font-weight:700">Pleat</span></div>
          <p style="font-size:30px;line-height:1.15;margin-top:14px">A daily paper&#8209;folding puzzle</p>
          <p class="sans" style="font-size:17px;margin-top:16px;color:#5b5468;font-weight:600">New sheet every day · 2–5 minutes</p>
        </div>
        <div style="align-self:flex-start;margin-top:40px;margin-right:-30px">${phone('shot-2-folding.png', 250, 4)}</div>
      </div>`,
    ),
  );

  await render(
    'ph-gallery-1.png',
    1270,
    760,
    frame(
      1270,
      760,
      `<div style="display:flex;align-items:center;justify-content:space-between;height:100%;padding:0 110px">
        <div style="max-width:560px">
          <div style="display:flex;align-items:center;gap:18px">${logo(84)}<span style="font-size:110px;font-style:italic;font-weight:700">Pleat</span></div>
          <p style="font-size:46px;line-height:1.15;margin-top:18px">Fold today's paper to match the pattern.</p>
          <p class="sans" style="font-size:24px;margin-top:22px;color:#5b5468;font-weight:600">One new puzzle a day, the same for everyone.<br>Free · no login · no ads</p>
        </div>
        <div style="margin-top:120px">${phone('shot-2-folding.png', 330, 3)}</div>
      </div>`,
    ),
  );

  const step = (f: string, n: number, title: string, text: string, rot: number) => `
    <div style="display:flex;flex-direction:column;align-items:center;width:330px">
      ${phone(f, 250, rot)}
      <p style="font-size:30px;font-weight:700;margin-top:26px"><span style="color:#c2410c">${n}.</span> ${title}</p>
      <p class="sans" style="font-size:19px;margin-top:6px;text-align:center;color:#5b5468">${text}</p>
    </div>`;
  await render(
    'ph-gallery-2.png',
    1270,
    760,
    frame(
      1270,
      760,
      `<div style="display:flex;justify-content:center;gap:56px;padding-top:34px">
        ${step('shot-1-puzzle.png', 1, 'Look at the target', 'Fold the sheet into a 2×2 that matches it', -2)}
        ${step('shot-2-folding.png', 2, 'Drag to fold', 'Every square has a different colour on its back', 1)}
        ${step('shot-4-solved.png', 3, 'Beat par, share', 'Spoiler-free emoji results, streaks and stats', -1)}
      </div>`,
    ),
  );

  await render(
    'ph-gallery-3.png',
    1270,
    760,
    frame(
      1270,
      760,
      `<div style="display:flex;align-items:center;justify-content:center;gap:90px;height:100%">
        ${phone('shot-3-underside.png', 300, -3)}
        <div style="max-width:470px">
          <p style="font-size:52px;font-style:italic;font-weight:700;line-height:1.1">Easy Monday.<br>Big Sunday.</p>
          <ul class="sans" style="font-size:23px;line-height:1.6;margin-top:24px;padding-left:1.1em">
            <li>Interactive 3-step tutorial</li>
            <li>Dark mode and full keyboard play</li>
            <li>Colour-blind friendly: every colour has a shape</li>
            <li>Archive of past puzzles</li>
            <li>Every puzzle machine-checked to be solvable at par</li>
          </ul>
        </div>
      </div>`,
      true,
    ),
  );
  await browser.close();
}

// ---------------------------------------------------------------- link previews
async function previews() {
  const html = await (await fetch(BASE)).text();
  const meta = (k: string) =>
    html.match(new RegExp(`<meta (?:property|name)="${k}" content="([^"]*)"`))?.[1] ?? '';
  const title = meta('og:title');
  const desc = meta('og:description');
  const img = meta('og:image');
  const pageTitle = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
  const res = await fetch(img);
  const buf = Buffer.from(await res.arrayBuffer());
  const w = buf.readUInt32BE(16);
  const h = buf.readUInt32BE(20);
  const checks = [
    ['<title>', pageTitle, pageTitle.length > 10 && pageTitle.length <= 60],
    ['og:title', title, !!title && title.length <= 70],
    ['og:description', desc, !!desc && desc.length <= 200],
    ['og:image', `${img} → ${res.status} ${res.headers.get('content-type')} ${w}×${h} ${(buf.length / 1024).toFixed(0)} KB`, res.ok && w === 1200 && h === 630 && buf.length < 5e6],
    ['og:url', meta('og:url'), meta('og:url').startsWith('https://')],
    ['twitter:card', meta('twitter:card'), meta('twitter:card') === 'summary_large_image'],
    ['twitter:image:alt', meta('twitter:image:alt'), !!meta('twitter:image:alt')],
    ['theme-color (Discord accent)', meta('theme-color'), !!meta('theme-color')],
  ] as const;
  for (const [k, v, ok] of checks) console.log(`${ok ? '✓' : '✗'} ${k}: ${v}`);
  if (checks.some((c) => !c[2])) process.exitCode = 1;

  const imgData = `data:image/png;base64,${buf.toString('base64')}`;
  const host = new URL(BASE).host;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: 2 });
  await page.setContent(`<!doctype html><html><head><style>
    *{box-sizing:border-box;margin:0} body{font-family:-apple-system,system-ui,sans-serif;background:#e9e9ee;padding:28px;width:1100px}
    h1{font-size:15px;color:#555;margin:0 0 18px;font-weight:600} .grid{display:grid;grid-template-columns:1fr 1fr;gap:28px}
    h2{font-size:13px;text-transform:uppercase;letter-spacing:.06em;color:#666;margin-bottom:8px}
    .im{width:330px;border-radius:18px;overflow:hidden;background:#e5e5ea}.im img{width:100%;display:block}.im div{padding:9px 13px;font-size:14px}.im b{display:block}.im span{color:#8e8e93;font-size:13px}
    .dc{background:#313338;padding:14px;border-radius:8px;color:#dbdee1}.dc .card{border-left:4px solid #f3eee4;background:#2b2d31;border-radius:4px;padding:12px 14px;max-width:432px}
    .dc small{color:#b5bac1;font-size:12px}.dc a{color:#00a8fc;font-weight:600;display:block;margin:4px 0;font-size:15px}.dc p{font-size:14px}.dc img{width:100%;border-radius:4px;margin-top:10px}
    .x{background:#fff;padding:14px;border-radius:12px;border:1px solid #e1e8ed}.x .card{border:1px solid #cfd9de;border-radius:16px;overflow:hidden;position:relative}
    .x img{width:100%;aspect-ratio:2/1;object-fit:cover;display:block}.x .lab{position:absolute;left:12px;bottom:12px;background:rgba(0,0,0,.77);color:#fff;font-size:13px;padding:2px 6px;border-radius:4px}
    .x .from{color:#536471;font-size:13px;margin-top:4px}
    .rd{background:#fff;border-radius:8px;padding:14px;display:flex;gap:14px;border:1px solid #ddd}.rd img{width:140px;height:100px;object-fit:cover;border-radius:8px}.rd b{font-size:17px}.rd span{color:#0079d3;font-size:12px;display:block;margin-top:6px}
  </style></head><body>
    <h1>Approximate link previews built from the live page's tags (${new Date().toISOString().slice(0, 10)}). Real apps differ slightly and cache previews.</h1>
    <div class="grid">
      <div><h2>iMessage</h2><div class="im"><img src="${imgData}"><div><b>${title}</b><span>${host}</span></div></div></div>
      <div><h2>Discord</h2><div class="dc"><div class="card"><small>Pleat</small><a>${title}</a><p>${desc}</p><img src="${imgData}"></div></div></div>
      <div><h2>X</h2><div class="x"><div class="card"><img src="${imgData}"><span class="lab">${host}</span></div><div class="from">From ${host}</div></div></div>
      <div><h2>Reddit (link post)</h2><div class="rd"><div><b>Pleat: a daily puzzle where you fold paper to match a pattern</b><span>${host}/pleat ↗</span></div><img src="${imgData}"></div></div>
    </div></body></html>`);
  await page.screenshot({ path: OUT + 'link-previews.png', fullPage: true });
  console.log('wrote link-previews.png');
  await browser.close();
}

if (!only || only === 'shots') await screenshots();
if (!only || only === 'clip') await recordClip();
if (!only || only === 'art') await art();
if (!only || only === 'previews') await previews();
rmSync(TMP, { recursive: true, force: true });
