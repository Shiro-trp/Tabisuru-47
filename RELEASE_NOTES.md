# v1.8.6 — 2026-12-29

飛行機での移動中に体力切れによるゲームオーバーが発生しないよう調整。

- 飛行機での移動完了時は体力を最低1保証し、到着時の体力切れによる強制終了を防止。
- 対象は航空機移動のみ。到着後の通常行動や、ほかの交通機関の体力ルールは従来どおり。
- セーブデータ形式・保存キーは変更なし。

---

# v1.8.5 — 2026-12-29

長距離フェリーの体力消耗を距離に応じて軽減。

- フェリーは航行距離が100kmを超えると、距離が長いほど移動中の疲労倍率を段階的に軽減。
- 長距離航路ほど船内で休める時間が長い想定とし、疲労倍率は最大65%軽減（通常の35%）まで。
- 短距離フェリーや鉄道・バス・航空機・タクシーなど、ほかの交通機関の疲労計算には影響なし。
- セーブデータ形式・保存キーは変更なし。

---

# v1.8.4 — 2026-12-29\n\n日帰り温泉の回復量と、一時的な運転見合わせ後の列車検索を修正。\n\n- 日帰り温泉の体力回復量を+20に変更（営業時間06:00〜18:00、60分利用は維持）。\n- 一時的な運転見合わせでは、再開見込み時刻より前の便を除外し、再開時刻以降の便を再開直後の遅延を加味して検索するよう修正。\n- 再開後180分を経過した便は通常運行として扱い、待機後に「本日の電車は終了しました」と誤表示されるケースを防止。\n- セーブデータ形式・保存キーは変更なし。\n\n---\n\n# v1.8.3 — 2026-12-29

タクシーの時間制限撤廃と、体力・満腹度の回復上限を施設・食事ごとに整理。

- タクシーは鉄道の運行時間に関係なく24時間いつでも利用可能。
- 日帰り温泉は06:00〜18:00営業（60分利用・1,200円・体力+32）。営業時間内に利用を終えられる場合のみ選択可能。
- 日帰り温泉の体力回復上限を200に設定。無料休憩スペースの最大回復量（+28）を下回らないよう+32に調整。
- 通常の食事・一般宿泊・通常休憩は、体力100・満腹度10を回復上限とする。すでに上限を超えている場合は値を減らさず、それ以上の回復を行わない。
- 高級旅館・温泉宿泊は体力200・満腹度20まで回復可能。2,600円以上の高級料理は満腹度20まで回復可能。
- 回復上限を施設・食事の利用ごとに判定し、過去に上限拡張を利用した後も通常施設で上限を超えて回復しないよう修正。
- セーブデータ形式・保存キーは変更なし。

---

# v1.8.2 — 2026-12-29

温泉地での宿泊・日帰り入浴を利用しやすく改善。

- 温泉地の宿泊施設を通常の宿泊施設一覧とは別枠で補完し、既存の宿泊施設が3件ある拠点でも温泉宿を選べるよう変更。
- 既存の温泉宿泊施設も温泉施設として正しく判定し、施設を開くと日帰り温泉と宿泊の両方を選択可能。
- 日帰り温泉は60分・1,200円で利用でき、体力回復量を+20から+10へ調整。
- 温泉街・温泉郷の名称でも温泉宿の補完対象とし、スキー場そのもの・温泉公園は誤判定しないよう整理。
- 既存セーブデータの形式・保存キーは変更なし。

---

# v1.8.1 — 2026-12-29

スタンプラリー報酬の増額と、快速・新快速の運賃を普通列車と同額に修正。

- 都道府県スタンプ：5県 10,000円、10県 25,000円、20県 60,000円、30県 120,000円、47県 250,000円。
- テーマ別スタンプ：3か所 5,000円、5か所 15,000円、8か所 30,000円。
- 報酬の表示額と実際の獲得額を統一。
- 快速・新快速・快速エアポートの追加料金を撤廃。普通列車と同じ基本運賃で乗車可能。
- 既に獲得済みの報酬は再付与せず、セーブデータ形式も変更なし。

---

# v1.8.0 — 2026-12-29

全国の鉄道路線・上下線サービスの整合性を再点検し、列車の速達性に応じた料金体系へ更新。

- 全375路線に運行サービスが登録され、上下両方向のサービスが存在することを確認。全1,247サービスの路線参照・停車拠点参照を検査。
- 新幹線の速達区分（速達・準速達・各駅停車・短区間）を所要時間と特急料金の両方に反映。
- 在来線は普通 < 快速・空港快速 < 新快速 < 特急 < 寝台特急の順で、同一区間・同条件の料金が高くなるよう追加料金を設定。
- 既存の路線・停車駅・発車時刻・上下線ダイヤは変更せず、交通サービスデータのバージョンを更新。
- 既存セーブデータ形式・保存キーは変更なし。

---

# v1.6.0
- 全国582拠点・943件の観光地データを再点検。
- 汎用テンプレート説明文343件に加え、港・空港・島しょ部などで重複していた説明文71件を個別化（計414件）。観光地943件の説明文がすべて個別文になっていることを確認。
- 観光地ID、営業時間、料金、アクセス、季節条件、セーブデータ形式は変更せず、説明文のみを更新。
- ラーメン・ダムのテーマ別スタンプラリー、テーマ専用アイコン、喜多方駅・磐越西線の上下普通列車を収録。

## v1.3.52以降の開発履歴（個別バージョン未記録）

> 以下は2026年12月24日〜28日のGit履歴から確認できた変更の概要です。各変更に個別のリリース番号を割り当てられる根拠がないため、v1.3.53以降の番号は推測せず、履歴としてまとめています。

