// S0 初回設定
import { DEFAULT_SETTINGS, DISCLAIMER, GOALS, MAX_REASONS } from '../constants.js';
import { h } from './dom.js';
import { radioChips, reasonInputs } from './parts.js';
import { saveSettings } from '../lib/store.js';

export function renderOnboarding(ctx) {
  const goal = radioChips({
    legend: '目標',
    options: Object.entries(GOALS).map(([value, label]) => ({ value, label })),
    value: DEFAULT_SETTINGS.goal,
  });
  const reasons = reasonInputs([], MAX_REASONS);

  const onSubmit = async (e) => {
    e.preventDefault();
    const settings = {
      ...DEFAULT_SETTINGS,
      goal: goal.getValue() || DEFAULT_SETTINGS.goal,
      reasons: reasons.getValues(),
      disclaimerAcceptedAt: new Date().toISOString(),
    };
    await saveSettings(settings);
    ctx.settings = settings;
    ctx.go('S1');
  };

  return [
    h('h1', {}, 'はじめに'),
    h('p', {}, '飲みたい気持ちが来たときに開いて、波が過ぎるのを一緒に待つための道具です。記録はこの端末の中だけに保存します。'),
    h('form', { onsubmit: onSubmit },
      goal.node,
      h('fieldset', {},
        h('legend', {}, 'やめる理由(3つまで・あとから変えられます)'),
        h('p', { class: 'muted' }, 'あなたの言葉で書いておくと、波の途中で読み返せます。'),
        reasons.node,
      ),
      h('h2', {}, '免責事項'),
      h('p', { class: 'card' }, DISCLAIMER),
      h('button', { type: 'submit', class: 'btn primary block' }, '確認した'),
    ),
  ];
}
