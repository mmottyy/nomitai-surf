// 画面で使い回す部品。
import { h } from './dom.js';

let uid = 0;
const nextId = (p) => `${p}-${++uid}`;

/** 強さ 0〜10 のスライダー。getValue() で値を返す */
export function intensitySlider({ label, value = 5 }) {
  const id = nextId('intensity');
  const out = h('output', { class: 'slider-value', for: id, 'aria-hidden': 'true' }, String(value));
  const input = h('input', {
    type: 'range', id, min: 0, max: 10, step: 1, value: String(value),
    'aria-valuetext': `${value}`,
    oninput: () => {
      out.textContent = input.value;
      input.setAttribute('aria-valuetext', input.value);
    },
  });
  const node = h('div', { class: 'slider-wrap' },
    h('label', { for: id, class: 'sr-only' }, label),
    out,
    input,
    h('div', { class: 'slider-scale', 'aria-hidden': 'true' }, h('span', {}, '0 ほぼない'), h('span', {}, '10 とても強い')),
  );
  return { node, getValue: () => Number(input.value) };
}

/** 複数選択のチップ。getValues() で選んだ値の配列を返す */
export function checkChips({ legend, options, selected = [], onchange }) {
  const name = nextId('chk');
  const inputs = [];
  const node = h('fieldset', {},
    h('legend', {}, legend),
    h('div', { class: 'chips' }, options.map((opt) => {
      const input = h('input', { type: 'checkbox', name, value: opt, checked: selected.includes(opt), onchange });
      inputs.push(input);
      return h('label', { class: 'chip' }, input, opt);
    })),
  );
  return { node, getValues: () => inputs.filter((i) => i.checked).map((i) => i.value) };
}

/** 1つだけ選ぶチップ。options は [{ value, label }]。getValue() で値(未選択なら null) */
export function radioChips({ legend, options, value = null, onchange }) {
  const name = nextId('radio');
  const inputs = [];
  const node = h('fieldset', {},
    h('legend', {}, legend),
    h('div', { class: 'chips choice' }, options.map((opt) => {
      const input = h('input', { type: 'radio', name, value: opt.value, checked: opt.value === value, onchange });
      inputs.push(input);
      return h('label', { class: 'chip' }, input, opt.label);
    })),
  );
  return { node, getValue: () => inputs.find((i) => i.checked)?.value ?? null };
}

/** 理由を最大3つ書く欄 */
export function reasonInputs(reasons, max) {
  const inputs = [];
  const node = h('div', {}, Array.from({ length: max }, (_, i) => {
    const input = h('input', { type: 'text', maxlength: 100, value: reasons[i] || '', autocomplete: 'off' });
    inputs.push(input);
    return h('label', { class: 'field' }, h('span', {}, `理由 ${i + 1}`), input);
  }));
  return { node, getValues: () => inputs.map((i) => i.value.trim()).filter(Boolean).slice(0, max) };
}

export function field(label, control) {
  return h('label', { class: 'field' }, h('span', {}, label), control);
}
