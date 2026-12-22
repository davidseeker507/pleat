import { starsFor, type GameRecord } from './store';

export const SITE_URL = 'https://davidseeker507.github.io/pleat/';

/**
 * Spoiler-free share text. One square per fold: 🟩 within par, 🟨 extra, 💡 per hint.
 * Nothing about which creases were used.
 */
export function shareText(id: number, par: number, rec: GameRecord, opts: { archive: boolean; streak: number }): string {
  const head = `Pleat #${id}${opts.archive ? ' (archive)' : ''}`;
  if (!rec.solved) {
    return `${head} 🏳️\nThe paper won today.\n${SITE_URL}`;
  }
  const stars = starsFor(rec, par);
  const starLine = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
  const squares = '🟩'.repeat(Math.min(rec.folds, par)) + '🟨'.repeat(Math.max(0, Math.min(rec.folds - par, 12)));
  const lines = [
    `${head} ${starLine}`,
    `${squares}${rec.folds - par > 12 ? '…' : ''}${'💡'.repeat(rec.hints)}`,
    `${rec.folds} fold${rec.folds === 1 ? '' : 's'} · par ${par}`,
  ];
  if (!opts.archive && opts.streak > 1) lines.push(`🔥 ${opts.streak}-day streak`);
  lines.push(SITE_URL);
  return lines.join('\n');
}
