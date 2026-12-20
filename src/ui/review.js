// S4 振り返り
import { OUTCOMES, TEXT } from '../constants.js';
import { h } from './dom.js';
import { intensitySlider, radioChips } from './parts.js';
import { finishEvent, reviewMessage } from '../lib/flow.js';
import { clearActive, getEvent, saveEvent } from '../lib/store.js';

export async function renderReview(ctx, { eventId, timerDone = false }) {
  const event = await getEvent(eventId);
  if (!event) return ctx.go('S1');

  const slider = intensitySlider({ label: 'いまの強さ(0〜10)', value: event.intensityBefore });
  const saveBtn = h('button', { type: 'submit', class: 'btn primary block', disabled: true }, '保存する');
  const outcome = radioChips({
    legend: 'どうなった?',
    options: Object.entries(OUTCOMES).map(([value, label]) => ({ value, label })),
    onchange: () => { saveBtn.disabled = !outcome.getValue(); },
  });
  const note = h('textarea', { maxlength: 500, rows: 3 });

  let saving = false;
  const onSubmit = async (e) => {
    e.preventDefault();
    const result = outcome.getValue();
    if (!result || saving) return;
    saving = true;
    saveBtn.disabled = true;
    await saveEvent(finishEvent(event, { now: Date.now(), intensityAfter: slider.getValue(), outcome: result, note: note.value }));
    await clearActive();
    ctx.go('S1', { flash: reviewMessage(result) });
  };

  return [
    timerDone ? h('p', { class: 'notice', role: 'status' }, TEXT.timerDone(event.timerMinutes)) : null,
    h('h1', {}, '振り返り'),
    h('form', { onsubmit: onSubmit },
      h('p', {}, `さっきの強さは ${event.intensityBefore}。いまはどれくらい?`),
      slider.node,
      outcome.node,
      h('label', { class: 'field' }, h('span', {}, 'ひとことメモ(任意)'), note),
      saveBtn,
    ),
  ];
}
