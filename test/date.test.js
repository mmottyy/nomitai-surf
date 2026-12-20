import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, isValidLocalDate, isoToLocalDate, toLocalDate, weekStartOf } from '../src/lib/date.js';

test('toLocalDate は端末のローカル日付を返す', () => {
  assert.equal(toLocalDate(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
  // TZ=Asia/Tokyo:UTC 15:30 は翌日 0:30
  assert.equal(isoToLocalDate('2026-01-05T15:30:00.000Z'), '2026-01-06');
});

test('weekStartOf は月曜始まり', () => {
  assert.equal(weekStartOf('2026-12-21'), '2026-12-21'); // 月
  assert.equal(weekStartOf('2026-12-23'), '2026-12-21'); // 水
  assert.equal(weekStartOf('2026-12-27'), '2026-12-21'); // 日
  assert.equal(weekStartOf('2026-12-28'), '2026-12-28'); // 次の月
  assert.equal(weekStartOf('2027-01-01'), '2026-12-28'); // 年またぎ
});

test('addDays / isValidLocalDate', () => {
  assert.equal(addDays('2026-02-28', 1), '2026-03-01');
  assert.equal(isValidLocalDate('2026-02-29'), false);
  assert.equal(isValidLocalDate('2028-02-29'), true);
  assert.equal(isValidLocalDate('2026/01/01'), false);
});
