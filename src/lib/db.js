// IndexedDB の薄いラッパー。保存先はこの端末の IndexedDB だけ。

export const DB_NAME = 'nomitai-surf';
export const DB_VERSION = 1;
export const STORES = Object.freeze({
  kv: 'kv', // settings と、進行中の画面の状態(active)を入れる
  urgeEvents: 'urgeEvents',
  dailyLogs: 'dailyLogs',
});

let dbPromise = null;

export function openDB(idb = globalThis.indexedDB) {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = idb.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORES.kv)) db.createObjectStore(STORES.kv);
      if (!db.objectStoreNames.contains(STORES.urgeEvents)) {
        const s = db.createObjectStore(STORES.urgeEvents, { keyPath: 'id' });
        s.createIndex('startedAt', 'startedAt');
      }
      if (!db.objectStoreNames.contains(STORES.dailyLogs)) {
        db.createObjectStore(STORES.dailyLogs, { keyPath: 'date' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function promisify(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function withStore(name, mode, fn) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(name, mode);
    let result;
    Promise.resolve(fn(tx.objectStore(name)))
      .then((r) => { result = r; })
      .catch(reject);
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export const get = (store, key) => withStore(store, 'readonly', (s) => promisify(s.get(key)));
export const getAll = (store) => withStore(store, 'readonly', (s) => promisify(s.getAll()));
export const put = (store, value, key) =>
  withStore(store, 'readwrite', (s) => promisify(key === undefined ? s.put(value) : s.put(value, key)));
export const del = (store, key) => withStore(store, 'readwrite', (s) => promisify(s.delete(key)));
export const clear = (store) => withStore(store, 'readwrite', (s) => promisify(s.clear()));

/** 全ストアを1つのトランザクションで置き換える(JSON読み込み・全削除で使う) */
export async function replaceAll({ settings, urgeEvents, dailyLogs }) {
  const db = await openDB();
  const names = [STORES.kv, STORES.urgeEvents, STORES.dailyLogs];
  return new Promise((resolve, reject) => {
    const tx = db.transaction(names, 'readwrite');
    const kv = tx.objectStore(STORES.kv);
    const ev = tx.objectStore(STORES.urgeEvents);
    const dl = tx.objectStore(STORES.dailyLogs);
    kv.clear();
    ev.clear();
    dl.clear();
    if (settings) kv.put(settings, 'settings');
    for (const e of urgeEvents || []) ev.put(e);
    for (const l of dailyLogs || []) dl.put(l);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}
