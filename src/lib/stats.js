// 集計。画面に依存しない純粋な関数だけを置く。
import { isoToLocalDate, toLocalDate, weekStartOf } from './date.js';

/** 今週(月曜始まり)に「飲まなかった」で振り返った回数 */
export function countNotDrankThisWeek(events, now = new Date()) {
  const week = weekStartOf(toLocalDate(now));
  return events.filter((e) => e.outcome === 'not_drank' && weekStartOf(isoToLocalDate(e.startedAt)) === week).length;
}
