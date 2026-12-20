// アプリの入口(骨組み)。
import { DISCLAIMER } from './constants.js';
import { h, mount } from './ui/dom.js';

const root = document.getElementById('app');

document.getElementById('disclaimer-text').textContent = DISCLAIMER;
document.getElementById('disclaimer-link').addEventListener('click', () => {
  document.getElementById('disclaimer-dialog').showModal();
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}

mount(root, h('h1', {}, '飲みたいサーフ'), h('p', { class: 'muted' }, '準備中です。'));