### 背景・ランドマーク
- SVGの共通背景シーンを整備し、都市・郊外・田園・海辺・山間部・港・空港などの景観素材を拠点背景に登録。
- 田園風景のバリエーションと拠点別ランドマークを追加。東京駅周辺の東京タワーなど、遠景・近景のレイヤーを分けて配置。
- 建物・ランドマークの接地、影、縮尺、見切れ、重なりを調整。大河川がある拠点に限って川を強調するよう整理。
- ゲーム内の時間帯に合わせた背景の明暗・夜景表現、雨・雪の粒子表現を追加。動き軽減設定にも対応。
- タイトル画面の秋背景を既存の autumn.jpg に統一し、存在しない仮素材への参照を整理。
- 47都道府県のランドマーク表現を拡張し、地域ごとの配色を調整。東京タワーや首里城などの色も個別に調整。

### 交通拠点・背景表示
- 駅・港・空港・観光拠点ごとに、乗り場から景色を見る構図と前景レイヤーを調整。
- 駅の線路を水平に見せ、ホーム・線路・遠景の奥行きと表示位置を改善。駅の柱を撤去し、背景の視認性を確保。
- 港の岸壁・船の表示を整理し、港と空港の背景が同時に表示されないよう排他判定を追加。
- 東京エリアのランドマークを拠点ID単位で判定し、別の場所に誤ったランドマークが表示される問題を抑制。
- 駅背景の分割表示を試験した際に発生した起動不具合は、従来の安定した描画処理へ戻して修正。

### 交通・ゲーム進行・品質確認
- 飯田線の行き先・上下線ダイヤと地域サービスを拡充。
- 3つのゲームモードを通した操作テスト、戻る操作の診断、港・空港背景の排他表示チェックを追加・改善。
- Service Workerのキャッシュ対象を見直し、オフライン起動に必要なゲームデータ・地図・英語辞書などを事前キャッシュ。
- オフライン状態でタイトル画面と必要データを読み込めるかを確認する独立したブラウザテストを追加。

### 保存データへの影響
- 上記の変更履歴上、旅行の保存形式・旅行記録の形式を変更したという記録は確認できません。
- ただし、今回の履歴整理だけをもって実機の既存セーブデータ互換性を保証するものではありません。公開前に既存データを保持した状態での再開確認を行います。

## v1.3.38
- 600拠点（駅481・港66・空港16・観光拠点37）の所在地データを点検。緯度・経度・市町村・都道府県の欠落とID重複がないことを確認。
- 港湾の登録座標を基準に、近接する駅・観光拠点も沿岸景観へ分類する方式を追加。市町村名だけで沿岸判定しない。
- 長岡駅・新潟駅・浜松駅を内陸平野、新潟港・新潟空港を沿岸として個別指定。空港の地形分類も見直し。
- 東京駅・東京タワー・スカイツリー・雷門のランドマーク判定から区名だけの広域一致を除去。
- セーブデータ形式・旅行記録には変更なし。

# v1.3.37
- 地形判定を見直し、沿岸県・地名に「浜」「島」「港区」などの文字が含まれるだけで海辺扱いになる誤判定を解消。
- 港町は市町村・拠点名で個別判定し、長岡などの内陸都市は平野・内陸の背景を維持。
- セーブデータ・交通データ形式は変更なし。

# v1.3.36
- ご当地ランドマークを通常の街並みから見分けやすい大きさ・配置に調整。
- 港町の海面・岸壁・街並みの重なりを整理し、建物が水面に沈んで見える問題を改善。
- 家屋の壁・屋根・窓・入口の位置関係を統一。
- セーブデータ・交通データ形式は変更なし。

# v1.3.35
- 47都道府県のご当地ランドマーク背景を追加。
- 長岡・松本の既存ランドマーク判定を修正し、拠点背景に正しく描画するように調整。
- SVG描画関数の構文チェックを修正済み。
- セーブデータ・交通データ形式に変更なし。

# v1.3.34
- v1.3.33の47都道府県ご当地ランドマーク背景を維持。
- ランドマーク描画関数の構文エラーと鹿児島のSVGグループ閉じ忘れを修正。
- セーブデータ・交通データ形式に変更なし。

# v1.3.33
- 北海道から沖縄まで47都道府県すべてに、代表拠点・主要駅を基準としたご当地ランドマーク背景を設定。
- 札幌時計台、青森ねぶた風山車、盛岡城跡風の城郭、日光社寺、名古屋城、伊勢神宮、彦根城、姫路城、奈良大仏殿、鳥取砂丘、出雲大社、錦帯橋、瀬戸大橋、熊本城、別府の湯けむり、桜島などの簡略シルエットを追加。
- 横浜港の高層ビル群、新潟の萬代橋風景、仙台・金沢・京都・広島・福岡・那覇の地域ランドマークも追加。
- 既存の東京駅・東京タワー・スカイツリー・雷門・富士山などの背景を維持。
- 該当ランドマークがない拠点は従来の都市・田園・山間部・海辺の背景を維持。
- 都市部は季節による背景変化を抑え、時間帯による変化を維持。
- セーブデータ・交通データ形式に変更なし。

# v1.3.32
- 東京・大阪などの都市部は季節による植生・背景色の変化を抑え、時間帯による変化を中心に統一。
- 東京タワー、東京駅、東京スカイツリー、浅草・雷門を拠点名や周辺地名から判定し、SVG背景にランドマークを追加。
- 富士・富士宮・河口湖・富士吉田などでは富士山のシルエットを背景に追加。
- 該当ランドマークがない拠点は従来の都市・田園・山間部・海辺の背景を維持。
- セーブデータ形式・旅行記録・交通網は変更なし。

