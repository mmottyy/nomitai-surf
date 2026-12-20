// S8 設定
import { DISCLAIMER, MAX_REASONS, TIMER_MAX_MINUTES, TIMER_MIN_MINUTES } from '../constants.js';
import { downloadText, h } from './dom.js';
import { field, radioChips, reasonInputs } from './parts.js';
import { dailyLogsCsv, makeBackup, urgeEventsCsv, validateBackup } from '../lib/backup.js';
import { toLocalDate } from '../lib/date.js';
import { deleteAll, exportAll, replaceAll, saveSettings } from '../lib/store.js';

export function renderSettings(ctx, params = {}) {
  const settings = ctx.settings;
  const status = h('p', { role: 'status', class: 'notice', hidden: true });
  const say = (msg) => { status.hidden = false; status.textContent = msg; };

  // 理由・タイマー・フェーズ
  const reasons = reasonInputs(settings.reasons || [], MAX_REASONS);
  const minutes = h('input', { type: 'number', inputmode: 'numeric', min: TIMER_MIN_MINUTES, max: TIMER_MAX_MINUTES, step: 1, value: String(settings.timerMinutes) });
  const phase = radioChips({
    legend: 'フェーズ',
    options: [{ value: 'A', label: 'A:記録だけ' }, { value: 'B', label: 'B:タイマーあり' }],
    value: settings.currentPhase,
  });
  const saveMain = async (e) => {
    e.preventDefault();
    const m = Math.round(Number(minutes.value));
    if (!Number.isFinite(m) || m < TIMER_MIN_MINUTES || m > TIMER_MAX_MINUTES) {
      say(`タイマーの長さは ${TIMER_MIN_MINUTES}〜${TIMER_MAX_MINUTES} 分で入れてください。`);
      return;
    }
    const next = { ...settings, reasons: reasons.getValues(), timerMinutes: m, currentPhase: phase.getValue() || settings.currentPhase };
    await saveSettings(next);
    ctx.settings = next;
    say('設定を保存しました。');
  };

  // 書き出し
  const stamp = () => toLocalDate(new Date());
  const exportJson = async () => {
    const data = await exportAll();
    downloadText(`nomitai-surf-${stamp()}.json`, JSON.stringify(makeBackup(data), null, 2), 'application/json');
  };
  const exportCsv = async (which) => {
    const data = await exportAll();
    const csv = which === 'events' ? urgeEventsCsv(data.urgeEvents) : dailyLogsCsv(data.dailyLogs);
    // Excel で文字化けしないよう BOM をつける
    downloadText(`nomitai-surf-${which === 'events' ? 'urgeEvents' : 'dailyLogs'}-${stamp()}.csv`, '\uFEFF' + csv, 'text/csv');
  };

  // 読み込み
  const importArea = h('div');
  const fileInput = h('input', {
    type: 'file', accept: 'application/json,.json', class: 'sr-only', id: 'import-file',
    onchange: async () => {
      const file = fileInput.files?.[0];
      fileInput.value = '';
      if (!file) return;
      let json;
      try {
        json = JSON.parse(await file.text());
      } catch {
        importArea.replaceChildren(h('p', { class: 'warn', role: 'alert' }, 'JSON として読めませんでした。'));
        return;
      }
      const r = validateBackup(json);
      if (!r.ok) {
        importArea.replaceChildren(h('div', { class: 'warn', role: 'alert' },
          h('p', {}, '読み込めませんでした。'),
          h('ul', {}, r.errors.slice(0, 10).map((m) => h('li', {}, m))),
          r.errors.length > 10 ? h('p', {}, `ほか ${r.errors.length - 10} 件`) : null,
        ));
        return;
      }
      importArea.replaceChildren(h('div', { class: 'card' },
        h('p', {}, `衝動の記録 ${r.data.urgeEvents.length} 件、毎日の記録 ${r.data.dailyLogs.length} 件が入っています。`),
        h('p', {}, 'いまこの端末にある記録は、すべてこのファイルの内容に置き換わります。'),
        h('div', { class: 'row' },
          h('button', { type: 'button', class: 'btn primary', onclick: async () => {
            await replaceAll(r.data);
            ctx.settings = { ...settings, ...r.data.settings };
            if (!ctx.settings.disclaimerAcceptedAt) ctx.settings.disclaimerAcceptedAt = new Date().toISOString();
            await saveSettings(ctx.settings);
            ctx.go('S8', { flash: '読み込みました。' });
          } }, '置き換えて読み込む'),
          h('button', { type: 'button', class: 'btn', onclick: () => importArea.replaceChildren() }, 'やめる'),
        ),
      ));
    },
  });

  // 全削除(2回確認)
  const deleteArea = h('div');
  const askDelete = (stage) => {
    if (stage === 0) {
      deleteArea.replaceChildren(h('button', { type: 'button', class: 'btn danger block', onclick: () => askDelete(1) }, 'すべての記録を削除する'));
    } else if (stage === 1) {
      deleteArea.replaceChildren(h('div', { class: 'warn' },
        h('p', {}, '衝動の記録・毎日の記録・設定が、この端末からすべて消えます。元には戻せません。'),
        h('div', { class: 'row' },
          h('button', { type: 'button', class: 'btn danger', onclick: () => askDelete(2) }, '削除へ進む'),
          h('button', { type: 'button', class: 'btn', onclick: () => askDelete(0) }, 'やめる'),
        ),
      ));
    } else {
      deleteArea.replaceChildren(h('div', { class: 'warn' },
        h('p', {}, '最後の確認です。本当に、すべて削除しますか?'),
        h('div', { class: 'row' },
          h('button', { type: 'button', class: 'btn danger', onclick: async () => {
            await deleteAll();
            ctx.settings = null;
            ctx.go('S0');
          } }, 'すべて削除する'),
          h('button', { type: 'button', class: 'btn', onclick: () => askDelete(0) }, 'やめる'),
        ),
      ));
    }
  };
  askDelete(0);

  return [
    h('h1', {}, '設定'),
    params.flash ? h('p', { class: 'notice', role: 'status' }, params.flash) : null,
    status,
    h('form', { onsubmit: saveMain },
      h('fieldset', {}, h('legend', {}, `やめる理由(${MAX_REASONS}つまで)`), reasons.node),
      field(`タイマーの長さ(分・${TIMER_MIN_MINUTES}〜${TIMER_MAX_MINUTES})`, minutes),
      phase.node,
      h('p', { class: 'muted' }, 'フェーズAでは、チェックインのあとすぐ振り返りへ進みます。フェーズBでは、波乗りタイマーを使います。'),
      h('button', { type: 'submit', class: 'btn primary block' }, '設定を保存する'),
    ),

    h('h2', {}, '記録の書き出し・読み込み'),
    h('p', { class: 'muted' }, 'ファイルはこの端末に保存されます。どこにも送信しません。'),
    h('button', { type: 'button', class: 'btn block', onclick: exportJson }, 'JSON で書き出す(読み込み用)'),
    h('button', { type: 'button', class: 'btn block', onclick: () => exportCsv('events') }, '衝動の記録を CSV で書き出す'),
    h('button', { type: 'button', class: 'btn block', onclick: () => exportCsv('logs') }, '毎日の記録を CSV で書き出す'),
    h('label', { class: 'btn block', for: 'import-file' }, 'JSON を読み込む'),
    fileInput,
    importArea,

    h('h2', {}, '記録の削除'),
    deleteArea,

    h('h2', {}, '免責事項'),
    h('p', { class: 'card' }, DISCLAIMER),
  ];
}
