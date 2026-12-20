# 飲みたいサーフ

断酒・減酒を決めた人が、飲みたい気持ちが来た瞬間にワンタップで開き、15分だけ波をやり過ごすための Web アプリ(PWA)です。
気休めと、思い直すきっかけを渡すための、セルフケアと記録の道具です。医療機器ではありません。

## 大事にしていること

- **記録は端末の外に出ません。** 保存先はこの端末の IndexedDB だけです。外部への通信・アクセス解析・Cookie・外部CDN(フォント含む)は使いません。通信するのは、このアプリ自身の静的ファイルを読み込むときだけです。
- **体のサインが先。** チェックインで体調の項目に1つでもチェックがあると、タイマーより先に体調サポートの画面を出します。
- **責めない。** 命令口調や説教はしません。連続日数(ストリーク)は表示しません。

## 構成

| パス | 内容 |
|---|---|
| `public/` | `index.html`・`styles.css`・`manifest.webmanifest`・アイコン・`_headers`(CSP など) |
| `src/` | アプリ本体(ES Modules、ビルド不要の素の JavaScript) |
| `src/sw.js` | Service Worker。ビルド時にキャッシュ対象の一覧を書き込む |
| `src/lib/` | 計算・集計・保存などの処理(画面に依存しない) |
| `src/ui/` | 画面 |
| `scripts/` | ビルドと各種チェック |
| `test/` | `node --test` のテスト |
| `wrangler.jsonc` | Cloudflare Workers の設定。`dist/` を静的配信するだけで、API はありません |

フレームワークは使っていません。依存は開発用の `wrangler` だけです。

## 使い方

```bash
npm install
```

```bash
npm run dev       # dist/ を作って wrangler dev で起動
```

```bash
npm run preview   # wrangler を使わずに手元で確認(http://localhost:8788)
```

```bash
npm run deploy    # Cloudflare Workers に配信
```

## チェック

```bash
npm run check     # 下の3つをまとめて実行
```

- `npm test` … 純アルコール量の計算、週ごとの集計、画面の分岐、タイマーの残り時間と再開
- `npm run check:wording` … `src`・`public`・`README.md` に、使わないと決めた言葉がないか確かめる(免責文の定数 `DISCLAIMER` だけ対象外)。言葉の一覧は `scripts/check-wording.mjs` にあります
- `npm run check:network` … `src`・`public` に `fetch`・`XMLHttpRequest`・`sendBeacon`・外部URL などがないか確かめる(Service Worker が自分のファイルを取りに行く行だけ対象外)

## アイコン

`public/icon.svg`(単色の波マーク)から PNG を作ります。Playwright の Chromium が必要です。

```bash
node scripts/make-icons.mjs
```

## 免責

このアプリはセルフケアと記録のための道具で、医療機器ではありません。体調に不安があるときは、医療機関に相談してください。