# v1.3.31
- 都心と地方都市で街並みの密度・建物の高さ・建物数を分けて描画。
- 東京23区は高密度の高層ビル群、大阪市は高層ビルと中層建築が混在する都市景観に変更。
- 地方中核都市は駅前の中高層ビルと周辺の低層住宅、小規模都市は低層の商店・住宅を中心に構成。
- 拠点ごとのID・駅名を使った決定的な配置変化を追加し、同じ都市規模でも駅ごとに異なる街並みに変更。
- 時間帯・季節・地形による背景変化は維持。

# v1.3.30
- 拠点の背景を自治体の人口規模と地形で分類。新幹線停車駅かどうかだけで都会判定しないよう修正。
- 大都市・中規模都市・小規模都市で建物の高さと密度を調整し、整った街区のシルエットに変更。
- 海沿い・山間部・平野・丘陵を分け、港町や山間の拠点では地形を優先。
- ゲーム内時刻に合わせて朝・昼・夕方・夜の空色と太陽・月・星・窓明かりを切り替え。
- ゲーム内季節に合わせて春・夏・秋・冬の植生・色調・積雪表現を変更。
- セーブデータ形式・旅行記録は変更なし。

# v1.3.29
- Replace station scenery CSS shapes with deterministic, per-hub responsive SVG illustrations so the scene changes with each destination and scales consistently across devices.
- Replace travel loading emoji with inline SVG icons for map, timetable, and transport.

# v1.3.28
- Restore station background card proportions to 300px desktop / 260px mobile minimum height.
- Restore layered mountain silhouettes and foreground platform/track; remove the flattened fixed-height composition.

# v1.3.18 — 2026-12-24

- 五能線の上下両方向の運行サービスに川部駅を追加。路線定義には存在するのに列車の停車駅から抜けていたため、川部駅で五能線の列車が表示されない問題を修正。
- 五能線は上下とも180分間隔を維持。唐津線は上下とも120分間隔の運行サービス・ダイヤ設定が既に存在することを確認し、変更せず維持。
- セーブデータ形式・旅行記録は変更なし。

# v1.3.17 — 2026-12-24

- 新潟・長岡・東京などの主要都市駅、主要ターミナル・乗換駅を都会背景として優先判定。
- 県名だけで田園風景になる誤判定を解消。長岡・新潟などの都市駅が田園背景に分類されないよう変更。
- 都会背景を高層ビル群のスカイラインに変更。
- 田園背景を原っぱ状の緑面から、水面を反射する区画状の田んぼ・畦道・奥の山並みに変更。
- ご当地ランドマークとセーブデータは維持。

# v1.3.16 — 2026-12-24

- 港町の判定を拡張。小樽・函館・釧路・青森・新潟・横浜・清水・舞鶴・尾道・呉・下関・長崎・別府・那覇など、港を持つ市街地でも港町の背景を選択。
- v1.3.15の7系統背景とご当地ランドマーク表現を維持。
- セーブデータ形式・旅行記録は変更なし。

# v1.3.15 — 2026-12-24

- 拠点背景を7系統に再構成：空港、港、山間部、港町、田園、都会、ご当地ランドマーク。
- 空港はターミナル・管制塔・滑走路、港は岸壁・クレーン・船影、港町は家並みと海、山間部は大きな重層の山並み、田園は広い田畑、都会は高層ビル群を大きく表示。
- 名古屋は名古屋城を意識した天守シルエット、松本は黒と白の松本城を意識した天守シルエットに変更。中津川は山間部の大きな山並みを優先。
- モバイルの背景カード高さを少し拡大し、景色の見える面積を確保。
- セーブデータ形式・交通網・旅行記録は変更なし。

# v1.3.14 — 2026-12-24

- ご当地背景の判定対象を駅名・市区町村だけでなく、各拠点に登録された近隣スポット・観光地まで拡張。観光地名から対応するランドマーク背景を選べるように調整。
- v1.3.13の全国景観、山手線外回り・内回り、公共交通機関選択の軽量化は維持。
- セーブデータ形式・旅行記録は変更なし。

# v1.3.13 — 2026-12-24

- 全国の拠点背景を再調整。都市部・山間部・海沿い・田園の地形レイヤーを拡大し、地域の景色が分かる表示に統一。
- 駅の近隣スポット・観光地情報もご当地背景の判定に利用。既存の47都道府県別ランドマークと組み合わせ、観光拠点でも地域性を反映。
- 山手線の外回り・内回りを全周方向の停車順に整理。秋葉原駅を追加し、東京駅を終端にも含めて各駅から両方向へ乗車可能にした。
- 山手線の運行案内を「外回り」「内回り」と表示。
- 公共交通機関の選択後は最初に取得した選択肢を画面遷移で再利用。乗車候補一覧は現在駅に停車するサービスだけを走査。
- セーブデータ形式・旅行記録は変更なし。

# v1.3.12 — 2026-12-24

- 名古屋駅は名古屋駅周辺の高層ビル群を意識したツインタワーのシルエットに変更。名古屋城と混同する城型の表現を避けた。
- 松本は周囲の山並みを大きくし、白壁と黒い屋根の段状構造で松本城を識別しやすくした。
- 中津川など山間部は背景の山を画面の大部分に拡大し、前後2層の山並みで奥行きを追加。
- BGM・効果音の先読みを無効化し、再生要求時に読み込む方式へ変更。初回表示時の不要な音声取得を抑制。
- セーブデータ形式・旅行記録・ゲームルールは変更なし。

# v1.3.11 — 2026-12-24

- フラッグモード開始時は目的地生成に必要な施設データの読み込み完了を待つよう修正。
- 目的地候補生成時の交通拠点検索を、毎回の全件走査からMap参照へ変更。
- 拠点画面の交通機関有無判定を、全便走査から駅別サービス索引へ変更。
- 現在地の交通拠点取得をID索引経由にし、画面再描画時の検索負荷を軽減。
- スマートフォンで文字を拡大できるようviewportのズーム制限を解除。
- セーブデータ形式・旅行記録・ゲームルールは変更なし。

