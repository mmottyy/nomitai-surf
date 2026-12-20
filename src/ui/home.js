// S1 ホーム
import { h } from './dom.js';
import { getDailyLog, listEvents } from '../lib/store.js';
import { toLocalDate } from '../lib/date.js';
import { countNotDrankThisWeek } from '../lib/stats.js';

export async function renderHome(ctx, params = {}) {
  const now = new Date();
  const today = toLocalDate(now);
  const [log, events] = await Promise.all([getDailyLog(today), listEvents()]);
  const todayStatus = !log ? '未記録' : log.drank ? '飲んだ' : '飲まなかった';
  const notDrank = countNotDrankThisWeek(events, now);

  return [
    h('h1', { class: 'sr-only' }, '飲みたいサーフ'),
    params.flash ? h('p', { class: 'notice', role: 'status' }, params.flash) : null,
    h('div', { class: 'home-center' },
      h('button', { type: 'button', class: 'urge-btn', onclick: () => ctx.go('S2', { urgeAt: Date.now() }) }, '飲みたい'),
    ),
    h('section', { class: 'card', 'aria-label': '今日と今週' },
      h('dl', { class: 'status-list' },
        h('dt', {}, '今日の記録'), h('dd', {}, todayStatus),
        h('dt', {}, '今週、飲まずに済んだ回数'), h('dd', {}, `${notDrank} 回`),
      ),
      h('button', { type: 'button', class: 'btn block', onclick: () => ctx.go('S6') }, '今日の記録をつける'),
    ),
  ];
}
