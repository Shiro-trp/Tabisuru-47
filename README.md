# 旅する47 | TABISURU 47

日本全国47都道府県を舞台にした、ひとり旅シミュレーションゲーム。

## 開発状況

現在はタイトル画面・初期設定画面など、ゲームの土台を制作中です。

## 技術構成

- HTML
- CSS
- JavaScript
- IndexedDB（旅行データ・記録の保存に使用予定）

## ファイル構成

- `index.html` — アプリの画面構造
- `style.css` — デザイン・レイアウト
- `script.js` — 画面遷移・設定処理
- `assets/backgrounds/` — タイトル画面の背景画像
- `data/transport-nodes.json` — 駅・港・空港などの交通拠点データ（現在は新潟県の主要拠点を先行登録）

## ローカルでの確認

`index.html` をブラウザで開くと確認できます。

## GitHub Pages

GitHubリポジトリの Settings → Pages から、Deploy from a branch を選び、`main` ブランチの `/ (root)` を公開元に設定してください。


## 交通データについて

`data/transport-nodes.json` に交通拠点を登録します。各地点は一意の `id`、名称、種別、都道府県、市区町村、地方、運営者、接続路線、参照元URLを持ちます。時刻表・運賃・全駅の網羅はまだ未実装です。実際のダイヤや運賃を追加する際は、運行事業者の最新情報を別途確認してください。


## 全国マップ

- `assets/maps/japan-prefectures.svg` — 47都道府県の境界を持つSVG地図。都道府県をタップして個別画面へ進みます。
- 地図形状データ：four4to6/47-prefectures の `prefectures.geojson`（同リポジトリのREADMEに記載された地図蔵の都道府県ポリゴンデータをもとにしています）。
- 地図は現在、全国表示と都道府県選択に対応。駅・港・空港の地図上の正確な位置表示や路線描画は今後追加します。
