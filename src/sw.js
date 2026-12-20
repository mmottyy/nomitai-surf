// Service Worker:アプリ一式をキャッシュして、オフラインでも起動できるようにする。
// 通信するのは、このアプリ自身の静的ファイルを読み込むときだけ(同じオリジンの GET のみ)。
// ASSETS と VERSION はビルド時(scripts/build.mjs)に書き込まれる。
const VERSION = '__BUILD_VERSION__';
const ASSETS = self.__ASSETS__ || ['/'];
const CACHE = `nomitai-surf-${VERSION}`;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('nomitai-surf-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  // 自分のオリジン以外には手を出さない(そもそもアプリから外部へは通信しない)
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      if (req.mode === 'navigate') {
        return caches.match('/index.html').then((page) => page || fetch(req)); // network-check: allow-same-origin
      }
      return fetch(req); // network-check: allow-same-origin
    }),
  );
});
