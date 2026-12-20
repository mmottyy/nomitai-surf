// JSON の書き出し・読み込み(検証つき)と、CSV の書き出し。
import { isValidLocalDate } from './date.js';
import { pureAlcoholG } from './alcohol.js';
import { MAX_REASONS, TIMER_MAX_MINUTES, TIMER_MIN_MINUTES } from '../constants.js';

export const BACKUP_APP = 'nomitai-surf';
export const BACKUP_VERSION = 1;

export function makeBackup({ settings, urgeEvents, dailyLogs }, now = new Date()) {
  return { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: now.toISOString(), settings, urgeEvents, dailyLogs };
}

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isStr = (v) => typeof v === 'string';
const isIso = (v) => isStr(v) && !Number.isNaN(Date.parse(v));
const isIntensity = (v) => Number.isInteger(v) && v >= 0 && v <= 10;
const isStrArray = (v) => Array.isArray(v) && v.every(isStr);
const OUTCOME_SET = new Set(['not_drank', 'drank', 'undecided']);

function checkSettings(s, errors) {
  if (!isObj(s)) return errors.push('settings がありません');
  if (!['abstain', 'reduce'].includes(s.goal)) errors.push('settings.goal が不正です');
  if (!isStrArray(s.reasons) || s.reasons.length > MAX_REASONS) errors.push('settings.reasons が不正です');
  if (!Number.isInteger(s.timerMinutes) || s.timerMinutes < TIMER_MIN_MINUTES || s.timerMinutes > TIMER_MAX_MINUTES) errors.push('settings.timerMinutes が不正です');
  if (!['A', 'B'].includes(s.currentPhase)) errors.push('settings.currentPhase が不正です');
  if (s.disclaimerAcceptedAt !== undefined && !isIso(s.disclaimerAcceptedAt)) errors.push('settings.disclaimerAcceptedAt が不正です');
}

function checkEvent(e, i, errors) {
  const p = `urgeEvents[${i}]`;
  if (!isObj(e)) return errors.push(`${p} が不正です`);
  if (!isStr(e.id) || !e.id) errors.push(`${p}.id が不正です`);
  if (!isIso(e.startedAt)) errors.push(`${p}.startedAt が不正です`);
  if (!isIntensity(e.intensityBefore)) errors.push(`${p}.intensityBefore が不正です`);
  if (!isStrArray(e.tags)) errors.push(`${p}.tags が不正です`);
  if (!isStrArray(e.bodySigns)) errors.push(`${p}.bodySigns が不正です`);
  if (!['A', 'B'].includes(e.phase)) errors.push(`${p}.phase が不正です`);
  if (!Number.isInteger(e.timerMinutes) || e.timerMinutes < 0 || e.timerMinutes > TIMER_MAX_MINUTES) errors.push(`${p}.timerMinutes が不正です`);
  if (typeof e.timerCompleted !== 'boolean') errors.push(`${p}.timerCompleted が不正です`);
  if (e.timerStartedAt !== undefined && !isIso(e.timerStartedAt)) errors.push(`${p}.timerStartedAt が不正です`);
  if (e.endedAt !== undefined && !isIso(e.endedAt)) errors.push(`${p}.endedAt が不正です`);
  if (e.intensityAfter !== undefined && !isIntensity(e.intensityAfter)) errors.push(`${p}.intensityAfter が不正です`);
  if (e.outcome !== undefined && !OUTCOME_SET.has(e.outcome)) errors.push(`${p}.outcome が不正です`);
  if (e.note !== undefined && !isStr(e.note)) errors.push(`${p}.note が不正です`);
}

function checkLog(l, i, errors) {
  const p = `dailyLogs[${i}]`;
  if (!isObj(l)) return errors.push(`${p} が不正です`);
  if (!isValidLocalDate(l.date)) errors.push(`${p}.date が不正です`);
  if (typeof l.drank !== 'boolean') errors.push(`${p}.drank が不正です`);
  if (!Array.isArray(l.drinks) || !l.drinks.every((d) => isObj(d) && isStr(d.kind) && Number.isFinite(d.ml) && d.ml >= 0 && Number.isFinite(d.abv) && d.abv >= 0 && d.abv <= 100)) {
    errors.push(`${p}.drinks が不正です`);
  }
  if (!Number.isFinite(l.pureAlcoholG) || l.pureAlcoholG < 0) errors.push(`${p}.pureAlcoholG が不正です`);
  if (l.note !== undefined && !isStr(l.note)) errors.push(`${p}.note が不正です`);
}

