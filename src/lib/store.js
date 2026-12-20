// 画面から使う保存処理。IndexedDB の上に、このアプリのデータ型をのせる。
import * as db from './db.js';
import { DEFAULT_SETTINGS } from '../constants.js';

const { kv, urgeEvents, dailyLogs } = db.STORES;

export async function loadSettings() {
  const s = await db.get(kv, 'settings');
  return s ? { ...DEFAULT_SETTINGS, ...s } : null;
}
export const saveSettings = (settings) => db.put(kv, settings, 'settings');

/** 進行中の流れ(どの衝動の記録の、どの画面にいるか) */
export const loadActive = () => db.get(kv, 'active');
export const saveActive = (active) => db.put(kv, active, 'active');
export const clearActive = () => db.del(kv, 'active');

export const getEvent = (id) => db.get(urgeEvents, id);
export const saveEvent = (event) => db.put(urgeEvents, event);
export async function listEvents() {
  const all = await db.getAll(urgeEvents);
  return all.sort((a, b) => a.startedAt.localeCompare(b.startedAt));
}

export const getDailyLog = (date) => db.get(dailyLogs, date);
export const saveDailyLog = (log) => db.put(dailyLogs, log);
export async function listDailyLogs() {
  const all = await db.getAll(dailyLogs);
  return all.sort((a, b) => a.date.localeCompare(b.date));
}

export async function exportAll() {
  const [settings, events, logs] = await Promise.all([loadSettings(), listEvents(), listDailyLogs()]);
  return { settings, urgeEvents: events, dailyLogs: logs };
}

export const replaceAll = (data) => db.replaceAll(data);
export const deleteAll = () => db.replaceAll({ settings: null, urgeEvents: [], dailyLogs: [] });
