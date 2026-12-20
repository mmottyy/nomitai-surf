// アプリの入口。画面の切り替えと、開き直したときの再開を受け持つ。
import { DISCLAIMER } from './constants.js';
import { h, mount } from './ui/dom.js';
import { loadActive, loadSettings, getEvent, saveEvent, saveActive } from './lib/store.js';
import { resolveResume } from './lib/timer.js';
import { renderOnboarding } from './ui/onboarding.js';
import { renderHome } from './ui/home.js';
import { renderCheckin } from './ui/checkin.js';
import { renderTimer } from './ui/timer.js';
import { renderReview } from './ui/review.js';
import { renderBodySupport } from './ui/bodySupport.js';
import { renderDailyLog } from './ui/dailyLog.js';
import { renderStats } from './ui/stats.js';
import { renderSettings } from './ui/settings.js';

const root = document.getElementById('app');
const tabsEl = document.getElementById('tabs');

const SCREENS = {
  S0: renderOnboarding,
  S1: renderHome,
  S2: renderCheckin,
  S3: renderTimer,
  S4: renderReview,
  S5: renderBodySupport,
  S6: renderDailyLog,
  S7: renderStats,
  S8: renderSettings,
};

// 下のメニューを出す画面(衝動に向き合っている途中の画面では出さない)
const TABS = [
  ['S1', 'ホーム'],
  ['S6', '記録'],
  ['S7', 'グラフ'],
  ['S8', '設定'],
];

let cleanup = null;
let renderToken = 0;

const ctx = {
  settings: null,
  async go(screen, params = {}) {
    const token = ++renderToken;
    if (cleanup) { cleanup(); cleanup = null; }
    const view = await SCREENS[screen](ctx, params);
    if (token !== renderToken || view === undefined) return; // 途中で別の画面へ移った
    const nodes = Array.isArray(view) ? view : view.nodes;
    cleanup = Array.isArray(view) ? null : view.cleanup || null;
    renderTabs(screen);
    mount(root, nodes);
  },
};

function renderTabs(screen) {
  const show = TABS.some(([id]) => id === screen);
  tabsEl.replaceChildren(
    ...(show
      ? TABS.map(([id, label]) =>
          h('button', { type: 'button', class: 'tab', 'aria-current': id === screen ? 'page' : false, onclick: () => ctx.go(id) }, label))
      : []),
  );
}

function setupDisclaimer() {
  document.getElementById('disclaimer-text').textContent = DISCLAIMER;
  const dialog = document.getElementById('disclaimer-dialog');
  document.getElementById('disclaimer-link').addEventListener('click', () => dialog.showModal());
}

async function start() {
  setupDisclaimer();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});

  ctx.settings = await loadSettings();
  if (!ctx.settings?.disclaimerAcceptedAt) return ctx.go('S0');

  // 進行中の流れがあれば、続きから再開する
  const active = await loadActive();
  const event = active ? await getEvent(active.eventId) : null;
  const resume = resolveResume(active, event, Date.now());
  if (!resume) return ctx.go('S1');
  if (resume.timerJustCompleted) {
    await saveEvent({ ...event, timerCompleted: true });
    await saveActive({ eventId: event.id, screen: 'S4', step: 0, timerDone: true });
  }
  return ctx.go(resume.screen, { eventId: event.id, step: resume.step, timerDone: resume.timerDone });
}

start().catch((err) => {
  console.error(err);
  mount(root, h('h1', {}, '読み込めませんでした'), h('p', {}, 'ページを開き直してみてください。プライベートブラウズでは記録を保存できないことがあります。'));
});
