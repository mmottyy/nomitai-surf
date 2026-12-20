// 純アルコール量(g)= ml × 度数(%) / 100 × 0.8

export const round1 = (x) => Math.round((x + Number.EPSILON) * 10) / 10;

/** 1杯分の純アルコール量(丸めない) */
export function drinkAlcoholG({ ml, abv }) {
  return (Number(ml) * Number(abv)) / 100 * 0.8;
}

/** その日の合計。合計してから小数1桁に丸める */
export function pureAlcoholG(drinks) {
  return round1((drinks || []).reduce((sum, d) => sum + drinkAlcoholG(d), 0));
}

/** 毎日の記録を作る。飲まなかった日は drinks を空にする */
export function buildDailyLog({ date, drank, drinks = [], note }) {
  const list = drank ? drinks.map((d) => ({ kind: String(d.kind), ml: Number(d.ml), abv: Number(d.abv) })) : [];
  const log = { date, drank: Boolean(drank), drinks: list, pureAlcoholG: pureAlcoholG(list) };
  const trimmed = (note || '').trim();
  if (trimmed) log.note = trimmed;
  return log;
}

/**
 * 自由入力の文字列から1杯分を作る。量や度数が空欄なら null(空欄を 0 として扱わない)。
 * 度数に「0」とはっきり入れた場合は 0% として受け付ける。
 */
export function parseDrinkInput({ kind, ml, abv }) {
  const k = String(kind ?? '').trim();
  const m = String(ml ?? '').trim();
  const a = String(abv ?? '').trim();
  if (k === '' || m === '' || a === '') return null;
  const d = { kind: k, ml: Number(m), abv: Number(a) };
  return isValidDrinkInput(d) ? d : null;
}

export function isValidDrinkInput({ kind, ml, abv }) {
  return String(kind || '').trim() !== '' && Number.isFinite(ml) && ml > 0 && ml <= 10_000 && Number.isFinite(abv) && abv >= 0 && abv <= 100;
}
