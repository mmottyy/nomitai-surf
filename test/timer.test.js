import test from 'node:test';
import assert from 'node:assert/strict';
import { formatRemaining, isTimerOver, remainingMs, resolveResume, timerEndsAt } from '../src/lib/timer.js';

const start = Date.parse('2026-12-20T12:00:00Z');
const ev = { id: 'e1', startedAt: new Date(start).toISOString(), timerMinutes: 15, phase: 'B', timerCompleted: false };

test('残り時間は startedAt + timerMinutes から計算する', () => {
  assert.equal(timerEndsAt(ev), start + 15 * 60_000);
  assert.equal(remainingMs(ev, start), 15 * 60_000);
  assert.equal(remainingMs(ev, start + 61_000), 14 * 60_000 - 1000);
  assert.equal(remainingMs(ev, start + 20 * 60_000), 0); // 負にならない
  assert.equal(isTimerOver(ev, start + 15 * 60_000), true);
  assert.equal(isTimerOver(ev, start + 15 * 60_000 - 1), false);
});

test('画面ロックなどで時間が飛んでも、現在時刻からそのまま正しく出る', () => {
  // 5分ロックされていた → 戻ってきたときの残り10分
  assert.equal(formatRemaining(remainingMs(ev, start + 5 * 60_000)), '10:00');
});

test('formatRemaining', () => {
  assert.equal(formatRemaining(15 * 60_000), '15:00');
  assert.equal(formatRemaining(59_001), '1:00');
  assert.equal(formatRemaining(200), '0:01');
  assert.equal(formatRemaining(0), '0:00');
  assert.equal(formatRemaining(-5), '0:00');
});

test('開き直したとき:時間内ならタイマーの続き(ステップも)から', () => {
  const r = resolveResume({ eventId: 'e1', screen: 'S3', step: 2 }, ev, start + 7 * 60_000);
  assert.deepEqual(r, { screen: 'S3', step: 2, timerDone: false, timerJustCompleted: false });
  assert.equal(formatRemaining(remainingMs(ev, start + 7 * 60_000)), '8:00');
});

test('開き直したとき:閉じている間に時間が来ていたら、振り返り(時間になった扱い)へ', () => {
  const r = resolveResume({ eventId: 'e1', screen: 'S3', step: 1 }, ev, start + 40 * 60_000);
  assert.deepEqual(r, { screen: 'S4', step: 0, timerDone: true, timerJustCompleted: true });
  const r2 = resolveResume({ eventId: 'e1', screen: 'S3' }, { ...ev, timerCompleted: true }, start + 40 * 60_000);
  assert.equal(r2.timerJustCompleted, false);
});

test('開き直したとき:S5・S4 の途中ならその画面から、終わっていればホーム', () => {
  assert.equal(resolveResume({ eventId: 'e1', screen: 'S5' }, ev, start).screen, 'S5');
  assert.deepEqual(resolveResume({ eventId: 'e1', screen: 'S4', timerDone: true }, ev, start), {
    screen: 'S4', step: 0, timerDone: true, timerJustCompleted: false,
  });
  assert.equal(resolveResume({ eventId: 'e1', screen: 'S3' }, { ...ev, endedAt: '2026-12-20T12:16:00Z' }, start), null);
  assert.equal(resolveResume(null, ev, start), null);
  assert.equal(resolveResume({ eventId: 'e1', screen: 'S3' }, undefined, start), null);
});