# v1.3.10 — 2026-12-24

- 名古屋・松本・中津川の専用背景判定を有効化。重複していた関数定義を1つに統合。
- 駅・市単位の名所を都道府県単位より優先し、場所と異なるランドマークが表示される問題を修正。
- Service Workerの初回インストール対象から大容量の音声・任意データ・地図・季節背景を外し、必要時に取得してキャッシュする方式へ変更。初回キャッシュ作成の負荷を削減。
- script.js / style.css のアセット参照番号を統一。
- セーブデータ形式・旅行記録・ゲームルールは変更なし。

# v1.3.9 — 2026-12-24

- 名古屋駅は高層ビル群・ツインタワーを中心にした都市景観へ変更。
- 松本駅は松本城の白壁・黒い屋根を識別しやすいシルエットとして追加。
- 中津川駅・中津川市・馬籠・恵那周辺を山間部として分類し、山並みを画面の大部分に拡大。
- 駅・市単位の名所判定を都道府県単位より優先し、県内の別地域に誤った名所が出る問題を抑制。
- セーブデータ形式・ゲームルールは変更なし。

# v1.3.8 — 2026-12-24

- 新規旅行開始時は交通拠点・運行サービスのみを待ち、施設・料理・お土産データの読み込みで開始操作を止めないよう改善。
- 続きから再開する際に必要な交通データの読み込みを待つよう修正。
- 拠点画面の初期表示で全交通便の発車可否を計算せず、乗車画面を開いた時点で判定するよう変更。
- 全便のダイヤ整合性点検を初回表示後のアイドル時間へ移動。
- 山・都市景観を大きくし、富士山・京都・大阪・東京・姫路・名古屋・広島・金沢・奈良・札幌・新潟・松本・横浜・神戸・仙台・福岡などのご当地シルエットを復元。
- セーブデータ形式・保存キー・ゲームルールは変更なし。

# v1.3.7 — 2026-12-24

ゲーム開始時の拠点描画で発生する可能性がある交通選択肢キャッシュ処理を一時撤回。

- v1.3.6で追加した拠点の交通選択肢キャッシュを撤去し、従来の安定した算出処理に戻した。
- 背景の地域別デザイン・横長レイアウトは維持。
- セーブデータやゲーム進行データは変更なし。
- 起動・ゲーム開始のブラウザテストを再実行中。実機確認は未実施。

---

# v1.3.6 — 2026-12-24

拠点背景の地域差・横長レイアウト・表示負荷を改善。

- 時間帯による背景画像の上書きをやめ、色調レイヤー方式に変更。都市・山間部・港町・田園など各地域の背景差を朝夕夜でも維持。
- 路線数だけで都市判定する処理を廃止し、駅名・市区町村・地形キーワードを基準に背景を分類。地方の乗換駅が一律に都会背景になる問題を抑制。
- 空を残しつつ地形・街並みを画面下部まで広げ、背景内の不自然な空白を削減。
- 拠点背景カードを横長に再設計。スマートフォンでは高さを180pxに調整。
- 拠点メニューの列車選択肢計算を地点・時刻・日付・運行障害状態ごとにキャッシュし、同じ状態での再表示時に全便を再走査しないよう改善。
- セーブデータ形式・旅行記録・交通ダイヤ・天気予報データは変更なし。
- 実機での表示・体感速度テストは未実施。

---

# v1.3.5 — 2026-12-24

拠点背景の見え方を再調整。

- 背景全体を覆っていた暗いグラデーションを撤去し、空・遠景・手前の地形が見えるように変更。
- 地平線の不自然な水平帯をなくし、遠景と手前の景色を緩やかにつなぐ配色に整理。
- 都市の建物シルエットを低く・細くし、四角いブロックが連続して見える印象を軽減。
- 山間部・港町・田園の景色は遠景と手前の2層で表現。
- 半透明パネルは追加せず、文字の影だけで読みやすさを確保。
- 時間帯・天候による色調変化を維持。
- セーブデータ・交通・天気予報ロジックは変更なし。
- 実機での表示確認は未実施。

---

# v1.3.4 — 2026-12-24

拠点画面の背景とレイアウトを再構成。

- 天気表示の半透明パネルを完全に撤去し、地点名・天気・気温を背景上に直接配置。
- 重なっていた背景の疑似要素・ランドマーク装飾を無効化し、上部の不自然なブロック状パーツを解消。
- 背景を空・遠景・手前の地形のシンプルな3層に整理。
- 都市・山間部・港町・田園の特徴は単一の遠景シルエットで表現。
- 拠点ヘッダーの高さを220pxに統一し、スマートフォンでの縦方向の間延びを抑制。
- 朝・昼・夕方・夜の色調変化を維持。
- セーブデータ・交通ダイヤ・天気予報ロジックは変更なし。
- 実機での表示確認は未実施。

---

# v1.3.3 — 2026-12-24

関東甲信・東京都の天気マップで、本州側と島嶼部を分離表示。

- 関東甲信の地方マップでは、東京都の地点を「東京（本州）」として表示し、伊豆諸島・小笠原を独立した島嶼部カードとして分離。
- 東京都の都道府県別マップでも、本州側は東京駅を代表地点として表示し、島嶼部の予報カードを別枠で追加。
- 東京都の本州側の地点カードは23区の予報を使用し、小笠原など島嶼部の地点を混在させない。
- 島嶼部カードも選択中の今日／明日の予報日に統一。
- 他の都道府県の県庁所在地表示は従来どおり維持。
- セーブデータ・交通ダイヤ・ゲーム進行データは変更なし。
- 実機での表示確認は未実施。

---

# v1.3.2 — 2026-12-24

