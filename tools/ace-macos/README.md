# Apple Silicon 用の依存関係

対象は、このリポジトリの補助ツールが使う macOS arm64、Python 3.12 の環境です。検証時の外部チェックアウトは `data/ace-step` の `ca1e85fe9430179831e6bc6be790c332190a3866` です。元の `uv.lock` には他のOS向けの指定も含まれるため、ここにMac用の依存関係を固定しています。外部チェックアウト内での通常の `uv sync` はこの設定を上書きします。

## 復元と検証

補助ツールを停止し、必要な場合は既存の `data/ace-step/.venv` を別の場所に退避します。プロジェクト直下で、信頼できる Python 3.12 と uv を使います。仮想環境は作り直せます。外部ソース、モデル、ユーザーデータはこの手順に含まれません。

```sh
UV_PROJECT_ENVIRONMENT="$PWD/data/ace-step/.venv" \
  data/ace-uv/bin/uv sync --project tools/ace-macos --locked --python 3.12 --no-build
data/ace-step/.venv/bin/python -I -B tools/ace-macos/prepare.py
data/ace-uv/bin/uv pip check --python data/ace-step/.venv/bin/python
data/ace-step/.venv/bin/python -I -B -m unittest discover -s tools/ace-macos
```

`prepare.py` はこの仮想環境に外部ソースを参照する相対パスを追加します。また、`pytorch-wavelets 1.3.0` 内で、setuptools が提供しなくなった `pkg_resources` の呼び出しを標準の `importlib.resources` に変えます。変更前後の SHA-256 を照合し、インストール記録も更新します。ほかの版やローカル編集があれば停止します。パッケージを更新する際は上流での対応を確認し、不要になった置き換えとそのテストを一緒に外してください。

## 既知の制約

PyTorch 2.15 と Transformers 5 は外部チェックアウトの旧指定と異なります。依存関係とモジュール読み込み、同梱リソースの読み取りを検証しました。実データを用いた処理、Windows、Linux、学習用途は未検証です。Pillow 13.0.0 には [修正版未公開の ImageMath の問題](https://github.com/advisories/GHSA-rr9w-vmjp-9cg9) があります。未検証の画像や演算式を ImageMath に渡さず、修正版公開後にロックファイルと仮想環境を更新してください。
