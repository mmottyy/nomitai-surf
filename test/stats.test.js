import test from 'node:test';
import assert from 'node:assert/strict';
import { countNotDrankThisWeek, formatDrop, formatRate, phaseComparison, summarizeEvents, weeklySummary } from '../src/lib/stats.js';

// TZ=Asia/Tokyo で実行する。2026-12-21 は月曜。
const at = (local) => new Date(local).toISOString(); // 'YYYY-MM-DDTHH:mm' はローカル時刻として解釈される
const ev = (local, before, after, outcome, phase = 'B') => ({
  id: local, startedAt: at(local), intensityBefore: before, intensityAfter: after, outcome, phase,
  tags: [], bodySigns: [], timerMinutes: phase === 'B' ? 15 : 0, timerCompleted: true,
});

const events = [
  ev('2026-12-14T21:00', 8, 4, 'not_drank', 'A'), // 前の週
  ev('2026-12-21T00:30', 8, 3, 'not_drank'), // 月曜の深夜 → 今週
  ev('2026-12-23T20:00', 6, 5, 'drank'),
  ev('2026-12-27T23:59', 9, 6, 'undecided', 'A'), // 日曜 → 今週
  { ...ev('2026-12-26T19:00', 7, undefined, undefined), intensityAfter: undefined, outcome: undefined }, // 振り返りなし
];
const logs = [
  { date: '2026-12-20', drank: true, drinks: [], pureAlcoholG: 20 }, // 日曜 → 前の週
  { date: '2026-12-21', drank: false, drinks: [], pureAlcoholG: 0 },
  { date: '2026-12-22', drank: true, drinks: [], pureAlcoholG: 14 },
  { date: '2026-12-26', drank: true, drinks: [], pureAlcoholG: 19.6 },
];

test('summarizeEvents:下がり幅は振り返りで強さをつけた記録だけ、割合は結果をつけた記録だけ', () => {
  const s = summarizeEvents(events.slice(1));
  assert.equal(s.count, 4);
  assert.equal(s.reviewedCount, 3);
  // (8-3 + 6-5 + 9-6) / 3 = 3
  assert.equal(s.avgDrop, 3);
  // not_drank 1 / 結果あり 3
  assert.equal(s.notDrankRate, 1 / 3);
  assert.deepEqual(summarizeEvents([]), { count: 0, reviewedCount: 0, outcomeCount: 0, avgDrop: null, notDrankRate: null });
});

test('weeklySummary:月曜始まりで週を分ける', () => {
  const weeks = weeklySummary(events, logs, { now: new Date('2026-12-24T12:00'), weeks: 3 });
  assert.deepEqual(weeks.map((w) => w.weekStart), ['2026-12-07', '2026-12-14', '2026-12-21']);
  const [w0, w1, w2] = weeks;
  assert.equal(w0.urgeCount, 0);
  assert.equal(w0.avgDrop, null);
  assert.equal(w0.notDrankRate, null);
  assert.equal(w1.urgeCount, 1);
  assert.equal(w1.avgDrop, 4);
  assert.equal(w1.notDrankRate, 1);
  assert.equal(w1.drinkingDays, 1);
  assert.equal(w1.pureAlcoholG, 20);
  assert.equal(w2.urgeCount, 4);
  assert.equal(w2.avgDrop, 3);
  assert.equal(w2.notDrankRate, 1 / 3);
  assert.equal(w2.drinkingDays, 2);
  assert.equal(w2.loggedDays, 3);
  assert.equal(w2.pureAlcoholG, 33.6);
});

test('下がり幅は小数1桁、強さが上がった週はマイナス', () => {
  const s = summarizeEvents([ev('2026-12-21T10:00', 5, 6, 'drank'), ev('2026-12-21T11:00', 5, 5, 'drank'), ev('2026-12-21T12:00', 5, 5, 'drank')]);
  assert.equal(s.avgDrop, -0.3);
  assert.equal(formatDrop(s.avgDrop), '+0.3');
  assert.equal(formatDrop(3), '−3');
  assert.equal(formatDrop(0), '±0');
  assert.equal(formatDrop(null), '—');
});

test('フェーズ別の比較', () => {
  const p = phaseComparison(events);
  assert.equal(p.A.count, 2);
  assert.equal(p.A.avgDrop, 3.5); // (4 + 3) / 2
  assert.equal(p.A.notDrankRate, 0.5);
  assert.equal(p.B.count, 3);
  assert.equal(p.B.avgDrop, 3); // (5 + 1) / 2
  assert.equal(p.B.notDrankRate, 0.5);
  assert.equal(formatRate(p.B.notDrankRate), '50%');
  assert.equal(formatRate(null), '—');
});

test('ホームの「今週、飲まずに済んだ回数」', () => {
  assert.equal(countNotDrankThisWeek(events, new Date('2026-12-27T23:00')), 1);
  assert.equal(countNotDrankThisWeek(events, new Date('2026-12-20T23:00')), 1);
  assert.equal(countNotDrankThisWeek(events, new Date('2026-12-28T09:00')), 0);
});
