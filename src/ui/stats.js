// S7 グラフ(週ごとの振り返り)
import { h } from './dom.js';
import { barChart } from './chart.js';
import { listDailyLogs, listEvents } from '../lib/store.js';
import { formatDrop, formatRate, phaseComparison, weeklySummary } from '../lib/stats.js';

const shortDate = (ymd) => `${Number(ymd.slice(5, 7))}/${Number(ymd.slice(8, 10))}`;

export async function renderStats() {
  const [events, logs] = await Promise.all([listEvents(), listDailyLogs()]);
  const weeks = weeklySummary(events, logs, { now: new Date(), weeks: 6 });
  const phases = phaseComparison(events);

  const labels = weeks.map((w) => shortDate(w.weekStart));
  const chart = (title, pick, text, max) =>
    barChart({ title, max, data: weeks.map((w, i) => ({ label: labels[i], value: pick(w), text: text(w) })) });

  return [
    h('h1', {}, '振り返りのグラフ'),
    h('p', { class: 'muted' }, '直近6週。週は月曜はじまりで、下の日付はその週の月曜日です。'),
    chart('衝動の回数', (w) => w.urgeCount, (w) => String(w.urgeCount)),
    chart('強さの平均の下がり幅', (w) => (w.avgDrop === null ? null : Math.max(0, w.avgDrop)), (w) => formatDrop(w.avgDrop), 10),
    chart('飲まずに済んだ割合', (w) => w.notDrankRate, (w) => formatRate(w.notDrankRate), 1),
    chart('飲酒日数', (w) => w.drinkingDays, (w) => String(w.drinkingDays), 7),
    chart('純アルコールの合計(g)', (w) => w.pureAlcoholG, (w) => String(w.pureAlcoholG)),

    h('h2', {}, '週ごとの数字'),
    h('div', { class: 'table-scroll' },
      h('table', {},
        h('thead', {}, h('tr', {}, ['週', '回数', '下がり幅', '飲まずに済んだ', '飲酒日数', '純アルコール'].map((t) => h('th', { scope: 'col' }, t)))),
        h('tbody', {}, [...weeks].reverse().map((w) => h('tr', {},
          h('th', { scope: 'row' }, shortDate(w.weekStart)),
          h('td', {}, w.urgeCount),
          h('td', {}, formatDrop(w.avgDrop)),
          h('td', {}, formatRate(w.notDrankRate)),
          h('td', {}, `${w.drinkingDays}日`),
          h('td', {}, `${w.pureAlcoholG}g`),
        ))),
      ),
    ),

    h('h2', {}, 'フェーズA/Bの比較'),
    h('p', { class: 'muted' }, 'フェーズAは記録だけ、フェーズBはタイマーあり。これまでの全期間で比べます。'),
    h('div', { class: 'table-scroll' },
      h('table', {},
        h('thead', {}, h('tr', {}, ['', '回数', '下がり幅', '飲まずに済んだ'].map((t) => h('th', { scope: 'col' }, t)))),
        h('tbody', {}, ['A', 'B'].map((p) => h('tr', {},
          h('th', { scope: 'row' }, `フェーズ${p}`),
          h('td', {}, phases[p].count),
          h('td', {}, formatDrop(phases[p].avgDrop)),
          h('td', {}, formatRate(phases[p].notDrankRate)),
        ))),
      ),
    ),
    h('p', { class: 'muted' }, '下がり幅:振り返りでつけた強さが、最初より平均でいくつ下がったか(−は下がった、+は上がった)。'),
  ];
}
