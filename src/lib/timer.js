// 波乗りタイマーの残り時間。残り時間は常に startedAt + timerMinutes から計算するので、
// 画面ロックやタブの切り替え、アプリの開き直しがあってもずれない。

export function timerEndsAt(event) {
  return Date.parse(event.startedAt) + event.timerMinutes * 60_000;
}

export function remainingMs(event, now) {
  return Math.max(0, timerEndsAt(event) - now);
}

export function isTimerOver(event, now) {
  return remainingMs(event, now) <= 0;
}

/** 残りミリ秒 → 'm:ss'(秒は切り上げ。残り0.2秒なら 0:01) */
export function formatRemaining(ms) {
  const total = Math.ceil(Math.max(0, ms) / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/**
 * アプリを開き直したときに、どの画面から再開するかを決める。
 * active: IndexedDB に保存した { eventId, screen, step, timerDone }
 * event:  その UrgeEvent
 * 戻り値: null(ホームへ)か { screen, step, timerDone, timerJustCompleted }
 */
export function resolveResume(active, event, now) {
  if (!active || !event || event.endedAt) return null;
  if (active.screen === 'S3') {
    if (event.phase !== 'B') return { screen: 'S4', step: 0, timerDone: false, timerJustCompleted: false };
    if (isTimerOver(event, now)) return { screen: 'S4', step: 0, timerDone: true, timerJustCompleted: !event.timerCompleted };
    return { screen: 'S3', step: Number(active.step) || 0, timerDone: false, timerJustCompleted: false };
  }
  if (active.screen === 'S5') return { screen: 'S5', step: 0, timerDone: false, timerJustCompleted: false };
  return { screen: 'S4', step: 0, timerDone: Boolean(active.timerDone), timerJustCompleted: false };
}
