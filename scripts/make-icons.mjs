// public/icon.svg から PNG アイコンを作る(開発時に一度だけ実行してコミットする)。
// 使い方: node scripts/make-icons.mjs (Playwright の Chromium が必要)
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

// playwright はこのリポジトリの依存に入れていない(CommonJS の require で探す)
const { chromium } = createRequire(import.meta.url)('playwright');

const pub = fileURLToPath(new URL('../public/', import.meta.url));
const svg = await readFile(pub + 'icon.svg', 'utf8');
const sizes = [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['apple-touch-icon.png', 180],
];
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, size] of sizes) {
  await page.setViewportSize({ width: size, height: size });
  // 白地に、余白をとって波のマークを置く(maskable の安全領域に収まる)
  await page.setContent(
    `<body style="margin:0;background:#fff;display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px">` +
      `<div style="width:${Math.round(size * 0.7)}px;height:${Math.round(size * 0.7)}px">${svg.replace('<svg ', '<svg width="100%" height="100%" ')}</div></body>`,
  );
  await page.screenshot({ path: pub + name, omitBackground: false });
}
await browser.close();
console.log('icons written');
