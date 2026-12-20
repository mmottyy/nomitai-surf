import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDailyLog, drinkAlcoholG, isValidDrinkInput, parseDrinkInput, pureAlcoholG } from '../src/lib/alcohol.js';
import { DRINK_PRESETS } from '../src/constants.js';

test('1杯の純アルコール量 = ml × abv / 100 × 0.8', () => {
  assert.equal(pureAlcoholG([{ kind: 'ビール', ml: 350, abv: 5 }]), 14);
  assert.equal(pureAlcoholG([{ kind: 'ビール', ml: 500, abv: 5 }]), 20);
  assert.equal(pureAlcoholG([{ kind: '缶チューハイ', ml: 350, abv: 7 }]), 19.6);
  assert.equal(pureAlcoholG([{ kind: '缶チューハイ', ml: 500, abv: 9 }]), 36);
  assert.equal(pureAlcoholG([{ kind: '日本酒1合', ml: 180, abv: 15 }]), 21.6);
  assert.equal(pureAlcoholG([{ kind: 'ワイン1杯', ml: 120, abv: 12 }]), 11.5); // 11.52
  assert.equal(pureAlcoholG([{ kind: 'ウイスキーダブル', ml: 60, abv: 40 }]), 19.2);
});

test('プリセットはすべて計算できる', () => {
  for (const p of DRINK_PRESETS) assert.ok(drinkAlcoholG(p) > 0);
});

test('合計してから小数1桁で丸める', () => {
  // 11.52 + 11.52 = 23.04 → 23(先に丸めると 11.5 + 11.5 = 23.0 で同じだが、3杯だと差が出る)
  const wine = { kind: 'ワイン1杯', ml: 120, abv: 12 };
  assert.equal(pureAlcoholG([wine, wine, wine]), 34.6); // 34.56
  assert.equal(pureAlcoholG([]), 0);
  assert.equal(pureAlcoholG([{ kind: 'x', ml: 333, abv: 5.5 }]), 14.7); // 14.652
});

test('buildDailyLog:飲まなかった日は drinks を空にする', () => {
  const log = buildDailyLog({ date: '2026-12-20', drank: false, drinks: [{ kind: 'ビール', ml: 350, abv: 5 }], note: '' });
  assert.deepEqual(log, { date: '2026-12-20', drank: false, drinks: [], pureAlcoholG: 0 });
  const log2 = buildDailyLog({ date: '2026-12-20', drank: true, drinks: [{ kind: 'ビール', ml: 350, abv: 5 }, { kind: 'ビール', ml: 500, abv: 5 }], note: ' 2本 ' });
  assert.equal(log2.pureAlcoholG, 34);
  assert.equal(log2.note, '2本');
});

test('自由入力のチェック', () => {
  assert.equal(isValidDrinkInput({ kind: 'ハイボール', ml: 350, abv: 7 }), true);
  assert.equal(isValidDrinkInput({ kind: '', ml: 350, abv: 7 }), false);
  assert.equal(isValidDrinkInput({ kind: 'x', ml: 0, abv: 7 }), false);
  assert.equal(isValidDrinkInput({ kind: 'x', ml: 100, abv: 101 }), false);
  assert.equal(isValidDrinkInput({ kind: 'x', ml: NaN, abv: 5 }), false);
});

test('自由入力:空欄は 0 として扱わず受け付けない。はっきり入れた 0% は受け付ける', () => {
  assert.equal(parseDrinkInput({ kind: 'ハイボール', ml: '350', abv: '' }), null);
  assert.equal(parseDrinkInput({ kind: 'ハイボール', ml: '350', abv: '  ' }), null);
  assert.equal(parseDrinkInput({ kind: 'ハイボール', ml: '', abv: '7' }), null);
  assert.equal(parseDrinkInput({ kind: ' ', ml: '350', abv: '7' }), null);
  assert.deepEqual(parseDrinkInput({ kind: ' ハイボール ', ml: '350', abv: '7' }), { kind: 'ハイボール', ml: 350, abv: 7 });
  assert.deepEqual(parseDrinkInput({ kind: 'ノンアル', ml: '350', abv: '0' }), { kind: 'ノンアル', ml: 350, abv: 0 });
  assert.equal(parseDrinkInput({ kind: 'x', ml: '350', abv: 'abc' }), null);
});
