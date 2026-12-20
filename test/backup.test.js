import test from 'node:test';
import assert from 'node:assert/strict';
import { dailyLogsCsv, makeBackup, toCsv, urgeEventsCsv, validateBackup } from '../src/lib/backup.js';

const settings = { goal: 'reduce', reasons: ['朝すっきり'], timerMinutes: 15, currentPhase: 'B', disclaimerAcceptedAt: '2026-12-01T00:00:00.000Z' };
const event = {
  id: 'a', startedAt: '2026-12-20T12:00:00.000Z', intensityBefore: 7, tags: ['疲れた', 'ひとり'], bodySigns: [],
  phase: 'B', timerMinutes: 15, timerStartedAt: '2026-12-20T12:00:30.000Z', timerCompleted: true, endedAt: '2026-12-20T12:16:00.000Z', intensityAfter: 3, outcome: 'not_drank', note: 'お茶,飲んだ "よし"',
};
const log = { date: '2026-12-20', drank: true, drinks: [{ kind: 'ビール', ml: 350, abv: 5 }], pureAlcoholG: 14 };

test('書き出したものはそのまま読み込める', () => {
  const backup = JSON.parse(JSON.stringify(makeBackup({ settings, urgeEvents: [event], dailyLogs: [log] })));
  const r = validateBackup(backup);
  assert.equal(r.ok, true);
  assert.deepEqual(r.data.settings, settings);
  assert.deepEqual(r.data.urgeEvents, [event]);
  assert.deepEqual(r.data.dailyLogs, [log]);
});

test('不正な JSON ははじく', () => {
  const good = makeBackup({ settings, urgeEvents: [event], dailyLogs: [log] });
  assert.equal(validateBackup(null).ok, false);
  assert.equal(validateBackup([]).ok, false);
  assert.equal(validateBackup({ ...good, app: 'other' }).ok, false);
  assert.equal(validateBackup({ ...good, version: 2 }).ok, false);
  assert.equal(validateBackup({ ...good, settings: { ...settings, currentPhase: 'C' } }).ok, false);
  assert.equal(validateBackup({ ...good, settings: { ...settings, reasons: ['1', '2', '3', '4'] } }).ok, false);
  assert.equal(validateBackup({ ...good, urgeEvents: [{ ...event, intensityBefore: 11 }] }).ok, false);
  assert.equal(validateBackup({ ...good, urgeEvents: [{ ...event, outcome: 'maybe' }] }).ok, false);
  assert.equal(validateBackup({ ...good, urgeEvents: [{ ...event, timerStartedAt: 'きのう' }] }).ok, false);
  assert.equal(validateBackup({ ...good, urgeEvents: [event, event] }).ok, false);
  assert.equal(validateBackup({ ...good, dailyLogs: [{ ...log, date: '2026-13-01' }] }).ok, false);
  assert.equal(validateBackup({ ...good, dailyLogs: [{ ...log, drinks: [{ kind: 'x', ml: 'a', abv: 5 }] }] }).ok, false);
  const r = validateBackup({ ...good, urgeEvents: 'x' });
  assert.ok(r.errors.includes('urgeEvents がありません'));
});

test('知らない項目は捨て、純アルコール量は計算し直す', () => {
  const r = validateBackup(makeBackup({
    settings: { ...settings, extra: 1 },
    urgeEvents: [{ ...event, evil: '<script>' }],
    dailyLogs: [{ ...log, pureAlcoholG: 999 }],
  }));
  assert.equal(r.ok, true);
  assert.equal('extra' in r.data.settings, false);
  assert.equal('evil' in r.data.urgeEvents[0], false);
  assert.equal(r.data.dailyLogs[0].pureAlcoholG, 14);
});

test('CSV:カンマ・引用符・改行をエスケープする', () => {
  assert.equal(toCsv(['a', 'b'], [['x,y', 'say "hi"'], ['line\nbreak', undefined]]), 'a,b\r\n"x,y","say ""hi"""\r\n"line\nbreak",\r\n');
  const ev = urgeEventsCsv([event]).split('\r\n');
  assert.equal(ev[0], 'id,startedAt,intensityBefore,tags,bodySigns,phase,timerMinutes,timerStartedAt,timerCompleted,endedAt,intensityAfter,outcome,note');
  assert.equal(ev[1], 'a,2026-12-20T12:00:00.000Z,7,疲れた|ひとり,,B,15,2026-12-20T12:00:30.000Z,true,2026-12-20T12:16:00.000Z,3,not_drank,"お茶,飲んだ ""よし"""');
  const dl = dailyLogsCsv([log]).split('\r\n');
  assert.equal(dl[1], '2026-12-20,true,ビール 350ml 5%,14,');
});