天気マップの日付混在を追加修正。

- 伊豆諸島・小笠原の天気カードにも選択中の予報日を明示的に渡すよう変更。
- 今日・明日の切り替え時に、全国・地方・都道府県・地域・島嶼部の全表示が同じ予報日を参照するよう統一。
- 拠点背景の視認性改善も v1.3.1 の内容を継続。
- セーブデータ・交通ダイヤ・ゲーム進行データは変更なし。
- 実機での表示確認は未実施。

---

# v1.3.1 — 2026-12-24

拠点背景の視認性と天気予報の日付整合性を修正。

- 背景に重なっていたランドマークの追加シルエット、ホーム、線路の装飾を整理。
- 風景の地形レイヤーをひとつの主景にまとめ、都市・山間部・港町・田園の違いは残しつつ情報量を削減。
- 拠点名・時刻・天気情報の背後に落ち着いた半透明パネルを追加し、文字のコントラストを改善。
- 天気マップを新しく開く際は必ず「今日」から開始。
- 地図上の非同期読み込み地点カードにも、画面描画時に確定した同一の予報日を渡し、今日・明日の予報が混ざらないよう修正。
- セーブデータ・交通ダイヤ・ゲーム進行データは変更なし。
- 実機での表示確認は未実施。

---

# v1.3.0 — 2026-12-24

拠点画面の背景を整理し、旅先の風景を主役にするデザインへ変更。

- 背景の装飾を整理し、重なりすぎていた駅ホーム・線路の図形を非表示化。
- 山間部・港町・田園・都市の景観を、見分けやすい落ち着いた配色とシンプルな地形表現に再構成。
- 主要都市・観光地のランドマークは中央に控えめに配置し、背景の主役をひとつに整理。
- 朝・昼・夕方・夜、雨・曇り・雪の色調変化を維持しつつ、文字と天気表示の視認性を改善。
- セーブデータ・交通データ・ゲーム進行ロジックへの変更なし。
- 実機での表示確認は未実施。

---

# v1.2.9 — 2026-12-24

全国の主要都市・観光地と地方拠点の背景バリエーションを拡充。

- 47都道府県の県庁所在地を中心に、地域別の街並みシルエットを追加。
- 青森・盛岡・秋田・山形・福島、水戸・宇都宮・前橋・さいたま・千葉、甲府・長野・富山・福井・岐阜・静岡・津・大津、和歌山・鳥取・松江・岡山・山口、徳島・高松・松山・高知、佐賀・長崎・熊本・大分・宮崎・鹿児島・那覇などを識別。
- 既存の東京・京都・大阪・札幌・仙台・新潟・金沢・広島・福岡などの名所モチーフも維持。
- 名所・主要都市以外は、山間部・港町/海沿い・田園/平野・一般的な地方都市/農村に自動分類。
- 朝・昼・夕方・夜、天候、季節の表示は従来どおり重ねて反映。
- CSS描画のみで追加し、画像通信・セーブデータ形式・交通データへの変更なし。
- 実機での表示確認は未実施。

---

# v1.2.8 — 2026-12-24

拠点画面の背景に時間帯と地域別の名所モチーフを追加。

- ゲーム内時刻に応じて朝・昼・夕方・夜の空色、光、星空を切り替え。
- 東京タワー、富士山、京都の五重塔、大阪城、姫路城、厳島神社の大鳥居などをイメージしたシルエットを追加。
- 北海道・新潟・長野・仙台・横浜・神戸・福岡などにも地域別の景観パターンを用意。
- 既存の天候・季節・都市/地方/港/空港テーマは維持。
- 背景はCSS描画で追加し、外部画像の読み込みやセーブデータ変更は不要。
- 実機での表示確認は未実施。

---

# v1.2.7 — 2026-12-24

新幹線以外の連結特急にも時刻整合ルールを適用。

- サンライズ瀬戸・出雲は岡山駅での併結・分割時刻が一致するよう、共通区間の発着時刻を統一。
- 成田エクスプレスは東京駅での連結・分割時刻が一致するよう、新宿・横浜方面の所要時間差を反映。
- 連結グループだけでなく、併結区間の始点・終点・進行方向が一致する列車同士で時刻を計算するよう厳密化。
- はやぶさ＋こまち、やまびこ＋つばさの既存調整は維持。
- セーブデータ形式・保存キーは変更なし。
- 実機での時刻表・乗車テストは未実施。

---

# v1.2.6 — 2026-12-24

連結運転する新幹線の時刻整合性をさらに改善。

- はやぶさ＋こまち、やまびこ＋つばさの共通区間で運転間隔を15分に統一。
- 共通区間の発車時刻だけでなく、共通区間内の各駅到着・発車時刻も一致するよう、連結区間の走行速度計算を統一。
- 分割・併合駅より手前の区間は各列車の所要時間を維持し、併合駅で時刻が揃うよう調整。
- セーブデータ形式・保存キーは変更なし。
- 実機での時刻表・乗車テストは未実施。

---

# v1.2.5 — 2026-12-24

連結運転する新幹線の時刻を統一。

- はやぶさ＋こまち、やまびこ＋つばさの運転間隔を共通化。
- 共通区間の始点（東京・盛岡・福島）で発車時刻が一致するよう、各列車の始発駅からの所要時間差を反映して時刻を調整。
- 列車案内は各編成で別々に表示しつつ、連結区間では同じ時刻で乗車・発車できるように修正。
- セーブデータ形式・保存キーは変更なし。
- 実機での時刻表・乗車テストは未実施。

---

# v1.2.4 — 2026-12-24

東北新幹線と北東北・九州北部の鉄道路線を拡充。

