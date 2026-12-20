import test from 'node:test';
import assert from 'node:assert/strict';
import { findBanned } from '../scripts/check-wording.mjs';
import { findNetwork } from '../scripts/check-network.mjs';

test('check:wording は禁止語を見つけ、DISCLAIMER の定数だけ見逃す', () => {
  assert.equal(findBanned("export const DISCLAIMER = '診断や治療はできません。';").length, 0);
  assert.equal(findBanned("const x = '治療の代わり';").length, 1);
  assert.equal(findBanned('気分が改善する').length, 1);
  assert.equal(findBanned('波をやり過ごす').length, 0);
});

test('check:network は外部通信を見つける', () => {
  assert.equal(findNetwork("fetch('/api')").length, 1);
  assert.equal(findNetwork('new XMLHttpRequest()').length, 1);
  assert.equal(findNetwork('navigator.sendBeacon(u, d)').length, 1);
  assert.equal(findNetwork('document.cookie = "a=1"').length, 1);
  assert.equal(findNetwork('<link href="https://fonts.example.com/x.css">').length, 1);
  assert.equal(findNetwork('@import url(//cdn.example.com/a.css);').length, 1);
  assert.equal(findNetwork("const NS = 'http://www.w3.org/2000/svg';").length, 0);
  assert.equal(findNetwork('// コメント:自分のオリジンだけ').length, 0);
});

test('Service Worker の自分のファイル取得だけは除外できる', () => {
  const line = 'return fetch(req); // network-check: allow-same-origin';
  assert.equal(findNetwork(line, { allowSameOrigin: true }).length, 0);
  assert.equal(findNetwork(line).length, 1); // sw.js 以外では除外しない
});
