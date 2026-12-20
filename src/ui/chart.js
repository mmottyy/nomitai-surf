// 自前の SVG 棒グラフ(外部ライブラリは使わない)
import { h, s } from './dom.js';

/**
 * data: [{ label, value(null は記録なし), text }]
 */
export function barChart({ title, data, max }) {
  const W = 340;
  const H = 170;
  const top = 24;
  const bottom = 26;
  const left = 4;
  const n = data.length;
  const slot = (W - left * 2) / n;
  const barW = Math.min(30, slot * 0.55);
  const vmax = max ?? Math.max(1, ...data.map((d) => d.value ?? 0));
  const ph = H - top - bottom;

  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': `${title}:${data.map((d) => `${d.label} ${d.text}`).join('、')}` },
    s('line', { x1: 0, x2: W, y1: H - bottom, y2: H - bottom, class: 'axis' }),
    data.map((d, i) => {
      const cx = left + slot * i + slot / 2;
      const v = d.value ?? 0;
      const bh = Math.max(d.value ? 2 : 0, (v / vmax) * ph);
      return s('g', {},
        s('rect', { x: cx - barW / 2, y: H - bottom - bh, width: barW, height: bh, rx: 3, class: 'bar' }),
        s('text', { x: cx, y: H - bottom - bh - 4, 'text-anchor': 'middle', class: 'value' }, d.text),
        s('text', { x: cx, y: H - 6, 'text-anchor': 'middle' }, d.label),
      );
    }),
  );
  return h('figure', { class: 'card' }, h('figcaption', {}, h('h3', {}, title)), svg);
}