- はやぶさに東京〜新函館北斗直通便を追加。
- はやてを東京〜新函館北斗の少数運転・各駅停車タイプとして追加。
- やまびこに東京〜新青森系統を追加し、盛岡〜新青森間の二戸・七戸十和田・八戸にも停車。
- 五能線を五所川原〜東能代へ延伸し、木造・鰺ケ沢・深浦・岩館を追加。
- 筑肥線を姪浜〜唐津へ延伸。唐津〜佐賀は相知・多久・久保田経由の唐津線として新設。
- 交通拠点・運行サービスデータのバージョンを更新。セーブデータ形式・保存キーは変更なし。
- 実機での時刻表表示・乗車テストは未実施。

---

# v1.1.8 — 2026-12-24

駅画面・乗車画面の列車運行判定を軽量化。

- 同じ駅・同じゲーム内時刻・同じ日付／運休シードで繰り返し呼ばれる列車の表示終了時刻判定をメモ化。
- 「本日の列車終了」判定も同じ条件で結果を再利用し、駅画面の再描画や乗車候補の集計で同一の全列車走査を繰り返さないように改善。
- ゲーム内時刻、日付、運休シード、時刻表データが変われば自動的に再計算。
- 運行条件・遅延／運休確率・時刻表・セーブデータ形式・保存キーは変更なし。
- 実機Androidでの速度計測は未実施。

# v1.1.7 — 2026-12-23

運休・遅延情報の計算と既存ダイヤ参照を最適化。

- 共通区間の運休・遅延波及判定で、毎回全国の在来線サービスを全件走査する処理を、区間別インデックス参照に変更。
- 共通区間を走る路線の候補抽出順は従来の順序を維持。
- 列車ごと・停車駅ごとの遅延時間を日付／便単位でキャッシュし、繰り返しのハッシュ計算・区間探索を削減。
- 路線ごとの最大遅延時間も日付単位でキャッシュ。
- 既存JSONの運転間隔・発車時刻を基準にした日別運行便キャッシュを活用し、同じ便のダイヤ計算を重複実行しない。
- 運休・遅延の発生条件、確率、遅延時間の計算規則、列車ダイヤ、セーブデータ形式・保存キーは変更なし。
- 実機Androidでの速度計測は未実施。

# v1.1.6 — 2026-12-23

経路検索の待ち行列処理を最適化。

- 経路検索で候補を毎回すべてソートして先頭要素を削除する方式を、安定順序付き優先度キュー（バイナリヒープ）へ変更。
- 到着時刻・運賃・乗換回数の優先順位を維持し、同順位の場合も従来の投入順を維持。
- 経路検索の候補処理を、繰り返し全件ソートから追加・取り出し各 O(log n) に改善。
- セーブデータ形式・保存キー・交通データ・ゲームルールに変更なし。
- 実機Androidでの速度計測は未実施。

# v1.1.5 — 2026-12-23

スマートフォンでの地図表示・操作負荷を軽減。

- 交通拠点マーカーの重なり計算を空間分割し、近接地点だけを比較するよう最適化。
- 都道府県ごとのSVGパスと境界情報を地図描画時にまとめて取得し、繰り返しのDOM検索・getBBox呼び出しを削減。
- 同じ地図上の交通拠点座標をキャッシュし、路線描画での重複計算を削減。
- セーブデータ形式・保存キー・ゲームルールに変更なし。

# v1.1.4 — 2026-12-23

会津若松駅の磐越西線ホーム案内を補正。

- 会津若松駅発・津川駅行の普通列車を新津方面として扱い、5番線に割り当て。
- 新津行きは5番線、郡山行きは6番線の既存設定を維持。
- 交通拠点データのバージョンと取得URL、Service Workerキャッシュを更新。
- セーブデータ形式・保存キー・ゲームルールに変更なし。

# v1.1.3 — 2026-12-23

全国の鉄道路線の始発・終電時刻と会津若松駅のホーム案内を調整。

- 在来線の標準始発時刻を5:00とし、始発が遅れていた一部系統は6:00発へ前倒し。
- ローカル線の終電時刻の下限を21:30へ変更。路線・地域ごとの終電差（最大25:00）は維持。
- 新幹線は6:00始発・24:00（0:00）終電の設定を維持。
- 会津若松駅で磐越西線の新津方面を5番線、郡山方面を6番線に分離。
- 会津若松発着の磐越西線に5:00始発を追加し、津川行きの終電を21:30に変更。
- 寝台特急など夜行列車、バス・船・航空便の運行時間は変更なし。
- セーブデータ形式・保存キー・ゲームルールは変更なし。

# v1.1.2 — 2026-12-23

磐越西線の会津若松〜郡山間の運行表示・更新反映を再修正。

- 会津若松駅発・猪苗代駅経由・郡山駅行の普通列車を毎時1本（06:00〜20:00）に変更。
- 運行サービスデータの取得URLを更新し、旧データの再利用を防止。
- script.js の読み込みURLと Service Worker キャッシュを更新。
- 既存のセーブデータ形式・保存キー・ゲームルールに変更なし。

# v1.1.1 — 2026-12-23

磐越西線の会津若松〜郡山間の運行サービス不足を修正。

- 会津若松駅発・猪苗代駅経由・郡山駅行の普通列車を追加。
- 06:00〜20:00の2時間間隔で設定。
- 既存の郡山発・会津若松行、会津若松発・新津／津川行のサービスは維持。
- 交通サービスデータのバージョンを51、Service Workerキャッシュをv336へ更新。
- セーブデータ形式・保存キー・ゲームルールは変更なし。

# v1.1.0 — 2026-12-23（仮完成版）

公開前の全体点検と英語表示の不足補完。

