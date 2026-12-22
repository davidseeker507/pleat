/**
 * Renders the social preview image and PNG icons into public/ with Playwright.
 * Usage: npm run assets   (needs `npx playwright install chromium` once)
 */
import { chromium } from '@playwright/test';

const pub = new URL('../public/', import.meta.url).pathname;
const C = { bg: '#f3eee4', dot: '#d9cfbd', ink: '#1f1b2d', c: ['#e8643f', '#1c9c92', '#f2be3a', '#3f4aa6'] };
const glyph = [
  '<circle cx="12" cy="12" r="6.5"/>',
  '<path d="M12 4.5 20 18.5H4z"/>',
  '<path d="M12 3.5 20.5 12 12 20.5 3.5 12z"/>',
  '<path d="M9.6 4h4.8v5.6H20v4.8h-5.6V20H9.6v-5.6H4V9.6h5.6z"/>',
];
const gfill = ['rgba(40,10,0,.6)', 'rgba(0,30,28,.62)', 'rgba(60,40,0,.62)', 'rgba(255,255,255,.9)'];
const cell = (c: number, size: number) =>
  `<div style="width:${size}px;height:${size}px;background:${C.c[c]};background-image:linear-gradient(135deg,rgba(255,255,255,.18),rgba(255,255,255,0) 55%,rgba(0,0,0,.06));box-shadow:inset 0 0 0 .5px rgba(0,0,0,.22);display:grid;place-items:center"><svg viewBox="0 0 24 24" width="${size * 0.42}" height="${size * 0.42}" fill="${gfill[c]}">${glyph[c]}</svg></div>`;

const logo = (s: number) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><path d="M4 4h24v14L18 28H4z" fill="${C.c[2]}" stroke="${C.ink}" stroke-width="1.6" stroke-linejoin="round"/><path d="M18 28V18h10z" fill="${C.c[0]}" stroke="${C.ink}" stroke-width="1.6" stroke-linejoin="round"/></svg>`;

const page = (body: string, w: number, h: number) => `<!doctype html><html><head><style>
  *{box-sizing:border-box;margin:0}
  body{width:${w}px;height:${h}px;overflow:hidden;background:${C.bg};background-image:radial-gradient(${C.dot} 1.5px,transparent 2px);background-size:30px 30px;font-family:'Iowan Old Style','Palatino Linotype',Palatino,Georgia,serif;color:${C.ink}}
</style></head><body>${body}</body></html>`;

// 4×4 sheet with the left column folded over (mid-flip) for the preview image
const front = [0, 3, 1, 2, 1, 2, 0, 1, 2, 1, 3, 0, 3, 0, 2, 1];
const back = [1, 2, 3, 0];
const S = 92;
const sheet = `
<div style="position:relative;width:${S * 4}px;height:${S * 4}px;perspective:1600px;transform:rotate(-4deg)">
  <div style="position:absolute;left:${S}px;top:0;display:grid;grid-template-columns:repeat(3,${S}px);box-shadow:0 8px 0 rgba(32,24,10,.12),0 30px 50px -20px rgba(32,24,10,.5)">
    ${front.filter((_, i) => i % 4 !== 0).map((c) => cell(c, S)).join('')}
  </div>
  <div style="position:absolute;left:0;top:0;width:${S}px;height:${S * 4}px;transform-origin:100% 50%;transform:translateZ(2px) rotateY(150deg);transform-style:preserve-3d">
    <div style="position:absolute;inset:0;display:grid;backface-visibility:hidden;transform:rotateY(180deg);box-shadow:-12px 20px 30px -10px rgba(32,24,10,.45);filter:brightness(.9)">${back.map((c) => cell(c, S)).join('')}</div>
  </div>
</div>`;

const og = page(
  `<div style="display:flex;align-items:center;justify-content:space-between;height:100%;padding:0 100px 0 90px">
    <div>
      <div style="display:flex;align-items:center;gap:22px">${logo(96)}<span style="font-size:128px;font-style:italic;font-weight:700;letter-spacing:-2px">Pleat</span></div>
      <p style="font-size:46px;margin-top:18px;max-width:560px;line-height:1.15">Fold today's paper to match the pattern.</p>
      <p style="font-family:system-ui,sans-serif;font-size:26px;margin-top:26px;color:#5b5468;font-weight:600">A new puzzle every day · free · no login</p>
    </div>
    ${sheet}
  </div>`,
  1200,
  630,
);

const icon = (size: number, pad: number) =>
  page(
    `<div style="width:${size}px;height:${size}px;display:grid;place-items:center;background:${C.bg}">${logo(size - pad * 2)}</div>`,
    size,
    size,
  );

const browser = await chromium.launch();
const p = await browser.newPage();
async function render(html: string, w: number, h: number, file: string, transparent = false) {
  await p.setViewportSize({ width: w, height: h });
  await p.setContent(transparent ? html.replace(`background:${C.bg};`, 'background:transparent;') : html);
  await p.screenshot({ path: pub + file, omitBackground: transparent });
  console.log('wrote', file);
}
await render(og, 1200, 630, 'og.png');
await render(icon(180, 18), 180, 180, 'apple-touch-icon.png');
await render(icon(192, 16), 192, 192, 'icon-192.png');
await render(icon(512, 40), 512, 512, 'icon-512.png');
await render(icon(512, 110), 512, 512, 'icon-maskable-512.png');
await render(icon(32, 1).replace(/radial-gradient\([^)]*\)[^;]*;/, 'none;'), 32, 32, 'favicon-32.png', true);
await browser.close();
