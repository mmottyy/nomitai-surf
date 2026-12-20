// S5 体調サポート
import { SUPPORT_CONTACTS_TODO, TEXT } from '../constants.js';
import { h } from './dom.js';
import { closeEventWithoutReview, screenAfterBodySupport } from '../lib/flow.js';
import { clearActive, getEvent, saveActive, saveEvent } from '../lib/store.js';

export async function renderBodySupport(ctx, { eventId }) {
  const event = await getEvent(eventId);
  if (!event) return ctx.go('S1');

  const proceed = async () => {
    const next = screenAfterBodySupport(event.phase);
    await saveActive({ eventId, screen: next, step: 0, timerDone: false });
    ctx.go(next, { eventId, startTimer: next === 'S3' });
  };
  const home = async () => {
    await saveEvent(closeEventWithoutReview(event, Date.now()));
    await clearActive();
    ctx.go('S1');
  };

  return [
    h('h1', {}, '体のサインについて'),
    h('div', { class: 'warn' }, TEXT.bodySupport.map((t) => h('p', {}, t))),
    h('a', { class: 'btn block', href: 'tel:119' }, '119番に電話する'),
    // 相談窓口の欄:掲載先が決まるまで TODO
    h('section', { class: 'card', 'aria-label': '相談窓口' },
      h('h2', {}, '相談窓口'),
      h('p', { class: 'muted' }, SUPPORT_CONTACTS_TODO),
    ),
    h('button', { type: 'button', class: 'btn primary block', onclick: proceed }, '読んだ。タイマーへ進む'),
    h('button', { type: 'button', class: 'btn block', onclick: home }, 'ホームへ戻る'),
  ];
}