- 英語辞書に不足していた510項目を追加。飲食店名・説明、運行サービス名、お土産ショップ説明、施設分類などを補完。
- 英語辞書の読み込みURLを更新し、古い辞書がブラウザーキャッシュから使われる可能性を低減。
- 未使用と確認できた時刻表補助関数を1件削除。
- アプリ表示をv1.1.0、Service Workerキャッシュをv333へ更新。
- 交通・施設・料理・お土産データのID重複と主要参照を再点検。重複ID、停車駅参照切れ、施設拠点参照切れ、料理参照切れ、お土産ショップ参照切れは検出されず。

## 仮完成時点のデータ規模

- 交通拠点591件、路線341件、運行サービス1,032件
- 施設データ579拠点・2,478件
- 料理202件、お土産500件、ショップ145件
- 47都道府県を収録

## 確認範囲と未実施事項

- JavaScript構文チェック、JSON解析、ID・参照整合性の静的チェックを実施。
- 公開URLの実機操作、Androidホーム画面からの起動、オフライン初回起動、旅行開始から終了までの通しプレイは未実施。
- そのため本版は「仮完成版」。実機確認で問題があれば修正する。

---

# v1.0.7 — 2026-12-23

公開版の最終点検で見つかったオフラインキャッシュ不足を修正。

- Service Workerの初回キャッシュに交通拠点・交通サービス・観光施設・お土産のJSONを追加。
- 春夏秋冬の背景画像も初回キャッシュ対象に追加。
- オフライン初回起動時に主要データを取得できない問題を改善。
- ローカル起動方法を修正し、HTTPサーバー経由での確認方法をREADMEに明記。
- セーブデータ形式・ゲームルール・交通データそのものは変更なし。

---

# v1.0.6 — 2026-12-23

ゲーム全体の保守性を高めるための初回整理。

- 実際の旅行開始処理に合わせて関数名を整理（`renderGamePlaceholder` → `startNewTrip`）。
- 開発初期の仮画面・未実装案内など、現在の機能と矛盾する未使用の翻訳文を削除。
- 設定画面のサウンド説明を現在の仕様に合わせて修正。
- 保存データ形式・交通データ・ゲームルールには変更なし。

## 点検結果

- 交通拠点ID・交通サービスID・観光/施設ID・料理ID・お土産IDに重複なし。
- 交通サービスの停車駅参照と、料理データ参照に欠落なし。
- 交通サービス名は2組が重複しているが、外房線・内房線の別ルートであることを確認済み。
- 今後は巨大なメインスクリプトを機能単位で段階的に整理する。大規模な一括分割は避ける。

---

# v1.0.5 — 2026-12-23

交通機関の運行ルールと時刻表を中心に改善したアップデート。

## 主な変更

- 新幹線・在来線・バス・フェリー・航空便について、終着駅・到着拠点への到着時刻を基準に運行可否を判定。
- 終電・門限に間に合わない列車や便は、到着可能な駅・拠点までの区間運転に短縮。短縮できない場合は時刻表に表示しない。
- ローカル線は21:00〜22:30、地方幹線は23:30〜24:00、都市部は最長翌1:00を目安に終電時刻を設定。
- 寝台特急は門限の対象外、夜行フェリーは指定航路で深夜運航に対応。
- 常磐線・磐越西線などの列車系統・停車駅・運転区間を調整。
- 列車ごとの遅延時間、区間運転、運転再開見込みの表示を改善。
- フラッグモード・スコアアタックの目的地候補を整理。
- 移動確認画面から時刻表へ戻る操作を改善。
- アプリ情報・README・キャッシュバージョンを更新。

## 注意事項

- 天候・気温・遅延・運休はゲーム内シミュレーションで、現実のリアルタイム情報ではありません。
- 交通時刻・運賃・運行区間はゲーム内の設定です。現実の最新ダイヤを保証しません。
- 旅行データはブラウザ内に保存されます。ブラウザデータの消去や端末変更により失われる場合があります。

## 公開先

https://shiro-trp.github.io/Tabisuru-47/

---

# v1.0.1 — 2026-12-22

v1.0.0公開後の改善アップデート。

## 主な変更

- 拠点名カードを横長レイアウトに整理し、天気・気温をカード内に集約。
- 全国の天気画面に日本地図を追加。地方・都道府県・県内地域を地図から確認可能に。
- 都道府県別の天気画面に地図と地域ごとの市町村名を表示。
- 全国11地方の天気表示を改善し、スマートフォンでの地図・カード表示を調整。
- 日本地図SVGをPWAのキャッシュ対象に追加し、オフライン時の表示を改善。
- 画面表示・キャッシュのバージョン情報を更新。

## 注意事項

- 天候・気温・遅延・運休はゲーム内シミュレーションで、現実のリアルタイム情報ではありません。
- 旅行データはブラウザ内に保存されます。現時点でクラウド同期はありません。

## 公開先

https://shiro-trp.github.io/Tabisuru-47/


## v1.1.9（2026.12.24）
- 拠点画面の描画負荷を軽減。交通サービスを拠点別に索引化し、利用可能な交通機関と運行情報の同一時刻内の重複計算をキャッシュ。
- ダイヤ・運休・遅延・セーブデータの仕様は変更せず、表示処理のみを最適化。


## v1.3.19
- Simplified transport-category availability checks: station-local service index only; no per-service disruption or future-departure calculation before the user chooses a category.
- Shinkansen service-name selection now lists station-serving services first; actual departures remain checked in the selected service screen.
- Boarding lists inspect station-local services, use the route lookup cache, and reduce redundant departure/conflict retries.
- Strengthened urban skyline layers with taller, denser distant and foreground buildings, visible window bands, and a lighter overlay so city scenes read clearly on mobile.
- Save format and existing travel records are unchanged.


