// S6 毎日の記録
import { DRINK_PRESETS } from '../constants.js';
import { h } from './dom.js';
import { field, radioChips } from './parts.js';
import { buildDailyLog, isValidDrinkInput, pureAlcoholG, round1, drinkAlcoholG } from '../lib/alcohol.js';
import { isValidLocalDate, toLocalDate } from '../lib/date.js';
import { getDailyLog, saveDailyLog } from '../lib/store.js';

const drinkLabel = (d) => `${d.kind} ${d.ml}ml ${d.abv}%`;

export async function renderDailyLog(ctx, params = {}) {
  const today = toLocalDate(new Date());
  const date = params.date && isValidLocalDate(params.date) ? params.date : today;
  const existing = await getDailyLog(date);

  let drinks = existing ? existing.drinks.map((d) => ({ ...d })) : [];
  const status = h('p', { role: 'status', class: 'muted' });

  const dateInput = h('input', {
    type: 'date', value: date, max: today, required: true,
    onchange: () => { if (isValidLocalDate(dateInput.value)) ctx.go('S6', { date: dateInput.value }); },
  });

  const drinkSection = h('section', { 'aria-label': '飲んだもの' });
  const drank = radioChips({
    legend: 'この日は',
    options: [{ value: 'no', label: '飲まなかった' }, { value: 'yes', label: '飲んだ' }],
    value: existing ? (existing.drank ? 'yes' : 'no') : null,
    onchange: () => renderDrinks(),
  });

  const list = h('ul', { class: 'drink-list' });
  const total = h('p', { class: 'notice' });
  const kind = h('input', { type: 'text', maxlength: 30, placeholder: '例:ハイボール', autocomplete: 'off' });
  const ml = h('input', { type: 'number', inputmode: 'numeric', min: 1, max: 10000, step: 1 });
  const abv = h('input', { type: 'number', inputmode: 'decimal', min: 0, max: 100, step: 0.5 });
  const freeError = h('p', { class: 'muted', role: 'alert' });

  const addDrink = (d) => {
    drinks.push({ kind: d.kind, ml: d.ml, abv: d.abv });
    renderDrinks();
  };
  const addFree = () => {
    const d = { kind: kind.value.trim(), ml: Number(ml.value), abv: Number(abv.value) };
    if (!isValidDrinkInput(d)) {
      freeError.textContent = '種類・量(ml)・度数(%)を入れてください。';
      return;
    }
    freeError.textContent = '';
    kind.value = ''; ml.value = ''; abv.value = '';
    addDrink(d);
  };

  function renderDrinks() {
    const isDrank = drank.getValue() === 'yes';
    drinkSection.hidden = !isDrank;
    list.replaceChildren(...drinks.map((d, i) => h('li', {},
      h('span', {}, `${drinkLabel(d)}(${round1(drinkAlcoholG(d))}g)`),
      h('button', { type: 'button', class: 'btn', 'aria-label': `${drinkLabel(d)} を消す`, onclick: () => { drinks.splice(i, 1); renderDrinks(); } }, '消す'),
    )));
    total.textContent = `純アルコール量:${pureAlcoholG(isDrank ? drinks : [])} g`;
  }

  drinkSection.append(
    h('h2', {}, '飲んだもの'),
    list,
    total,
    h('h3', {}, '1杯ずつ追加'),
    h('div', { class: 'preset-grid' }, DRINK_PRESETS.map((p) => h('button', { type: 'button', class: 'btn', onclick: () => addDrink(p) }, drinkLabel(p)))),
    h('h3', {}, '自由入力'),
    h('div', { class: 'free-drink' }, field('種類', kind), field('量(ml)', ml), field('度数(%)', abv)),
    freeError,
    h('button', { type: 'button', class: 'btn block', onclick: addFree }, 'この1杯を追加'),
  );

  const note = h('textarea', { maxlength: 500, rows: 3, value: existing?.note || '' });

  const onSubmit = async (e) => {
    e.preventDefault();
    const v = drank.getValue();
    if (!v) {
      status.textContent = '「飲まなかった」か「飲んだ」を選んでください。';
      return;
    }
    await saveDailyLog(buildDailyLog({ date, drank: v === 'yes', drinks, note: note.value }));
    status.textContent = `${date} の記録を保存しました。`;
  };

  renderDrinks();
  return [
    h('h1', {}, '毎日の記録'),
    h('form', { onsubmit: onSubmit },
      field('日付', dateInput),
      drank.node,
      drinkSection,
      h('label', { class: 'field' }, h('span', {}, 'メモ(任意)'), note),
      h('button', { type: 'submit', class: 'btn primary block' }, '保存する'),
      status,
    ),
  ];
}
