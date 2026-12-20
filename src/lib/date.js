// 端末のローカル時刻で日付を扱うための小さな関数群。

const pad = (n) => String(n).padStart(2, '0');

/** Date → 'YYYY-MM-DD'(ローカル日付) */
export function toLocalDate(date) {
  const d = date instanceof Date ? date : new Date(date);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** 'YYYY-MM-DD' → ローカル時刻0時の Date */
export function parseLocalDate(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function isValidLocalDate(ymd) {
  if (typeof ymd !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return false;
  return toLocalDate(parseLocalDate(ymd)) === ymd;
}

export function addDays(ymd, days) {
  const d = parseLocalDate(ymd);
  d.setDate(d.getDate() + days);
  return toLocalDate(d);
}

/** その日を含む週の月曜日('YYYY-MM-DD') */
export function weekStartOf(ymd) {
  const d = parseLocalDate(ymd);
  const offset = (d.getDay() + 6) % 7; // 月曜=0 … 日曜=6
  d.setDate(d.getDate() - offset);
  return toLocalDate(d);
}

/** ISO8601 の日時 → その時点のローカル日付 */
export function isoToLocalDate(iso) {
  return toLocalDate(new Date(iso));
}
