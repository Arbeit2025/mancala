# Dependabot PR の自動マージ

`.github/workflows/dependabot-auto-merge.yml` は、Dependabot が開いた非 Draft の PR に
自動マージ（auto-merge）を設定します。対象は全部の更新（メジャー更新を含む）です。

## 前提設定（リポジトリ側で1回だけ）

1. Settings → General → Pull Requests で **Allow auto-merge** を有効にする
2. 同じ画面でマージ方式（Merge commits）を許可する

## 滞留対策

- auto-merge の有効化は一時的な API エラーに備えて最大3回リトライします。
- 1日1回のスイープ（04:23 UTC）で、auto-merge 未設定のまま残っている
  Dependabot PR を拾い直します。
