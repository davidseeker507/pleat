/**
 * Pre-generates the daily puzzles into src/data/puzzles.json.
 * Usage: npm run generate [count]   (default 1095 = 3 years)
 *
 * Existing entries are kept as they are, so regenerating never changes a puzzle
 * that players may already have seen. Only missing days are appended.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { weekdayOfPuzzle } from '../src/daily';
import { encodePuzzle, generatePuzzle } from '../src/engine/generate';

const file = new URL('../src/data/puzzles.json', import.meta.url);
const count = Number(process.argv[2] ?? 1095);
const existing: string[] = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [];

const out = existing.slice(0, count);
const t0 = Date.now();
for (let id = out.length + 1; id <= count; id++) {
  out.push(encodePuzzle(generatePuzzle(id, weekdayOfPuzzle(id))));
  if (id % 100 === 0) console.log(`  ${id}/${count}  (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
}
writeFileSync(file, JSON.stringify(out, null, 0).replace(/","/g, '",\n"') + '\n');
console.log(`wrote ${out.length} puzzles (${existing.length} kept) in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
