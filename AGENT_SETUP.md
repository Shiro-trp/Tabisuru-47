# GitHub AI agents for 旅する47

## 自動化フロー

1. **毎日 06:00 JST** — `Daily Browser QA` が独立したPlaywrightコンテキスト4環境で点検する。
2. **毎日 06:30 JST** — `daily-qa-analysis` が最新のQA結果を読み、日本語の分析Issueを作る。
3. **毎朝 06:45 JST** — `qa-bug-fixer` が最新の分析Issueを確認する。明確な低リスク不具合だけを修正し、Draft PRを最大1件作る。判断不能・高リスク・環境障害なら変更しない。
4. **毎朝 07:00 JST** — `pull-request-review` が直近24時間以内に更新された `bug` ラベル付きPRを独立レビューし、指摘・CI・セーブデータ影響をPRコメントにまとめる。
5. **人間の承認** — 人間が差分・テスト・レビューを確認してマージする。AIは承認・マージ・リリース・デプロイを行わない。

## モバイルでのコンパイル

- `Compile Agentic Workflows (mobile setup)` はGitHub Actions上で公式 `gh-aw` CLIを実行する。
- ソースはdefault branchから取得し、全ての `.github/workflows/*.md` をstrict modeでコンパイルする。
- 生成した `.lock.yml` は実行ごとの専用ブランチ `agentic/compiled-workflows-<run number>` に保存する。
- 生成ブランチからdefault branchへのPRを作り、人間が確認してマージする。mainへの直接pushはしない。
- 必要なSecretは `COPILOT_GITHUB_TOKEN`（Copilotの推論用）と `GH_WORKFLOW_TOKEN`（コンパイル成果物を専用ブランチへ保存するため）。トークンをIssue・PR・チャット・ファイルへ貼らない。
- Copilot FreeのAIクレジットには上限がある。上限到達時は停止し、追加課金を有効にしない。

## 安全制限

- プレイヤーの実データ、実ブラウザプロファイル、永続ストレージを使わない。セーブデータの削除・初期化・上書き・移行は禁止。
- 賭博、賭け、ベッティング、カジノ、金銭を伴う予測市場の機能は調査・テスト・変更しない。
- ゲームルール、難易度、報酬、確率、交通網、路線、駅、時刻表、運賃、所要時間、大規模データは明示的な人間の許可なしに変更しない。
- 依存関係、アーキテクチャ、ビルド、ワークフロー、エージェント、セキュリティ設定は自動修正しない。
- 不明確な場合は変更せず、根拠と判断事項を報告する。
- AIはmainへpushしない。force-push、自己マージ、release、deployは禁止。
- テスト・文書・エージェント設定のみの変更ではゲームバージョンを上げない。

## Agent files

- `.github/agents/qa-analyst.agent.md`: 読み取り専用QA分析
- `.github/agents/bug-fixer.agent.md`: 制限付き低リスク修正
- `.github/agents/code-reviewer.agent.md`: 独立した読み取り専用PRレビュー
- `.github/agents/release-auditor.agent.md`: リリース準備の読み取り専用確認

## Workflow source files

- `.github/workflows/daily-qa-analysis.md`
- `.github/workflows/qa-bug-fixer.md`
- `.github/workflows/pull-request-review.md`

各Markdown workflowと生成された `.lock.yml` の両方をレビューしてから有効化すること。