## v1.3.20
- Expanded station-specific local landmark matching across Japan, prioritizing station, city, and nearby attraction names over prefecture-wide matches.
- Prevented broad prefecture matches from assigning the same landmark to unrelated rural stations; prefectural landmark fallback is now limited to capital-city stations.
- Added distinct CSS silhouettes for Hakodate, Niigata, Sendai, Sapporo, Kobe, Fukuoka, Yokohama, Kyoto, Nara, Kagoshima, Naha, and Nakatsugawa.
- Existing save data and transport schedules are unchanged.


## v1.3.21
- Separated station scenery layers: distant landscape, platform, and railway tracks now have explicit stacking order and distinct vertical bands to prevent visual overlap.
- Compressed the station hub hero into a shorter, wider card, especially on mobile, while retaining the station name, weather, and game time.
- No save-data or timetable changes.


## v1.3.22 — publication and app update refresh
- Bumped CSS/JavaScript asset URLs to a fresh cache key so clients request the current release assets.
- Service worker update check now completes before startup continues, registers the controller-change listener before checking, and explicitly activates a waiting worker.
- Incremented the shell cache to v393; existing save data remains untouched.


## v1.3.23 — boarding screen runtime error
- Fixed a ReferenceError in the boarding screen empty-state message: it referenced the removed `allServices` variable after the station-local service optimization.
- The train-service closing check now receives the already available station-local service list, keeping the optimized lookup and avoiding an unnecessary full-network scan.
- Bumped app asset URLs and service-worker shell cache; save data and timetables are unchanged.


# v1.3.24 — urban background restoration
- Restored the taller, continuous metropolitan skyline composition used before v1.3.19.
- Reduced the foreground ridge to a narrow strip and confined platform/rail graphics to the bottom edge, preventing the city buildings from visually merging with the track.
- Other regional scenery, timetables, and saved travel data are unchanged.


# v1.3.25 — restore the original two-scene backgrounds
- Returned station backgrounds to the original urban / rural classification instead of the later multiple regional and landmark scene variants.
- Restored the earlier open city skyline and countryside compositions.
- Removed foreground rail/platform overlays and landmark silhouettes from the station hero; the scenery remains visible behind the station information.
- Save data, timetables, and travel rules are unchanged.


## v1.3.26
- Restore the station background to the simple urban / rural two-scene design by removing the experimental scenery override.
- Add animated loading transitions for the national map, timetable, transport selection, and service disruption screen.
- Preserve travel saves and timetable data.


## v1.3.27
- Increase station scenery height and restore layered depth so the landscape no longer looks flat.
- Add several rural scenery variations: mountain, rice-field, coast, basin, forest, rolling hills, and open fields.
- Connect local landmark scenery classes to station rendering, including Tokyo, Yokohama, Niigata, Nagaoka, Matsumoto, Kyoto, Osaka, Kanazawa, Sapporo, Sendai, Hiroshima, Fukuoka, Okinawa, and Mt. Fuji.
- Keep saves, timetables, and travel progress unchanged.

## v1.4.6 — compact two-column mobile menu
- Change the in-game hub action menu to a compact two-column grid on mobile screens.
- Align menu icons, titles, and descriptions consistently while reducing card height and spacing.
- Keep vertical scrolling available and prevent unintended horizontal overflow.
- Keep pinch-to-zoom disabled for the game UI while preserving the map's own zoom controls.
- No changes to game rules, travel data, or saved games.

## v1.4.7 — compact hub menu cards
- Reduce the two-column hub action cards to a compact 78px height (74px on narrow phones).
- Standardize each card to icon, menu title, and smaller description in a centered vertical stack.
- Add matching icons to national disruption information, free passes, and pastime actions.
- Keep the two-column layout and preserve all existing menu actions and game state.

## v1.4.8 — Kisei Line local train connections
- Separate the Wakayama–Kii-Tanabe local section from the Kii-Tanabe–Shingu local section so transfers are available at Kii-Tanabe.
- Add the published Kii-Tanabe–Shingu and Shingu–Kii-Tanabe local departure patterns.
- Replace the Kameyama–Shingu local service's generic two-hour pattern with the three published through departures; correct the Shingu–Kameyama return to its published direct service.
- Remove duplicate hourly short-turn services that conflicted with the through-service pattern.
- Add regression checks for Kisei Line local stopping order, departure patterns, and transfer links.
- No save-data format or game progress changes.

## v1.4.9 — hunger-related stamina drain
- Increase stamina fatigue by 1.5× while fullness is zero.
- Apply the multiplier only to fatigue accumulated during the empty-fullness portion of a time advance, including when fullness reaches zero mid-trip.
- Preserve previously accumulated fractional stamina load without multiplying it again.
- Keep food recovery, sleep, travel fatigue, and save-data structure unchanged.

## v1.5.0 — destination celebrations and collectible stamp rallies
- Add an intermediate destination-complete presentation for multi-target Flag Mode; the final destination still uses the full clear result.
- Add the same destination arrival presentation to Score Attack and show the +500 point award before continuing.
- Keep theme stamp-rally sheets hidden until the player reaches one of their target hubs; the 47-prefecture sheet remains the only initial sheet.
- Expand the hot-spring rally to registered hot-spring hubs and add Castle, Japanese Garden, and World Heritage / History stamp rallies, all unlocked on arrival.
- Add Japanese-style inn accommodation to hot-spring hubs that previously had no ryokan / onsen lodging option.
- Add regression checks for destination notifications, hidden locked sheets, theme target registration, and hot-spring lodging coverage.
- Save-data shape remains backward compatible; previously earned stamps and rewards are preserved.


## スタンプラリー報酬の調整
- 都道府県巡りと4種類のテーマ別スタンプラリーの新規達成報酬を見直し
- 全シートを新規に完走した場合の累計報酬を約17.6万円に調整（従来約42.9万円）
- 既存セーブの獲得済みスタンプ・受取済み報酬は維持し、過去分の差額調整は行わない
