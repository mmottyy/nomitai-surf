// 衝動の記録(UrgeEvent)の流れ。画面の分岐はここで決める。
import { TEXT } from '../constants.js';

/**
 * チェックインのあとに出す画面。
 * 体調の項目に1つでもチェックがあれば、フェーズに関係なく必ず S5(体調サポート)を先に出す。
 */
export function screenAfterCheckin({ bodySigns, phase }) {
  if (Array.isArray(bodySigns) && bodySigns.length > 0) return 'S5';
  return phase === 'B' ? 'S3' : 'S4';
}

/** S5 で「読んだ。タイマーへ進む」を押したあとの画面(フェーズAはタイマーを出さない) */
export function screenAfterBodySupport(phase) {
  return phase === 'B' ? 'S3' : 'S4';
}

/**
 * チェックインの内容から UrgeEvent を作る。フェーズAはタイマーを使わないので timerMinutes は 0。
 * startedAt は「飲みたい」を押した時刻(urgeAt)。渡されなければ now。
 */
export function createUrgeEvent({ id, now, urgeAt, intensityBefore, tags, bodySigns, settings }) {
  const phase = settings.currentPhase === 'B' ? 'B' : 'A';
  return {
    id,
    startedAt: new Date(urgeAt ?? now).toISOString(),
    intensityBefore: clampIntensity(intensityBefore),
    tags: [...tags],
    bodySigns: [...bodySigns],
    phase,
    timerMinutes: phase === 'B' ? settings.timerMinutes : 0,
    timerCompleted: false,
  };
}

/**
 * タイマーを始める。開始時刻は timerStartedAt に入れ、startedAt(「飲みたい」を押した時刻)は変えない。
 * すでに始まっていれば何もしない(開き直したときに残り時間が戻らないように)。
 */
export function startTimer(event, now) {
  if (event.timerStartedAt) return event;
  return { ...event, timerStartedAt: new Date(now).toISOString() };
}

/** 振り返りを保存するときの UrgeEvent */
export function finishEvent(event, { now, intensityAfter, outcome, note }) {
  const done = { ...event, endedAt: new Date(now).toISOString(), intensityAfter: clampIntensity(intensityAfter), outcome };
  const trimmed = (note || '').trim();
  if (trimmed) done.note = trimmed;
  else delete done.note;
  return done;
}

/** S5 から「ホームへ戻る」を選んだとき。記録は残し、結果は空のままにする */
export function closeEventWithoutReview(event, now) {
  return { ...event, endedAt: new Date(now).toISOString(), timerCompleted: false };
}

export function reviewMessage(outcome) {
  if (outcome === 'not_drank') return TEXT.reviewNotDrank;
  if (outcome === 'drank') return TEXT.reviewDrank;
  return TEXT.reviewUndecided;
}

export function clampIntensity(v) {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return 0;
  return Math.min(10, Math.max(0, n));
}
