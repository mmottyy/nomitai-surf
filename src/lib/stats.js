// 集計。画面に依存しない純粋な関数だけを置く。
import { addDays, isoToLocalDate, toLocalDate, weekStartOf } from './date.js';
import { round1 } from './alcohol.js';

/** 今週(月曜始まり)に「飲まなかった」で振り返った回数 */
export function countNotDrankThisWeek(events, now = new Date()) {
  const week = weekStartOf(toLocalDate(now));
  return events.filter((e) => e.outcome === 'not_drank' && weekStartOf(isoToLocalDate(e.startedAt)) === week).length;
}

/**
 * 衝動の記録のまとめ。
 * - count: 回数
 * - avgDrop: 強さの平均の下がり幅(振り返りで強さをつけた記録だけで、前の平均 − 後の平均)。なければ null
 * - notDrankRate: 飲まずに済んだ割合(結果をつけた記録のうち「飲まなかった」の割合、0〜1)。なければ null
 */
export function summarizeEvents(events) {
  const withAfter = events.filter((e) => typeof e.intensityAfter === 'number');
  const withOutcome = events.filter((e) => e.outcome);
  const avgDrop = withAfter.length
    ? round1(withAfter.reduce((s, e) => s + (e.intensityBefore - e.intensityAfter), 0) / withAfter.length)
    : null;
  const notDrankRate = withOutcome.length
    ? withOutcome.filter((e) => e.outcome === 'not_drank').length / withOutcome.length
    : null;
  return { count: events.length, reviewedCount: withAfter.length, outcomeCount: withOutcome.length, avgDrop, notDrankRate };
}

/**
 * 週(月曜始まり)ごとの集計。古い週から新しい週の順に、今週を含めて weeks 週分を返す。
 */
export function weeklySummary(events, logs, { now = new Date(), weeks = 8 } = {}) {
  const current = weekStartOf(toLocalDate(now));
  const starts = Array.from({ length: weeks }, (_, i) => addDays(current, -7 * (weeks - 1 - i)));
  return starts.map((weekStart) => {
    const evs = events.filter((e) => weekStartOf(isoToLocalDate(e.startedAt)) === weekStart);
    const ls = logs.filter((l) => weekStartOf(l.date) === weekStart);
    const sum = summarizeEvents(evs);
    return {
      weekStart,
      urgeCount: sum.count,
      avgDrop: sum.avgDrop,
      notDrankRate: sum.notDrankRate,
      drinkingDays: ls.filter((l) => l.drank).length,
      loggedDays: ls.length,
      pureAlcoholG: round1(ls.reduce((s, l) => s + (Number(l.pureAlcoholG) || 0), 0)),
    };
  });
}

/** フェーズA/Bの比較 */
export function phaseComparison(events) {
  return {
    A: summarizeEvents(events.filter((e) => e.phase === 'A')),
    B: summarizeEvents(events.filter((e) => e.phase === 'B')),
  };
}

export function formatRate(rate) {
  return rate === null ? '—' : `${Math.round(rate * 100)}%`;
}
export function formatDrop(drop) {
  return drop === null ? '—' : `${drop > 0 ? '−' : drop < 0 ? '+' : '±'}${Math.abs(drop)}`;
}
