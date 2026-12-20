// S2 チェックイン
import { BODY_SIGNS, OTHER_TAG_LABEL, SITUATION_TAGS, TEXT } from '../constants.js';
import { h } from './dom.js';
import { checkChips, intensitySlider } from './parts.js';
import { createUrgeEvent, screenAfterCheckin } from '../lib/flow.js';
import { saveActive, saveEvent } from '../lib/store.js';

export function renderCheckin(ctx, params = {}) {
  // 「飲みたい」を押した時刻。これを startedAt にする
  const urgeAt = Number.isFinite(params.urgeAt) ? params.urgeAt : Date.now();
  const slider = intensitySlider({ label: 'いまの強さ(0〜10)', value: 5 });
  const otherInput = h('input', { type: 'text', maxlength: 40, placeholder: 'その他(自由入力)', autocomplete: 'off', hidden: true });
  const otherField = h('label', { class: 'field', hidden: true }, h('span', { class: 'sr-only' }, 'その他の状況'), otherInput);
  const tags = checkChips({
    legend: 'いまの状況(いくつでも)',
    options: [...SITUATION_TAGS, OTHER_TAG_LABEL],
    onchange: () => {
      const on = tags.getValues().includes(OTHER_TAG_LABEL);
      otherField.hidden = !on;
      otherInput.hidden = !on;
    },
  });
  const signs = checkChips({ legend: '体のサイン(あれば)', options: BODY_SIGNS });

  const submitBtn = h('button', { type: 'submit', class: 'btn primary block' }, '次へ');
  let submitting = false;

  const onSubmit = async (e) => {
    e.preventDefault();
    // 二度押しで記録が2件できないよう、最初の await より前に止める
    if (submitting) return;
    submitting = true;
    submitBtn.disabled = true;
    const selected = tags.getValues();
    const other = otherInput.value.trim();
    const tagList = selected.map((t) => (t === OTHER_TAG_LABEL && other ? other : t));
    const bodySigns = signs.getValues();
    const event = createUrgeEvent({
      id: crypto.randomUUID(),
      now: Date.now(),
      urgeAt,
      intensityBefore: slider.getValue(),
      tags: tagList,
      bodySigns,
      settings: ctx.settings,
    });
    await saveEvent(event);
    const next = screenAfterCheckin({ bodySigns, phase: event.phase });
    await saveActive({ eventId: event.id, screen: next, step: 0, timerDone: false });
    ctx.go(next, { eventId: event.id });
  };

  return [
    h('h1', {}, TEXT.checkin),
    h('form', { onsubmit: onSubmit },
      slider.node,
      tags.node,
      otherField,
      signs.node,
      submitBtn,
      h('button', { type: 'button', class: 'btn block', onclick: () => ctx.go('S1') }, 'ホームへ戻る'),
    ),
  ];
}
