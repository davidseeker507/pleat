import { expect, type Page } from '@playwright/test';
import data from '../src/data/puzzles.json' with { type: 'json' };
import { parseMoves, type Move } from '../src/engine/fold';

export const lines = data as string[];

export function solutionFor(id: number): Move[] {
  return parseMoves(lines[id - 1].split('|')[5]);
}

/** Skip the first-visit tutorial (only seeds storage if nothing is saved yet). */
export async function skipTutorial(page: Page) {
  await page.addInitScript(() => {
    if (!localStorage.getItem('pleat:v1')) {
      localStorage.setItem('pleat:v1', JSON.stringify({ v: 1, games: {}, tutorialDone: true, theme: null }));
    }
  });
}

export const currentId = (page: Page) => page.evaluate(() => (window as any).__pleat.id as number);
export const folds = (page: Page) => page.evaluate(() => (window as any).__pleat.folds as number);

/** Fold with the keyboard: focus the square to fold from, then Shift+arrow. */
export async function keyFold(page: Page, m: Move, root = '#stage') {
  let x = 0;
  let y = 0;
  let key: string;
  if (m.axis === 'v') {
    x = m.dir === 1 ? m.k - 1 : m.k;
    key = m.dir === 1 ? 'ArrowRight' : 'ArrowLeft';
  } else {
    y = m.dir === 1 ? m.k - 1 : m.k;
    key = m.dir === 1 ? 'ArrowDown' : 'ArrowUp';
  }
  const before = await page.locator(`${root} .front .cell`).count();
  await page.locator(`${root} .front .cell[data-x="${x}"][data-y="${y}"]`).focus();
  await page.keyboard.press(`Shift+${key}`);
  await expect(page.locator(`${root} .front .cell`)).not.toHaveCount(before);
  await expect(page.locator(`${root} .flap`)).toHaveCount(0);
}

/** Fold by dragging with the mouse/finger from the square in the move's direction. */
export async function dragFold(page: Page, m: Move, root = '#stage') {
  const x = m.axis === 'v' ? (m.dir === 1 ? m.k - 1 : m.k) : 0;
  const y = m.axis === 'h' ? (m.dir === 1 ? m.k - 1 : m.k) : 0;
  const before = await page.locator(`${root} .front .cell`).count();
  const box = (await page.locator(`${root} .front .cell[data-x="${x}"][data-y="${y}"]`).boundingBox())!;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const dist = box.width * 2.2;
  const [dx, dy] = m.axis === 'v' ? [m.dir * dist, 0] : [0, m.dir * dist];
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + dx / 2, cy + dy / 2, { steps: 6 });
  await page.mouse.move(cx + dx, cy + dy, { steps: 6 });
  await page.mouse.up();
  await expect(page.locator(`${root} .front .cell`)).not.toHaveCount(before);
  await expect(page.locator(`${root} .flap`)).toHaveCount(0);
}
