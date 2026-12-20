// src・public・README から、使わないと決めた言葉を探す。見つかったら失敗させる。
// 免責文の定数 DISCLAIMER の行だけは対象外にする。
import { readdir, readFile, stat } from 'node:fs/promises';
import { extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

export const BANNED = ['治す', '治る', '治療', '改善', '抑える', '抑制', '和らげる', '効く', '効果が証明', '医師推奨', '監修'];
const TARGETS = ['src', 'public', 'README.md'];
const TEXT_EXT = new Set(['.js', '.mjs', '.html', '.css', '.json', '.webmanifest', '.svg', '.md', '.txt', '']);
const DISCLAIMER_LINE = /^\s*export\s+const\s+DISCLAIMER\s*=\s*(['"`]).*\1;?\s*$/;

async function walk(p) {
  const s = await stat(p).catch(() => null);
  if (!s) return [];
  if (!s.isDirectory()) return [p];
  const out = [];
  for (const name of await readdir(p)) out.push(...(await walk(join(p, name))));
  return out;
}

export function findBanned(text) {
  const hits = [];
  text.split(/\r?\n/).forEach((line, i) => {
    if (DISCLAIMER_LINE.test(line)) return;
    for (const w of BANNED) if (line.includes(w)) hits.push({ line: i + 1, word: w, text: line.trim() });
  });
  return hits;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const files = (await Promise.all(TARGETS.map((t) => walk(join(root, t))))).flat().filter((f) => TEXT_EXT.has(extname(f)));
  let count = 0;
  for (const f of files) {
    for (const h of findBanned(await readFile(f, 'utf8'))) {
      count++;
      console.error(`${relative(root, f)}:${h.line} 「${h.word}」 ${h.text}`);
    }
  }
  if (count) {
    console.error(`\ncheck:wording 失敗:${count} 件見つかりました。`);
    process.exit(1);
  }
  console.log(`check:wording OK(${files.length} ファイル)`);
}
