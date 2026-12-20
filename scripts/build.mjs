// public/ と src/ を dist/ にまとめる。Service Worker にキャッシュ対象の一覧と版を書き込む。
import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');

async function walk(dir) {
  const out = [];
  for (const name of await readdir(dir)) {
    const p = join(dir, name);
    if ((await stat(p)).isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
await cp(join(root, 'public'), dist, { recursive: true });
await cp(join(root, 'src'), join(dist, 'src'), { recursive: true, filter: (p) => !p.endsWith(`${sep}sw.js`) });

const files = (await walk(dist)).map((p) => '/' + relative(dist, p).split(sep).join('/'));
const assets = ['/', ...files.filter((f) => f !== '/_headers').sort()];

const hash = createHash('sha256');
for (const f of assets.slice(1)) hash.update(f).update(await readFile(join(dist, f.slice(1))));
const version = hash.digest('hex').slice(0, 12);

const sw = (await readFile(join(root, 'src', 'sw.js'), 'utf8'))
  .replace('__BUILD_VERSION__', version)
  .replace('self.__ASSETS__', JSON.stringify(assets));
await writeFile(join(dist, 'sw.js'), sw);

console.log(`dist/ を作成しました(${assets.length} ファイル, version ${version})`);
