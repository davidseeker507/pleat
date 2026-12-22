import { starsFor, type GameRecord } from './store';

export const SITE_URL = 'https://davidseeker507.github.io/pleat/';
/** Link used in share messages. ?ref=share lets the visitor stats count people arriving from shared results. */
export const SHARE_URL = `${SITE_URL}?ref=share`;
export const PLAY_LINE = `Play today's puzzle: ${SHARE_URL}`;

/**
 * Spoiler-free share text. One square per fold: 🟩 within par, 🟨 extra, 💡 per hint.
 * Nothing about which creases were used.
 */
export function shareText(id: number, par: number, rec: GameRecord, opts: { archive: boolean; streak: number }): string {
  const head = `Pleat #${id}${opts.archive ? ' (archive)' : ''}`;
  if (!rec.solved) {
    return `${head} 🏳️\nThe paper won today.\n${PLAY_LINE}`;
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
  lines.push(PLAY_LINE);
  return lines.join('\n');
}
