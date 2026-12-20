import test from 'node:test';
import assert from 'node:assert/strict';
import {
  closeEventWithoutReview,
  createUrgeEvent,
  finishEvent,
  reviewMessage,
  screenAfterBodySupport,
  screenAfterCheckin,
  startTimer,
} from '../src/lib/flow.js';
import { DEFAULT_SETTINGS, TEXT } from '../src/constants.js';

test('体調の項目にチェックがあれば、フェーズに関係なく S5 が先', () => {
  assert.equal(screenAfterCheckin({ bodySigns: ['手の震え'], phase: 'A' }), 'S5');
  assert.equal(screenAfterCheckin({ bodySigns: ['けいれん'], phase: 'B' }), 'S5');
  assert.equal(screenAfterCheckin({ bodySigns: ['動悸', '吐き気'], phase: 'B' }), 'S5');
});

test('体調の項目なし:フェーズAは S4 へ直行、フェーズBは S3', () => {
  assert.equal(screenAfterCheckin({ bodySigns: [], phase: 'A' }), 'S4');
  assert.equal(screenAfterCheckin({ bodySigns: [], phase: 'B' }), 'S3');
});

test('S5 のあと:フェーズAは S4、フェーズBは S3', () => {
  assert.equal(screenAfterBodySupport('A'), 'S4');
  assert.equal(screenAfterBodySupport('B'), 'S3');
});

test('createUrgeEvent:フェーズAは timerMinutes 0、フェーズBは設定の分数', () => {
  const now = Date.parse('2026-12-20T12:00:00Z');
  const base = { id: 'x', now, intensityBefore: 7, tags: ['疲れた'], bodySigns: [] };
  const a = createUrgeEvent({ ...base, settings: { ...DEFAULT_SETTINGS, currentPhase: 'A' } });
  assert.equal(a.phase, 'A');
  assert.equal(a.timerMinutes, 0);
  assert.equal(a.timerCompleted, false);
  assert.equal(a.startedAt, '2026-12-20T12:00:00.000Z');
  const b = createUrgeEvent({ ...base, settings: { ...DEFAULT_SETTINGS, currentPhase: 'B', timerMinutes: 20 } });
  assert.equal(b.phase, 'B');
  assert.equal(b.timerMinutes, 20);
});

test('強さは 0〜10 の整数にそろえる', () => {
  const ev = createUrgeEvent({ id: 'x', now: 0, intensityBefore: 12, tags: [], bodySigns: [], settings: DEFAULT_SETTINGS });
  assert.equal(ev.intensityBefore, 10);
  const done = finishEvent(ev, { now: 1000, intensityAfter: -3, outcome: 'not_drank', note: '  ' });
  assert.equal(done.intensityAfter, 0);
  assert.equal('note' in done, false);
});

test('startTimer は timerStartedAt を入れ、startedAt は変えない', () => {
  const ev = { id: 'x', startedAt: '2026-12-20T12:00:00.000Z', timerMinutes: 15 };
  const started = startTimer(ev, Date.parse('2026-12-20T12:01:30Z'));
  assert.equal(started.startedAt, '2026-12-20T12:00:00.000Z');
  assert.equal(started.timerStartedAt, '2026-12-20T12:01:30.000Z');
  // 開き直して2回目に呼ばれても、開始時刻は変わらない
  assert.equal(startTimer(started, Date.parse('2026-12-20T12:09:00Z')).timerStartedAt, '2026-12-20T12:01:30.000Z');
});

test('createUrgeEvent:startedAt は「飲みたい」を押した時刻', () => {
  const ev = createUrgeEvent({
    id: 'x', urgeAt: Date.parse('2026-12-20T12:00:00Z'), now: Date.parse('2026-12-20T12:00:40Z'),
    intensityBefore: 6, tags: [], bodySigns: [], settings: { ...DEFAULT_SETTINGS, currentPhase: 'B' },
  });
  assert.equal(ev.startedAt, '2026-12-20T12:00:00.000Z');
  assert.equal(ev.timerStartedAt, undefined);
});

test('finishEvent / closeEventWithoutReview', () => {
  const ev = { id: 'x', startedAt: '2026-12-20T12:00:00.000Z', timerCompleted: true };
  const done = finishEvent(ev, { now: Date.parse('2026-12-20T12:20:00Z'), intensityAfter: 3, outcome: 'drank', note: ' ひとこと ' });
  assert.equal(done.endedAt, '2026-12-20T12:20:00.000Z');
  assert.equal(done.outcome, 'drank');
  assert.equal(done.note, 'ひとこと');
  const closed = closeEventWithoutReview(ev, Date.parse('2026-12-20T12:05:00Z'));
  assert.equal(closed.timerCompleted, false);
  assert.equal(closed.outcome, undefined);
});

test('振り返りの文言', () => {
  assert.equal(reviewMessage('not_drank'), TEXT.reviewNotDrank);
  assert.equal(reviewMessage('drank'), TEXT.reviewDrank);
  assert.equal(reviewMessage('undecided'), TEXT.reviewUndecided);
});
