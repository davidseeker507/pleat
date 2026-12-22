import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';
import { TUTORIAL } from '../src/tutorial';
import { solve } from '../src/engine/solver';
import { currentId, dragFold, folds, keyFold, skipTutorial, solutionFor } from './helpers';

test('first visit runs the interactive tutorial', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./');
  await expect(page.getByRole('dialog', { name: 'How to fold' })).toBeVisible();
  // lesson 1 by dragging, lessons 2 and 3 by keyboard
  for (const [i, step] of TUTORIAL.entries()) {
    const sol = solve(step.sheet, step.target)!;
    for (const m of sol) {
      if (i === 0) await dragFold(page, m, '#tut-stage');
      else await keyFold(page, m, '#tut-stage');
    }
    await expect(page.locator('#tut-status')).toHaveText('Nice!');
    if (i < TUTORIAL.length - 1) await expect(page.locator('.dots span.on')).toHaveCount(i + 2);
  }
  await page.getByRole('button', { name: "Fold today's sheet" }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.reload();
  await expect(page.getByRole('dialog')).toBeHidden(); // remembered
  expect(errors).toEqual([]);
});

test("solve today's puzzle, share, and keep stats", async ({ page, context, browserName }) => {
  await skipTutorial(page);
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('./');
  const id = await currentId(page);
  const sol = solutionFor(id);
  await expect(page.locator('#par')).toHaveText(String(sol.length));
  for (const m of sol) await keyFold(page, m);
  const results = page.getByRole('dialog', { name: 'Perfect pleat!' });
  await expect(results).toBeVisible();
  await expect(results.locator('.share-preview')).toContainText(`Pleat #${id} ⭐⭐⭐`);
  await expect(results.locator('.share-preview')).toContainText("Play today's puzzle: https://davidseeker507.github.io/pleat/?ref=share");
  await expect(results.locator('.share-preview')).not.toContainText(/[vh]\d[+-]/);
  await expect(results.locator('[data-countdown]')).toHaveText(/^\d\d:\d\d:\d\d$/);
  await results.getByRole('button', { name: 'Share result' }).click();
  await expect(page.locator('#toast')).toContainText('Copied');
  await expect(page.locator('#toast')).toBeVisible();
  // must be painted above the modal results dialog, not hidden behind it
  const box = (await page.locator('#toast').boundingBox())!;
  const topId = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('#toast')?.id, [box.x + box.width / 2, box.y + box.height / 2]);
  expect(topId).toBe('toast');
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  expect(clip).toContain(`Pleat #${id}`);

  // persisted across reloads, with stats
  await page.reload();
  await expect(page.getByRole('dialog', { name: 'Perfect pleat!' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#btn-results')).toBeVisible();
  await expect(page.locator('.controls')).toBeHidden();
  await expect(page.getByRole('button', { name: /Give up/ })).toBeHidden();
  await page.getByRole('button', { name: 'Statistics' }).click();
  const stats = page.getByRole('dialog', { name: 'Statistics' });
  await expect(stats.locator('dd').nth(0)).toHaveText('1');
  await expect(stats.locator('dd').nth(2)).toHaveText('1');
});

test('drag to fold, undo, restart, hint, and mismatch feedback', async ({ page }) => {
  await skipTutorial(page);
  await page.goto('./');
  const id = await currentId(page);
  const sol = solutionFor(id);
  await dragFold(page, sol[0]);
  expect(await folds(page)).toBe(1);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('#stage .flap')).toHaveCount(0);
  expect(await folds(page)).toBe(1); // undo doesn't refund folds
  await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled();

  // a dragged fold that isn't possible shakes and explains
  const lastCol = (await page.locator('#stage .front .cell[data-y="0"]').count()) - 1;
  const box = (await page.locator(`#stage .front .cell[data-x="${lastCol}"][data-y="0"]`).boundingBox())!;
  await page.mouse.move(box.x + 10, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(box.x + 120, box.y + 10, { steps: 5 });
  await page.mouse.up();
  await expect(page.locator('#status')).toContainText('Nothing to fold');

  await page.getByRole('button', { name: 'Hint' }).click();
  await expect(page.locator('#stage .hand')).toHaveCount(1);
  await expect(page.locator('#status')).toContainText('Hint: fold');
  await page.getByRole('button', { name: 'Flip' }).click();
  await expect(page.getByRole('button', { name: 'Flip' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#status')).toContainText('underside');
  await page.getByRole('button', { name: 'Flip' }).click();
});

test('give up replays the solution and scores zero', async ({ page }) => {
  await skipTutorial(page);
  await page.goto('./');
  await page.getByRole('button', { name: /Give up/ }).click();
  await page.getByRole('button', { name: /Tap again/ }).click();
  const dlg = page.getByRole('dialog', { name: 'Unfolded' });
  await expect(dlg).toBeVisible({ timeout: 15_000 });
  await expect(dlg.locator('.share-preview')).toContainText('🏳️');
});

test('archive plays an old puzzle without touching the streak', async ({ page }) => {
  await skipTutorial(page);
  await page.goto('./');
  const today = await currentId(page);
  await page.getByRole('button', { name: 'Past puzzles' }).click();
  const list = page.getByRole('dialog', { name: 'Past puzzles' });
  await list.getByRole('button').filter({ hasText: `No. ${today - 1} ·` }).click();
  expect(await currentId(page)).toBe(today - 1);
  await expect(page.locator('#archive-note')).toBeVisible();
  for (const m of solutionFor(today - 1)) await keyFold(page, m);
  const dlg = page.getByRole('dialog', { name: 'Perfect pleat!' });
  await expect(dlg.locator('.share-preview')).toContainText('(archive)');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Statistics' }).click();
  await expect(page.getByRole('dialog', { name: 'Statistics' }).locator('dd').nth(0)).toHaveText('0');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Back to today' }).click();
  expect(await currentId(page)).toBe(today);
});

test('dark mode toggle is remembered', async ({ page }) => {
  await skipTutorial(page);
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

for (const theme of ['light', 'dark'] as const) {
  test(`no accessibility violations (${theme})`, async ({ page }) => {
    await skipTutorial(page);
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
    await page.goto('./');
    const scan = async () => {
      const r = await new AxeBuilder({ page }).analyze();
      return r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`);
    };
    expect(await scan()).toEqual([]);
    await page.getByRole('button', { name: 'How to play' }).click();
    expect(await scan()).toEqual([]);
    await page.getByRole('button', { name: 'Play the tutorial' }).click();
    expect(await scan()).toEqual([]);
  });
}

test.describe('midnight switch-over', () => {
  for (const tz of ['America/Los_Angeles', 'Asia/Tokyo', 'UTC']) {
    test.describe(tz, () => {
      test.use({ timezoneId: tz });
      test(`moves to the next puzzle at local midnight in ${tz}`, async ({ page }) => {
        await skipTutorial(page);
        // 23:59:50 local time on 4 Jan 2027 in the browser's zone
        const offsetMin = { 'America/Los_Angeles': -480, 'Asia/Tokyo': 540, UTC: 0 }[tz]!;
        const t = Date.UTC(2027, 0, 4, 23, 59, 50) - offsetMin * 60_000;
        await page.clock.install({ time: t });
        await page.goto('./');
        await expect(page.locator('#puzzle-title')).toContainText('No. 35 · Mon, Jan 4, 2027');
        await page.clock.runFor(15_000);
        await expect(page.locator('#puzzle-title')).toContainText('No. 36 · Tue, Jan 5, 2027');
        await expect(page.locator('#toast')).toContainText('A fresh sheet');
      });
    });
  }

  test('a game in progress is not yanked away at midnight', async ({ page }) => {
    await skipTutorial(page);
    await page.clock.install({ time: new Date(2027, 0, 4, 23, 59, 40) });
    await page.goto('./');
    const id = await currentId(page);
    await keyFold(page, solutionFor(id)[0]);
    await page.clock.runFor(25_000);
    await expect(page.locator('#toast')).toContainText('is ready');
    expect(await currentId(page)).toBe(id);
    await page.locator('#toast').getByRole('button', { name: 'Play it' }).click();
    expect(await currentId(page)).toBe(id + 1);
  });
});
