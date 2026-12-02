# 運用（公開前・作業中）

`LETTERS_ENABLED` は移行前には無効にしておく。`Apply letters migration` ワークフローが main の現行コミット、既存の移行履歴、未適用が `0019_letters.sql` のみであることを確認してから適用し、適用後にスキーマを確認する。公開後は送信・権限・削除・定期処理・制作を検証する。

機能を有効にする場合は Worker の `LETTERS_ENABLED=true` と制作プロセスの `RADIO_LETTERS_ENABLED=true`、または `data/weekly/letters-enabled` ファイルを使う。制作側は既存の `data/weekly/cloud.json` と `data/weekly/upload-secret` を使う。毎時の定期処理は90日経過した投稿を削除する。削除は生成済み台本や配信済み音声・字幕、バックアップからの除去を意味しない。

停止時は Worker と制作側の設定を無効にする。既存の投稿テーブルと生成済み成果物は残るため、削除が必要な場合は対象とバックアップの保持期間を確認して別途対応する。投稿が含まれる制作履歴を扱う限り `data/weekly/letter-history.flag` は保持し、制限された制作を継続する。
