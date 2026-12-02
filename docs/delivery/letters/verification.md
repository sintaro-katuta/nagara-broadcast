# 検証（作業中）

- `node --test tests/weekly-letters.test.mjs tests/letters-api.test.mjs tests/letters.test.mjs tests/weekly-personas.test.mjs tests/weekly-production.test.mjs tests/account-ui.test.mjs`：38件成功。
- SQLite を使った受信、アカウント ID の混入拒否、管理者権限、削除、同日の再実行、90日削除を確認。
- CLI のヘルプはツール無効化フラグを受け付けたが、実際のモデル実行時にツールが利用不可になることは未確認。
- 制限フラグを付けた Codex の実起動と簡単な応答は成功。隔離ディレクトリで無害なコマンド実行を要求した際は `NO_TOOL` と返り、実行ツール呼び出しは記録されなかった。あらゆる操作や投稿中の指示への耐性を証明するものではない。
- `npm test`：169件成功（マイグレーション前チェックを更新後）。
- 送信画面のテストでは Cookie を送らないことと、送信エラー時に入力が保持されることを確認。
- 実 Cloudflare D1、ブラウザ操作、実際の番組制作、公開後の自動削除は未確認。総合テスト完了までは機能を有効にしない。
