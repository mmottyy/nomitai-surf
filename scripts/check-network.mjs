// src(と public)に、外部と通信する処理や外部ファイルの読み込みがないかを確かめる。
// 対象:fetch / XMLHttpRequest / sendBeacon / WebSocket / EventSource / document.cookie / 外部URL(http(s)://, //host)。
// Service Worker(src/sw.js)が自分のファイルを取りに行く行は、行末の「network-check: allow-same-origin」で除外する。
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const ALLOW_MARK = 'network-check: allow-same-origin';
const ALLOW_FILE = `src${sep}sw.js`;

// 名前空間URI(SVGなど)は識別子であって、読み込みではないので除外する
const NAMESPACE_URIS = /http:\/\/www\.w3\.org\/(?:2000\/svg|1999\/xlink|1999\/xhtml)/g;

export const RULES = [
  { name: 'fetch', re: /\bfetch\s*\(/ },
  { name: 'XMLHttpRequest', re: /\bXMLHttpRequest\b/ },
  { name: 'sendBeacon', re: /\bsendBeacon\b/ },
  { name: 'WebSocket', re: /\bWebSocket\b/ },
  { name: 'EventSource', re: /\bEventSource\b/ },
  { name: 'cookie', re: /document\s*\.\s*cookie/ },
  { name: 'importScripts', re: /\bimportScripts\s*\(/ },
  { name: '外部URL', re: /(?<![\w])(?:https?:)?\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)+/i, strip: NAMESPACE_URIS },
];

export function findNetwork(text, { allowSameOrigin = false } = {}) {
  const hits = [];
  text.split(/\r?\n/).forEach((line, i) => {
    if (allowSameOrigin && line.includes(ALLOW_MARK)) return;
    for (const r of RULES) {
      const target = r.strip ? line.replace(r.strip, '') : line;
      if (r.re.test(target)) hits.push({ line: i + 1, rule: r.name, text: line.trim() });
    }
  });
  return hits;
}

async function walk(p) {
  const s = await stat(p).catch(() => null);
  if (!s) return [];
  if (!s.isDirectory()) return [p];
  const out = [];
  for (const name of await readdir(p)) out.push(...(await walk(join(p, name))));
  return out;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const files = [...(await walk(join(root, 'src'))), ...(await walk(join(root, 'public')))].filter((f) =>
    /\.(m?js|html|css|svg|webmanifest|json)$/.test(f) || f.endsWith('_headers'),
  );
  let count = 0;
  for (const f of files) {
    const rel = relative(root, f);
    for (const h of findNetwork(await readFile(f, 'utf8'), { allowSameOrigin: rel === ALLOW_FILE })) {
      count++;
      console.error(`${rel}:${h.line} [${h.rule}] ${h.text}`);
    }
  }
  if (count) {
    console.error(`\ncheck:network 失敗:${count} 件見つかりました。`);
    process.exit(1);
  }
  console.log(`check:network OK(${files.length} ファイル)`);
}
