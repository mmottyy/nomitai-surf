# AGENTS.md

このリポジトリで作業するときの約束です。

1. 画面・README・meta説明・manifest に、`scripts/check-wording.mjs` の `BANNED` にある言葉を使わない(例外は `src/constants.js` の `DISCLAIMER` だけ)。
2. データを端末の外に出さない。`fetch`・`XMLHttpRequest`・`sendBeacon`・アクセス解析・Cookie・外部CDN(フォント含む)は使わない。
3. チェックインで体調の項目にチェックがあれば、必ずタイマーより先に体調サポート画面(S5)を出す。
4. 命令口調・説教・連続日数の強調をしない。
5. 新しいフレームワークは足さない。依存を足すときは理由を PR に書く。

変更したら `npm run check` を通してからコミットする。
