# Pleat

A daily paper-folding puzzle. Static site, no backend, no accounts, no ads.
Live: https://davidseeker507.github.io/pleat/ · Repo: github.com/davidseeker507/pleat

## Stack
- Vite + TypeScript, no UI framework. Plain CSS with custom properties (light/dark themes).
- Vitest for unit tests, Playwright for browser end-to-end tests.
- Hosting: GitHub Pages, deployed by GitHub Actions (`.github/workflows/deploy.yml`) on every push to `main`.
- Vite `base` is `/pleat/` (the Pages project path). Change it in `vite.config.ts` if the repo is renamed.

## Layout
- `src/engine/fold.ts`: fold rules (pure). `solver.ts`: exhaustive BFS. `generate.ts`: seeded daily generator plus the compact puzzle codec.
- `src/data/puzzles.json`: pre-made puzzles, one line per day, starting at #1 = 2026-12-01 (see `src/daily.ts` `EPOCH_UTC`).
- `src/puzzles.ts`: puzzle lookup. After the pre-made list runs out it falls back to the same generator in the browser.
- `src/daily.ts`: date ↔ puzzle number. The day changes at the player's local midnight.
- `src/store.ts`: localStorage save, stars, streaks. `src/share.ts`: share text.
- `src/ui/board.ts`: board rendering, drag/keyboard folding, 3D flap animation. `src/main.ts`: app controller, dialogs. `src/tutorial.ts`: first-visit tutorial.
- `scripts/generate.ts`: appends missing days to puzzles.json. It never rewrites existing days.
- `scripts/assets.ts`: renders `public/og.png`, the PNG icons, and the favicon with Playwright.
- `e2e/`: Playwright tests (phone viewport, keyboard play, swipe, midnight rollover with a fake clock).

## Commands
- `npm install`, then `npx playwright install chromium` (only needed once, for e2e and assets)
- `npm run dev`: local dev server at http://localhost:5190/pleat/
- `npm test`: unit tests, including proof that every puzzle is solvable at exactly par (about 70s)
- `npm run test:tz`: calendar tests under several time zones
- `npm run build`: type-check plus production build to `dist/`. `npm run preview` serves it at http://localhost:4190/pleat/
- `npm run e2e`: Playwright against the preview build (it starts the server itself). `BASE_URL=https://davidseeker507.github.io/pleat/ npm run e2e` tests the live site.
- `npm run generate -- 1460`: extend the puzzle list to 1460 days (existing days are kept)
- `npm run assets`: regenerate the social image and icons
- `npm run media`: record the launch clip, GIFs, screenshots and store images into `launch/media/` from the live site, and check the link-preview tags (needs ffmpeg)
- `npm run build:itch`: build with relative paths and zip it to `launch/itch/pleat-itch.zip` for itch.io

## Deploy
Push to `main`. The workflow runs the unit tests, builds, and publishes to Pages.
Watch it with `gh run watch`. Pages source is set to "GitHub Actions" (already done via `gh api`).

## Visitor stats
GoatCounter (`pleat.goatcounter.com`, script tag in `index.html`). No cookies and no personal data are collected. Events: `solve-Nstar`, `give-up`, `share`, `tutorial-done`, `tutorial-skip-N` (archive games are prefixed `archive-`). Shared links carry `?ref=share`, which shows up as the referrer "share". e2e tests and media recordings block the script. See LAUNCH.md for the launch checklist.

## Rules
- Never change existing lines of `puzzles.json`: players' saved games and shares refer to them by number.
- Don't change the generator or the fold rules without regenerating, unless you accept that fallback puzzles change. The test "generator reproduces the stored list" guards this.
- No secrets live in this repo. None are needed.
