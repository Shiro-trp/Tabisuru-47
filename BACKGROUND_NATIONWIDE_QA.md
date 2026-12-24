# 全国600拠点 背景登録・品質確認

更新日: 2026-12-24

## 登録状況
- 交通拠点600件に対し、ID単位の手続き型背景定義600件を登録。
- 地域・拠点種別・地形・都市規模・背景ファミリーを各拠点に保持。
- 個別制作の背景イラスト画像は0件。手続き型背景登録と画像登録は区別する。

## 今回の分類修正
都市規模の誤判定、都市部駅への田園背景、平野都市への山間背景などを中心に35件の拠点分類を補正。
- 背景ファミリー: {"major-city-urban-fabric":44,"regional-town-or-landscape":10,"regional-city-urban-fabric":313,"rural-station-landscape":54,"mountain-valley-settlement":56,"island-landscape":9,"airport-terminal-and-runway":16,"coastal-ferry-harbor":50,"coastal-tourism-area":14,"mountain-tourism-area":8,"island-ferry-harbor":16,"coastal-town":10}

## 自動チェック
- ノード数: 600
- 背景定義: 600
- 重複ID・未割当ID・不明ファミリー: 0
- JavaScript構文チェック: 合格
- 背景レンダラー: manifest.hubBackgrounds を拠点IDで参照し、個別プロトタイプ画像へのフォールバックにも対応。

## 未完了
- 個別イラスト画像600件の制作・登録。
- 実ブラウザでの全600拠点のスクリーンショット取得・目視比較。
- ランドマークの現地資料との照合。

これらを完了するまでは、完成版のバージョン番号を更新しない。
