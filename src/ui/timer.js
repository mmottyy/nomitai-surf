// S3 波乗りタイマー
import { TEXT } from '../constants.js';
import { h } from './dom.js';
import { startTimer } from '../lib/flow.js';
import { formatRemaining, remainingMs } from '../lib/timer.js';
import { getEvent, saveActive, saveEvent } from '../lib/store.js';

const STEP_COUNT = 4;

export async function renderTimer(ctx, { eventId, step = 0 }) {
  let event = await getEvent(eventId);
  if (!event) return ctx.go('S1');
  // 初めてタイマー画面を開いたときに timerStartedAt を入れる(開き直したときは入っているので変わらない)
  if (!event.timerStartedAt) {
    event = startTimer(event, Date.now());
    await saveEvent(event);
  }

  let current = Math.min(Math.max(0, step), STEP_COUNT - 1);
  let finished = false;
  const clock = h('p', { class: 'timer', role: 'timer', 'aria-label': '残り時間' }, formatRemaining(remainingMs(event, Date.now())));
  const stepBox = h('section', { class: 'card', 'aria-live': 'polite' });

  const reasons = ctx.settings.reasons || [];
  const stepContent = (i) => {
    switch (i) {
      case 0: return [h('p', { class: 'step-text' }, TEXT.step1)];
      case 1: return [h('p', { class: 'step-text' }, TEXT.step2)];
      case 2:
        return reasons.length
          ? reasons.map((r) => h('p', { class: 'step-text' }, TEXT.step3(r)))
          : [h('p', { class: 'step-text' }, 'やめる理由は、設定でいつでも書けます。'), h('p', { class: 'muted' }, 'いまは、飲まないでいたい理由をひとつ思い浮かべてみるだけでいい。')];
      default:
        return [h('ul', { class: 'step-list' }, TEXT.step4.map((t) => h('li', {}, t)))];
    }
  };

  const renderStep = () => {
    stepBox.replaceChildren(
      h('p', { class: 'step-label' }, `ステップ ${current + 1} / ${STEP_COUNT}`),
      ...stepContent(current),
      current < STEP_COUNT - 1
        ? h('button', { type: 'button', class: 'btn primary block', onclick: () => go(current + 1) }, '次へ')
        : h('button', { type: 'button', class: 'btn block', onclick: () => go(0) }, '呼吸に戻る'),
    );
  };
  const go = async (i) => {
    current = i;
    renderStep();
    await saveActive({ eventId, screen: 'S3', step: current, timerDone: false });
  };

  const finish = async (completed) => {
    if (finished) return;
    finished = true;
    if (completed) {
      event = { ...event, timerCompleted: true };
      await saveEvent(event);
      if (navigator.vibrate) navigator.vibrate(200);
    }
    await saveActive({ eventId, screen: 'S4', step: 0, timerDone: completed });
    ctx.go('S4', { eventId, timerDone: completed });
  };

  const tick = () => {
    const ms = remainingMs(event, Date.now());
    clock.textContent = formatRemaining(ms);
    if (ms <= 0) finish(true);
  };
  const interval = setInterval(tick, 500);
  const onVisible = () => { if (document.visibilityState === 'visible') tick(); };
  document.addEventListener('visibilitychange', onVisible);
  renderStep();

  return {
    nodes: [
      h('h1', {}, TEXT.timerStart(event.timerMinutes)),
      clock,
      stepBox,
      h('button', { type: 'button', class: 'btn block', onclick: () => finish(false) }, '途中でやめる'),
    ],
    cleanup: () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    },
  };
}