const pick = (obj, keys) => Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));
const EVENT_KEYS = ['id', 'startedAt', 'intensityBefore', 'tags', 'bodySigns', 'phase', 'timerMinutes', 'timerStartedAt', 'timerCompleted', 'endedAt', 'intensityAfter', 'outcome', 'note'];
const LOG_KEYS = ['date', 'drank', 'drinks', 'pureAlcoholG', 'note'];
const SETTINGS_KEYS = ['goal', 'reasons', 'timerMinutes', 'currentPhase', 'disclaimerAcceptedAt'];

/**
 * 読み込んだ JSON を検証する。
 * 戻り値: { ok: true, data } か { ok: false, errors }
 * data は決まった項目だけを取り出したもの(知らない項目は捨てる)。純アルコール量は drinks から計算し直す。
 */
export function validateBackup(json) {
  const errors = [];
  if (!isObj(json)) return { ok: false, errors: ['JSON の形が違います'] };
  if (json.app !== BACKUP_APP) errors.push('このアプリで書き出したファイルではないようです');
  if (json.version !== BACKUP_VERSION) errors.push(`対応していない版です(version: ${json.version})`);
  checkSettings(json.settings, errors);
  if (!Array.isArray(json.urgeEvents)) errors.push('urgeEvents がありません');
  else json.urgeEvents.forEach((e, i) => checkEvent(e, i, errors));
  if (!Array.isArray(json.dailyLogs)) errors.push('dailyLogs がありません');
  else json.dailyLogs.forEach((l, i) => checkLog(l, i, errors));

  if (Array.isArray(json.urgeEvents)) {
    const ids = json.urgeEvents.map((e) => e?.id);
    if (new Set(ids).size !== ids.length) errors.push('urgeEvents の id が重複しています');
  }
  if (Array.isArray(json.dailyLogs)) {
    const dates = json.dailyLogs.map((l) => l?.date);
    if (new Set(dates).size !== dates.length) errors.push('dailyLogs の date が重複しています');
  }
  if (errors.length) return { ok: false, errors };

  return {
    ok: true,
    data: {
      settings: pick(json.settings, SETTINGS_KEYS),
      urgeEvents: json.urgeEvents.map((e) => pick(e, EVENT_KEYS)),
      dailyLogs: json.dailyLogs.map((l) => {
        const log = pick(l, LOG_KEYS);
        log.drinks = l.drinks.map((d) => ({ kind: d.kind, ml: d.ml, abv: d.abv }));
        log.pureAlcoholG = pureAlcoholG(log.drinks);
        return log;
      }),
    },
  };
}

// ---- CSV ----

function csvCell(v) {
  if (v === undefined || v === null) return '';
  const s = String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export function toCsv(header, rows) {
  return [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

export function urgeEventsCsv(events) {
  const header = ['id', 'startedAt', 'intensityBefore', 'tags', 'bodySigns', 'phase', 'timerMinutes', 'timerStartedAt', 'timerCompleted', 'endedAt', 'intensityAfter', 'outcome', 'note'];
  return toCsv(header, events.map((e) => [
    e.id, e.startedAt, e.intensityBefore, e.tags.join('|'), e.bodySigns.join('|'), e.phase, e.timerMinutes,
    e.timerStartedAt, e.timerCompleted, e.endedAt, e.intensityAfter, e.outcome, e.note,
  ]));
}

export function dailyLogsCsv(logs) {
  const header = ['date', 'drank', 'drinks', 'pureAlcoholG', 'note'];
  return toCsv(header, logs.map((l) => [
    l.date, l.drank, l.drinks.map((d) => `${d.kind} ${d.ml}ml ${d.abv}%`).join('|'), l.pureAlcoholG, l.note,
  ]));
}
