const translations = {
  ja: {
    kicker:"日本全国ひとり旅シミュレーション", feedbackTitle:"お問い合わせ・改善要望", souvenirTitle:"お土産図鑑", menu:"メニュー", endTrip:"旅を終了する", free:"フリーモード", flag:"フラッグモード",
    score:"スコアアタック", ranking:"ランキング", records:"旅行記録", resume:"つづきから",
    back:"← タイトルへ戻る", settings:"設定", sound:"サウンド", bgm:"BGM音量",
    se:"効果音音量", language:"言語", appInfo:"アプリ情報", version:"バージョン", lastUpdated:"最終更新", "audio-note":"BGMと交通機関の効果音を再生します。音量はいつでも変更できます。",
    setup:"旅行の準備", difficulty:"難易度", startSeason:"開始する季節", spring:"春", summer:"夏", autumn:"秋", winter:"冬", money:"初期所持金",
    start:"開始地点", random:"ランダムに選ぶ", startButton:"次へ",
    intro:"まずは共通設定を決めよう。", easy:"EASY", normal:"NORMAL", hard:"HARD",
    chooseLocation:"開始地点はランダム、または駅・港・空港から選べます。",
    manualStart:"自分で選ぶ", startMethod:"開始地点の決め方", transportType:"交通機関", station:"駅", port:"港", airport:"空港",
    region:"地方", prefecture:"都道府県", place:"場所", selectRegion:"地方を選択", selectPrefecture:"都道府県を選択",
    step1:"1. 共通設定", step2:"2. モード設定", step3:"3. 最終確認",
    modeSettings:"モード別設定", flagType:"チャレンジ形式", singleFlag:"単発フラッグ", continuousFlag:"連続フラッグ",
    days:"旅行日数", daysUnit:"日間", freeNote:"フリーモードでは目的地や日数を設定せず、自由に旅行できます。",
    flagNote:"目的地となる観光地と、その観光地がある拠点を目指して移動します。乗換案内は利用できません。",
    confirm:"この内容で旅行を始めますか？", startTrip:"旅行を開始する",
    edit:"設定を変更する", selectedMode:"モード", selectedDifficulty:"難易度",
    selectedMoney:"初期所持金", selectedStart:"開始地点", selectedFlag:"形式",
    returnTitle:"タイトル画面へ", yen:"円", freeTravel:"自由旅行",
    "easy-name":"EASY", "normal-name":"NORMAL", "hard-name":"HARD"
  },
  en: {
    kicker:"A SOLO TRAVEL SIMULATION ACROSS JAPAN", feedbackTitle:"Feedback & Suggestions", souvenirTitle:"Souvenir Collection", menu:"Menu", endTrip:"End Trip", free:"Free Travel", flag:"Flag Challenge",
    score:"Score Attack", ranking:"Rankings", records:"Travel Records", resume:"Continue",
    back:"← Back to Title", settings:"Settings", sound:"Sound", bgm:"BGM Volume",
    se:"Sound Effects", language:"Language", appInfo:"App Info", version:"Version", lastUpdated:"Last updated", "audio-note":"Background music and transport sound effects are enabled. Adjust their volume at any time.",
    setup:"Trip Preparation", difficulty:"Difficulty", startSeason:"Starting Season", spring:"Spring", summer:"Summer", autumn:"Autumn", winter:"Winter", money:"Starting Money",
    start:"Starting Location", random:"Choose randomly", startButton:"Next",
    intro:"Set the common travel conditions first.", easy:"EASY", normal:"NORMAL", hard:"HARD",
    chooseLocation:"Choose a random starting point or select a station, port or airport.",
    manualStart:"Choose manually", startMethod:"Starting Location Method", transportType:"Transport Type", station:"Station", port:"Port", airport:"Airport",
    region:"Region", prefecture:"Prefecture", place:"Location", selectRegion:"Select a region", selectPrefecture:"Select a prefecture",
    step1:"1. Common Settings", step2:"2. Mode Settings", step3:"3. Final Confirmation",
    modeSettings:"Mode Settings", flagType:"Challenge Type", singleFlag:"Single Flag", continuousFlag:"Continuous Flags",
    days:"Trip Duration", daysUnit:"days", freeNote:"Free Travel has no destination or day limit.",
    flagNote:"Travel to the hub where each destination is located. Route search is disabled in this mode.",
    confirm:"Start the trip with these settings?", startTrip:"Start Trip",
    edit:"Change Settings", selectedMode:"Mode", selectedDifficulty:"Difficulty",
    selectedMoney:"Starting Money", selectedStart:"Starting Location", selectedFlag:"Format",
    returnTitle:"Return to Title", yen:"JPY", freeTravel:"Free Travel",
    "easy-name":"EASY", "normal-name":"NORMAL", "hard-name":"HARD"
  }
};

let tripInProgress = false;
let sleepTransitionActive = false;
const SAVE_KEY = "tabisuru-current-trip-v1";
const TRAVEL_RECORDS_KEY = "tabisuru-travel-records-v1";

const state = {
  language: localStorage.getItem("tabisuru-language") || "ja",
  mode: null,
  settings: { difficulty:"normal", money:100000, start:"random", startSeason:"spring", flagType:"single", days:5 }
};

const $ = (selector) => document.querySelector(selector);
const titleScreen = $("#title-screen");
const subScreen = $("#sub-screen");
const subContent = $("#sub-content");
const settingsDialog = $("#settings-dialog");

// Restore saved slider values before any BGM is started.
["bgm","se"].forEach(key => {
  const saved = localStorage.getItem(`tabisuru-${key}-volume`);
  const input = $(`#${key}-volume`);
  if (saved !== null && input) { const stored=Number(saved); input.value=stored>10?Math.round(stored/10):stored; }
});

const audioSettings = {
  bgm: Math.max(0,Math.min(10,Number(localStorage.getItem("tabisuru-bgm-volume") ?? 7)>10?Math.round(Number(localStorage.getItem("tabisuru-bgm-volume"))/10):Number(localStorage.getItem("tabisuru-bgm-volume") ?? 7)))/10,
  se: Math.max(0,Math.min(10,Number(localStorage.getItem("tabisuru-se-volume") ?? 7)>10?Math.round(Number(localStorage.getItem("tabisuru-se-volume"))/10):Number(localStorage.getItem("tabisuru-se-volume") ?? 7)))/10
};
const gameAudio = {
  bgm: new Audio("assets/sounds/bgm/bgm.mp3"),
  titleBgm: new Audio("assets/sounds/bgm/titlebgm.mp3"),
  gameOver: new Audio("assets/sounds/effect/gameover.mp3"),
  gameClear: new Audio("assets/sounds/effect/gameclear.mp3"),
  missionClear: new Audio("assets/sounds/effect/missionclear.mp3"),
  settlement: new Audio("assets/sounds/effect/settlement.mp3"),
  click: new Audio("assets/sounds/effect/click.mp3"),
  effects: {
    click: "assets/sounds/effect/click.mp3",
    rail: "assets/sounds/effect/train.mp3",
    shinkansen: "assets/sounds/effect/train.mp3",
    bus: "assets/sounds/effect/bus.mp3",
    ferry: "assets/sounds/effect/ferry.mp3",
    flight: "assets/sounds/effect/plane.mp3",
    smallachieve: "assets/sounds/effect/smallachieve.mp3",
    bigachieve: "assets/sounds/effect/bigachieve.mp3",
    lose: "assets/sounds/effect/lose.mp3"
  }
};
gameAudio.bgm.loop = true;
gameAudio.bgm.preload = "none";
gameAudio.bgm.volume = audioSettings.bgm;
gameAudio.titleBgm.loop = true;
gameAudio.titleBgm.preload = "none";
gameAudio.titleBgm.volume = audioSettings.bgm;
gameAudio.gameOver.preload = "none";
gameAudio.gameOver.volume = audioSettings.se;
gameAudio.gameClear.preload = "none";
gameAudio.gameClear.volume = audioSettings.se;
gameAudio.missionClear.preload = "none";
gameAudio.missionClear.volume = audioSettings.se;
gameAudio.click.preload = "none";
let bgmStarted = false;
let titleBgmStarted = false;

function applyAudioVolumes() {
  audioSettings.bgm = Math.max(0, Math.min(10, Number($("#bgm-volume")?.value ?? 7))) / 10;
  audioSettings.se = Math.max(0, Math.min(10, Number($("#se-volume")?.value ?? 7))) / 10;
  gameAudio.bgm.volume = audioSettings.bgm;
  gameAudio.titleBgm.volume = audioSettings.bgm;
  gameAudio.gameOver.volume = audioSettings.se;
  gameAudio.gameClear.volume = audioSettings.se;
  gameAudio.missionClear.volume = audioSettings.se;
  gameAudio.settlement.volume = audioSettings.se;
}

function fadeOutGameBgm(duration=2200) {
  return new Promise(resolve => {
    const audio=gameAudio.bgm;
    const startVolume=audio.volume;
    if(audio.paused||startVolume<=0){audio.pause();audio.currentTime=0;resolve();return;}
    const startedAt=Date.now();
    const timer=window.setInterval(()=>{
      const progress=Math.min(1,(Date.now()-startedAt)/duration);
      audio.volume=startVolume*(1-progress);
      if(progress>=1){
        window.clearInterval(timer);
        audio.pause();
        audio.currentTime=0;
        audio.volume=audioSettings.bgm;
        resolve();
      }
    },50);
  });
}

function startTitleBgm() {
  applyAudioVolumes();
  gameAudio.bgm.pause();
  gameAudio.bgm.currentTime = 0;
  bgmStarted = false;
  if (titleBgmStarted && !gameAudio.titleBgm.paused) return;
  gameAudio.titleBgm.volume = audioSettings.bgm;
  gameAudio.titleBgm.play().then(() => { titleBgmStarted = true; }).catch(error => {
    console.info("Title BGM playback is waiting for user interaction:", error);
  });
}

function startGameBgm() {
  applyAudioVolumes();
  gameAudio.titleBgm.pause();
  gameAudio.titleBgm.currentTime = 0;
  titleBgmStarted = false;
  if (bgmStarted && !gameAudio.bgm.paused) return;
  gameAudio.bgm.volume = audioSettings.bgm;
  gameAudio.bgm.play().then(() => { bgmStarted = true; }).catch(error => {
    console.info("BGM playback is waiting for user interaction:", error);
  });
}
const activeGameEffects = new Set();

function stopGameEffects() {
  activeGameEffects.forEach(effect => {
    effect.pause();
    effect.currentTime = 0;
  });
  activeGameEffects.clear();
}

function playGameEffect(name) {
  const source = gameAudio.effects[name];
  if ((!source && name !== "settlement") || audioSettings.se <= 0) return;
  // 精算音は共有Audioを使い、毎回の生成・読み込み遅延を避ける。
  const effect = name === "settlement" ? gameAudio.settlement : name === "click" ? gameAudio.click : new Audio(source);
  effect.pause();
  effect.currentTime = 0;
  effect.volume = audioSettings.se * (name === "click" ? 0.5 : 1);
  effect.preload = "none";
  // 精算音は画面遷移後も最後まで再生するため、画面切替時の停止対象から除外する。
  if (name !== "settlement" && name !== "click") activeGameEffects.add(effect);
  effect.onended = () => { if (name !== "click") activeGameEffects.delete(effect); };
  effect.play().catch(error => {
    activeGameEffects.delete(effect);
    console.info("Sound effect playback was blocked:", error);
  });
}


// Click sounds are limited to the title menu and the station hub's main menu.
document.addEventListener("click", event => {
  const control = event.target.closest("#title-screen button, #sub-content .station-primary-actions button, #sub-content .station-primary-actions a, #sub-content .game-action-grid button");
  if (!control || control.disabled || control.getAttribute("aria-disabled") === "true") return;
  playGameEffect("click");
}, true);


function playGameClearSound() {
  stopGameEffects();
  gameAudio.bgm.pause();
  gameAudio.bgm.currentTime = 0;
  gameAudio.titleBgm.pause();
  gameAudio.titleBgm.currentTime = 0;
  gameAudio.gameOver.pause();
  gameAudio.gameOver.currentTime = 0;
  bgmStarted = false;
  titleBgmStarted = false;
  gameAudio.gameClear.pause();
  gameAudio.gameClear.currentTime = 0;
  gameAudio.gameClear.volume = audioSettings.se;
  if (audioSettings.se > 0) gameAudio.gameClear.play().catch(error => {
    console.info("Game-clear sound playback was blocked:", error);
  });
}

function playMissionClearSound() {
  gameAudio.missionClear.pause();
  gameAudio.missionClear.currentTime = 0;
  gameAudio.missionClear.volume = audioSettings.se;
  if (audioSettings.se > 0) gameAudio.missionClear.play().catch(error => {
    console.info("Mission-clear sound playback was blocked:", error);
  });
}

function playGameOverSound() {
  stopGameEffects();
  gameAudio.bgm.pause();
  gameAudio.bgm.currentTime = 0;
  gameAudio.titleBgm.pause();
  gameAudio.titleBgm.currentTime = 0;
  bgmStarted = false;
  titleBgmStarted = false;
  gameAudio.gameOver.pause();
  gameAudio.gameOver.currentTime = 0;
  gameAudio.gameOver.volume = audioSettings.se;
  if (audioSettings.se > 0) gameAudio.gameOver.play().catch(error => {
    console.info("Game-over sound playback was blocked:", error);
  });
}

function t(key) {
  return translations[state.language][key] || translations.ja[key] || key;
}

const uiTextEn = {
  "お問い合わせ・改善要望":"Feedback & Suggestions",
  "お土産図鑑":"Souvenir Collection",
  "メニュー":"Menu",
  "閉じる":"Close",
  "旅する47":"Tabisuru 47",
  "旅の準備":"Trip Setup",
  "開始地点を選ぶ":"Choose Starting Point",
  "開始地点の選択":"Starting Point Selection",
  "開始地点から選ぶ":"Choose Starting Point",
  "地図を読み込み中…":"Loading map…",
  "地図を拡大・縮小し、都道府県を選択してください。":"Zoom the map and select a prefecture.",
  "都道府県を選択するとオレンジ色で表示されます。":"The selected prefecture will be highlighted in orange.",
  "この都道府県から選ぶ":"Choose this prefecture",
  "ランダムに決める":"Choose Randomly",
  "ランダムに選べる交通拠点がありません。":"No eligible transport hubs are available.",
  "の交通拠点":" — Transport Hubs",
  "地図を拡大・縮小できます。地点のマーカーを選択してください。":"Zoom the map and select a location marker.",
  "全国マップへ戻る":"Back to National Map",
  "この県からランダム":"Random Location in This Prefecture",
  "には登録地点がありません。":" has no registered locations.",
  "地図上の点を押すと地点の詳細が表示されます。":"Select a point on the map to view location details.",
  "ここに決定":"Select This Location",
  "開始地点はランダム、または駅・港・空港から選べます。":"Choose a random starting point or select a station, port, or airport.",
  "本日の公共交通機関は終了しました":"Public transport has finished for today",
  "降車駅":"Get off at",
  "この列車に乗る":"Board This Train",
  "公共交通機関に乗る":"Take Public Transport",
  "時刻表":"Timetable",
  "乗換案内":"Route Search",
  "フリーパス":"Travel Passes",
  "乗り放題パスを購入・確認":"Purchase and manage unlimited travel passes",
  "全国マップ":"National Map",
  "路線と都市のつながり":"Routes and connections between cities",
  "街へ行く":"Explore Town",
  "を観光する":" — Explore the City",
  "旅の記録":"Travel Log",
  "これまでの旅を確認":"Review your journey so far",
  "スタンプラリー":"Stamp Rally",
  "全国47都道府県のスタンプを集めよう":"Collect stamps from all 47 prefectures",
  "休憩する":"Take a Break",
  "暇つぶし":"Pass the Time",
  "街並み散策":"Town Stroll",
  "過ごす時間":"Time to Spend",
  "この時間を過ごす":"Spend This Time",
  "街並み散策で":"During a town stroll, ",
  "分間過ごしました。":" minutes were spent.",
  "時間経過に応じて体力を消耗します。":"Stamina decreases as time passes.",
  "観光地への訪問やスコア加算にはなりません。":"This does not count as an attraction visit or award score.",
  "暇つぶしを始める":"Start Pastime",
  "5分単位で時間を選べます。":"Choose a duration in 5-minute increments.",
  "拠点で時間を過ごす":"Spend time at this hub",
  "集めたお土産を確認":"View collected souvenirs",
  "タクシーを呼ぶ":"Call a Taxi",
  "50km圏内の拠点へ":"Travel to a hub within 50 km",
  "所持金":"Money",
  "体力":"Stamina",
  "満腹度":"Fullness",
  "目的地":"Destination",
  "訪問する順番は自由です。好きな目的地から向かいましょう。":"Visit destinations in any order you like.",
  "達成":"Completed",
  "未達成":"Not Completed",
  "出発地":"Origin",
  "目的地を検索（駅名・都道府県など）":"Search destination (station, prefecture, etc.)",
  "出発地を検索（駅名・都道府県など）":"Search origin (station, prefecture, etc.)",
  "経路を検索":"Search Routes",
  "検索結果":"Search Results",
  "検索中…":"Searching…",
  "並び替え":"Sort By",
  "最速":"Fastest",
  "最安":"Cheapest",
  "乗換なし":"No Transfers",
  "拠点に戻る":"Back to Hub",
  "街に戻る":"Back to Town",
  "駅に戻る":"Back to Station",
  "移動中":"In Transit",
  "出発":"Departure",
  "到着予定":"Estimated Arrival",
  "車窓の景色を楽しみながら、目的地へ向かっています…":"Enjoy the scenery as you travel to your destination…",
  "乗り物アイコンの背景透過に失敗しました":"Could not remove the vehicle icon background",
  "旅の終了":"Trip Finished",
  "旅行お疲れさまでした！":"Your journey is complete!",
  "旅行日数：":"Trip Duration: ",
  "訪問した観光地：":"Places Visited: ",
  "所要時間：約":"Elapsed Time: approx. ",
  "最終地点：":"Final Location: ",
  "残金：¥":"Remaining Money: ¥",
  "この旅行は終了しました。旅の記録から内容を確認できます。":"This trip has ended. You can review it in Travel Records.",
  "タイトル画面へ":"Back to Title",
  "ゲームオーバー":"Game Over",
  "体力が尽きた":"Out of Stamina",
  "体力が0になったため、旅行は強制終了しました。":"Your trip ended because your stamina reached zero.",
  "ゲーム内通貨を使う架空のレースです。単勝：選んだ馬が1着になれば的中。オッズに応じて払戻しを受け取れます。":"This is a fictional race using in-game currency. Win by selecting the horse that finishes first. Payouts depend on the odds.",
  "出走馬":"Runners",
  "レース結果":"Race Results",
  "購入済み馬券":"Purchased Ticket",
  "単勝馬券を購入":"Buy a Win Ticket",
  "応援する馬":"Choose a Horse",
  "購入金額":"Bet Amount",
  "馬券を購入する":"Place Bet",
  "レースを開始する":"Start Race",
  "次のレースへ":"Next Race",
  "競馬場が設置された拠点で利用できます。":"Available at hubs with a racecourse.",
  "競馬":"Horse Racing",
  "宝くじ":"Lottery",
  "旅する宝くじ":"Tabisuru Lottery",
  "当選金額":"Prize Amounts",
  "前回の結果":"Previous Result",
  "払戻総額：¥":"Total Payout: ¥",
  "残念、ハズレ！":"Sorry, no win!",
  "枚購入":" tickets",
  "枚の抽選結果":"-Ticket Draw Results",
  "購入金額：¥":"Purchase Cost: ¥",
  "差引：":"Net: ",
  "お問い合わせ・改善要望":"Feedback & Suggestions",
  "ゲーム内で気づいた不具合や、追加してほしい機能などを教えてください。":"Tell us about bugs you noticed or features you'd like to see.",
  "投稿内容":"Message",
  "投稿はAIが内容を確認します。ゲームと無関係な文章や、修正対象が分からない曖昧な文章は受け付けられません。個人情報は入力しないでください。":"Submissions are reviewed by AI. Unrelated or unclear messages may be rejected. Do not include personal information.",
  "ゲームに関する内容を具体的に書いてください。":"Please describe your game-related feedback clearly.",
  "投稿内容を確認して送信":"Review and Submit",
  "投稿内容を確認中…":"Reviewing your submission…",
  "AIが投稿内容を確認しています。":"AI is reviewing your submission.",
  "内容をもう少し詳しく書いてください（8文字以上）。":"Please provide more detail (at least 8 characters).",
  "投稿は500文字以内にしてください。":"Your message must be 500 characters or fewer.",
  "送信に失敗しました。通信環境を確認して、もう一度お試しください。":"Submission failed. Check your connection and try again.",
  "地元の食堂":"Local Restaurant",
  "駅前ビジネスホテル":"Station Business Hotel",
  "駅ビル・お土産店":"Station Shopping & Souvenirs",
  "観光案内所":"Tourist Information Center",
  "観光地":"Sightseeing",
  "飲食店":"Restaurants",
  "宿泊施設":"Accommodation",
  "商業施設":"Shopping",
  "その他":"Other",
  "北海道":"Hokkaido","青森県":"Aomori","岩手県":"Iwate","宮城県":"Miyagi","秋田県":"Akita","山形県":"Yamagata","福島県":"Fukushima",
  "茨城県":"Ibaraki","栃木県":"Tochigi","群馬県":"Gunma","埼玉県":"Saitama","千葉県":"Chiba","東京都":"Tokyo","神奈川県":"Kanagawa",
  "新潟県":"Niigata","富山県":"Toyama","石川県":"Ishikawa","福井県":"Fukui","山梨県":"Yamanashi","長野県":"Nagano","岐阜県":"Gifu","静岡県":"Shizuoka","愛知県":"Aichi",
  "三重県":"Mie","滋賀県":"Shiga","京都府":"Kyoto","大阪府":"Osaka","兵庫県":"Hyogo","奈良県":"Nara","和歌山県":"Wakayama",
  "鳥取県":"Tottori","島根県":"Shimane","岡山県":"Okayama","広島県":"Hiroshima","山口県":"Yamaguchi",
  "徳島県":"Tokushima","香川県":"Kagawa","愛媛県":"Ehime","高知県":"Kochi",
  "福岡県":"Fukuoka","佐賀県":"Saga","長崎県":"Nagasaki","熊本県":"Kumamoto","大分県":"Oita","宮崎県":"Miyazaki","鹿児島県":"Kagoshima","沖縄県":"Okinawa",
  "北海道地方":"Hokkaido","東北":"Tohoku","関東":"Kanto","北陸":"Hokuriku","中部":"Chubu","近畿":"Kinki","中国":"Chugoku","四国":"Shikoku","九州":"Kyushu","沖縄":"Okinawa",
  "駅":"Station","港":"Port","空港":"Airport","観光拠点":"Tourism Hub","鉄道":"Rail","新幹線":"Shinkansen","バス":"Bus","フェリー":"Ferry","飛行機":"Airplane","タクシー":"Taxi",
  "春":"Spring","夏":"Summer","秋":"Autumn","冬":"Winter","日間":"days","日":"day","分":"min","時間":"hr","円":"JPY"
};
Object.assign(uiTextEn, {
"を代表する名物。":" is a signature local specialty. ",
"県内のお土産ショップで購入できる。":"Available at souvenir shops throughout the prefecture.",
"この拠点のお土産ショップで購入できる。":"Available at souvenir shops at this location.",
"地域限定のお土産。":"A region-exclusive souvenir.",
"この地域で親しまれている名物。":"A specialty beloved in this region.",
"観光地を訪問しよう。":"Visit sightseeing spots.",
"観光地を訪問":"Visit sightseeing spots",
"訪問済み":"Visited",
"未訪問":"Not Visited",
"未達成":"Incomplete",
"県内共通":"Available Across Prefecture",
"拠点限定":"Location Exclusive",
"銘菓・名産品":"Local Specialties & Sweets",
"伝統工芸":"Traditional Crafts",
"食文化体験":"Food Culture Experience",
"自然景観":"Natural Scenery",
"歴史・文化":"History & Culture",
"神社・寺院":"Shrines & Temples",
"城郭":"Castles",
"美術館・博物館":"Museums & Galleries",
"レジャー":"Leisure",
"温泉":"Hot Springs",
  "タイトル画面へ戻る":"Back to Title",
  "お問い合わせ・改善要望":"Feedback & Suggestions",
  "お土産図鑑":"Souvenir Collection",
  "旅行を開始する":"Start Trip",
  "旅を終了する":"End Trip",
  "タイトルへ戻る":"Back to Title",
  "戻る":"Back",
  "現在地":"Current Location",
  "街歩き":"Explore Town",
  "街を散策する":"Explore the Area",
  "周辺スポット・アクセス":"Nearby Places & Access",
  "徒歩で楽しめるスポット":"Nearby on Foot",
  "休憩する":"Take a Break",
  "駅へ戻る":"Back to Station",
  "街に戻る":"Back to Town",
  "営業時間":"Opening Hours",
  "営業時間外":"Closed",
  "営業時間内":"Open",
  "季節営業外":"Out of Season",
  "開催日外":"Not on Event Dates",
  "宿泊":"Stay Overnight",
  "食事する":"Eat",
  "商品を見る":"View Products",
  "購入する":"Purchase",
  "所持金不足":"Insufficient Funds",
  "入手済み":"Collected",
  "未入手":"Not Collected",
  "入手：":"Obtained: ",
  "県内共通":"Available Across Prefecture",
  "この拠点限定":"Exclusive to This Location",
  "拠点限定：":"Location Exclusive: ",
  "特定ショップ":"Selected Shop",
  "都道府県":"Prefecture",
  "すべて":"All",
  "全国コンプリート率 ":"National Completion: ",
  "種類":" items",
  "COLLECTION":"COLLECTION",
  "達成報酬：":"Reward: ",
  "都道府県スタンプ獲得！":"Prefecture Stamp Earned!",
  "のスタンプを獲得（":" stamp earned (",
  "閉じる":"Close",
  "認定":"CERTIFIED",
  "スタンプ獲得":"Stamp Earned",
  "旅の記録":"Travel Log",
  "これまでの旅を確認":"Review your journey so far",
  "全国マップ":"National Map",
  "路線と都市のつながり":"Routes and city connections",
  "街へ行く":"Explore Town",
  "を観光する":" — Explore the City",
  "公共交通機関に乗る":"Take Public Transport",
  "本日の公共交通機関は終了しました":"Public transport has ended for today",
  "本日の電車は終了しました。":"No more trains are running today.",
  "時刻表":"Timetable",
  "乗換案内":"Route Search",
  "フリーパス":"Travel Passes",
  "乗り放題パスを購入・確認":"Buy and manage unlimited travel passes",
  "スタンプラリー":"Stamp Rally",
  "全国47都道府県のスタンプを集めよう":"Collect stamps from all 47 prefectures",
  "拠点で時間を過ごす":"Spend time at this hub",
  "集めたお土産を確認":"View collected souvenirs",
  "タクシーを呼ぶ":"Call a Taxi",
  "50km圏内の拠点へ":"Travel to a hub within 50 km",
  "所持金":"Money",
  "体力":"Stamina",
  "満腹度":"Fullness",
  "目的地":"Destination",
  "出発地":"Origin",
  "達成":"Completed",
  "未達成":"Not Completed",
  "出発":"Departure",
  "到着予定":"Estimated Arrival",
  "移動中":"In Transit",
  "検索結果":"Search Results",
  "検索中…":"Searching…",
  "経路を検索":"Search Routes",
  "並び替え":"Sort By",
  "最速":"Fastest",
  "最安":"Cheapest",
  "乗換なし":"No Transfers",
  "拠点に戻る":"Back to Hub",
  "旅の終了":"Trip Finished",
  "旅行お疲れさまでした！":"Your journey is complete!",
  "旅行日数：":"Trip Duration: ",
  "訪問した観光地：":"Attractions Visited: ",
  "所要時間：約":"Elapsed Time: approx. ",
  "最終地点：":"Final Location: ",
  "残金：¥":"Remaining Money: ¥",
  "ゲームオーバー":"Game Over",
  "体力が尽きた":"Out of Stamina",
  "営業時間：":"Hours: ",
  "平日 ":"Weekdays ",
  "休日 ":"Weekends ",
  "名物：":"Specialty: ",
  "料理：":"Cuisine: ",
  "合計約":"Approx. total ",
  "分":" min",
  "無料":"Free",
  "アクセス：":"Access: ",
  "営業期間：":"Season: ",
  "開催日：":"Event dates: ",
  "訪問済み":"Visited",
  "スコアミッション対象":"Score Mission Target",
  "競馬場へ":"Visit Racecourse",
  "季節限定スポットのうち":"Seasonal attractions: ",
  "件は、別の季節に訪問できます。":" can be visited in another season.",
  "現在は":"Current season: ",
  "街の施設を選んで行動":"Choose a place in town to take action",
  "表示範囲":"Map Area",
  "本土":"Mainland",
  "島嶼部":"Islands",
  "選択":"Select",
  "選択してください":"Please select",
  "ランダムに決める":"Choose Randomly",
  "この県からランダム":"Random in This Prefecture",
  "全国マップへ戻る":"Back to National Map",
  "ここに決定":"Choose This Location",
  "開始地点を選ぶ":"Choose Starting Point",
  "地図を読み込み中…":"Loading map…",
  "地図を拡大・縮小できます。地点のマーカーを選択してください。":"Zoom the map and select a location marker.",
  "地図上の点を押すと地点の詳細が表示されます。":"Select a point on the map to view its details.",
  "投稿内容":"Message",
  "ゲーム内で気づいた不具合や、追加してほしい機能などを教えてください。":"Tell us about bugs or features you'd like to see.",
  "ゲームに関する内容を具体的に書いてください。":"Please describe your game-related feedback clearly.",
  "投稿はAIが内容を確認します。ゲームと無関係な文章や、修正対象が分からない曖昧な文章は受け付けられません。個人情報は入力しないでください。":"Submissions are reviewed by AI. Unrelated or unclear messages may be rejected. Do not include personal information.",
  "例：スタンプラリーの一覧が長く、目的のスタンプを探しにくいです。":"Example: The stamp rally list is long and makes it hard to find a stamp.",
  "投稿内容を確認して送信":"Review and Submit",
  "投稿内容を確認中…":"Reviewing your submission…",
  "AIが投稿内容を確認しています。":"AI is reviewing your submission.",
  "内容をもう少し詳しく書いてください（8文字以上）。":"Please provide more detail (at least 8 characters).",
  "投稿は500文字以内にしてください。":"Your message must be 500 characters or fewer.",
  "送信に失敗しました。通信環境を確認して、もう一度お試しください。":"Submission failed. Check your connection and try again.",
  "投稿を受け付けられませんでした。":"Your submission could not be accepted.",
  "銘菓・名産品":"Local Specialties & Sweets",
  "伝統工芸":"Traditional Crafts",
  "食品":"Food",
  "工芸品":"Crafts",
  "お菓子":"Sweets",
  "飲料":"Drinks",
  "雑貨":"Goods",
  "地酒":"Local Beverages",
  "海産物":"Seafood",
  "農産物":"Farm Products",
  "県内共通商品":"Prefecture-wide Item",
  "拠点限定商品":"Location-exclusive Item",
  "入手日時":"Date Obtained",
  "全国コンプリート率":"National Completion Rate",
  "旅する47":"Tabisuru 47",
  "メニュー":"Menu",
  "設定":"Settings",
  "サウンド":"Sound",
  "言語":"Language"
});

Object.assign(uiTextEn, {
"日本全国ひとり旅シミュレーション":"A Solo Travel Simulation Across Japan",
"難易度":"Difficulty",
"開始する季節":"Starting Season",
"初期所持金":"Starting Money",
"開始地点":"Starting Location",
"ランダムに選ぶ":"Choose Randomly",
"まずは共通設定を決めよう。":"Set the common settings first.",
"開始地点はランダム、または駅・港・空港から選べます。":"Choose a random starting point or select a station, port, or airport.",
"自分で選ぶ":"Choose Manually",
"開始地点の決め方":"Starting Location Method",
"交通機関":"Transport",
"地方":"Region",
"場所":"Location",
"地方を選択":"Select a Region",
"都道府県を選択":"Select a Prefecture",
"場所を選択":"Select a Location",
"開始地点の選択":"Starting Location Selection",
"ランダムに決定":"Choose Randomly",
"この条件で進む":"Continue",
"1. 共通設定":"1. Common Settings",
"2. モード設定":"2. Mode Settings",
"3. 最終確認":"3. Final Confirmation",
"モード別設定":"Mode Settings",
"チャレンジ形式":"Challenge Type",
"単発フラッグ":"Single Flag",
"連続フラッグ":"Multi-Flag Challenge",
"旅行日数":"Trip Duration",
"日間":"days",
"フリーモードでは目的地や日数を設定せず、自由に旅行できます。":"Free Travel has no destination or duration limit.",
"この内容で旅行を始めますか？":"Start your trip with these settings?",
"旅行を開始する":"Start Trip",
"設定を変更する":"Change Settings",
"モード":"Mode",
"形式":"Format",
"自由旅行":"Free Travel",
"在来線":"Local Train",
"新幹線":"Shinkansen",
"バス":"Bus",
"フェリー":"Ferry",
"飛行機":"Airplane",
"出発地":"Origin",
"目的地":"Destination",
"出発地を検索（駅名・都道府県など）":"Search origin (station, prefecture, etc.)",
"目的地を検索（駅名・都道府県など）":"Search destination (station, prefecture, etc.)",
"拠点に戻る":"Back to Hub",
"出発地：":"Origin: ",
"目的地：":"Destination: ",
"観光拠点":"Travel Hub",
"検索中…":"Searching…",
"経路を検索":"Search Routes",

"最速":"Fastest",
"最安":"Cheapest",
"乗換なし":"No Transfers",
"時間":" hours",
" 発 → ":" departs → ",
"分 ／ 乗換 ":" min / Transfers: ",
"乗換経路の確認":"Review Route",
"検索結果へ戻る":"Back to Search Results",
"所持金不足":"Insufficient Funds",
"ここまで乗車する":"Travel to This Stop",
"距離 約":"Distance: approx. ",
"街の休憩スポット":"Town Rest Area",
"駅の休憩スペース":"Station Rest Area",
"ひと休み":"Short Break",
"短時間の休憩。体力を少し回復します。":"A short break to restore a little stamina.",
"ゆっくり休む":"Take a Relaxing Break",
"1時間かけて体力をしっかり回復します。":"Rest for an hour and recover a good amount of stamina.",
"しっかり休む":"Take a Long Break",
"長めに休み、体力を大きく回復します。":"A longer break that restores a large amount of stamina.",
"休憩ラウンジ":"Rest Lounge",
"有料休憩スペース":"Paid Rest Area",
"設備の整った場所で効率よく体力を回復します。":"Recover stamina efficiently in a well-equipped space.",
"ラウンジでゆっくり":"Relax in the Lounge",
"落ち着いた空間で、より多くの体力を回復します。":"Restore more stamina in a calm, comfortable space.",
"無料":"Free",
"この休憩を選ぶ":"Choose This Break",
"休憩":"Rest",
"街に戻る":"Back to Town",
"駅に戻る":"Back to Station",
"休憩完了":"Break Complete",
"旅行":"Trip",
"分 ／ 交通費：¥":" min / Transport: ¥",
"旅の記録":"Travel Log",
"食文化体験":"Food Culture Experience",
"地方の観光地を3つ訪問":"Visit three attractions in the region",
"地方にある対象観光地を3か所訪問しよう。":"Visit three eligible attractions in this region.",
"ラーメン":"Ramen",
"のラーメン店を3店舗訪問":"Visit 3 Ramen Restaurants",
"内の異なるラーメン店を3店舗訪問しよう。":"Visit three different ramen restaurants in the selected area.",
"の全駅に立ち寄る":"Visit Every Station on the Line",
"対象路線の":"on the selected route",
"駅すべてに立ち寄ろう。":"Visit every station on the route.",
"ミッション達成":"Mission Complete",
"旅を続ける":"Continue Trip",
"スコア記録を保存できませんでした:":"Could not save score record: ",
"スコアアタックをリタイアしました":"Score Attack Abandoned",
"体力切れでゲームオーバー":"Game Over: Out of Stamina",
"スコアアタック終了！":"Score Attack Finished!",
"途中リタイアとして記録しました。":"Recorded as an early retirement.",
"設定した旅行日数が終了しました。":"The selected trip duration has ended.",
"旅行終了":"Trip Ended",
"クリア":"Clear",
"体力切れ":"Out of Stamina",
"リタイア":"Retired",
"日時不明":"Date Unknown",
"不明":"Unknown",
"記録なし":"No Records",
" ／ 最終地点：":" / Final Location: ",
"か所 ／ 残金 ¥":" places / Remaining: ¥",
"ランキングを読み込めませんでした:":"Could not load rankings: ",
"途中リタイア":"Retired Early",
"完走":"Completed",
" ／ 開始：":" / Started: ",
"現在の体力：":"Current Stamina: ",
"体力回復":"Stamina Recovery",
"休憩時間：":"Break Duration: ",
"料金：":"Cost: ",
"現在時刻：":"Current Time: ",
"現在地":"Current Location",
"街歩き":"Explore Town",
"観光地":"Attractions",
"娯楽":"Entertainment",
"飲食店":"Restaurants",
"宿泊施設":"Accommodation",
"お土産ショップ":"Souvenir Shops",
"その他":"Other",
"行く":"Go",
"訪問済み":"Visited",
"営業時間外":"Closed",
"季節営業外":"Out of Season",
"開催日外":"Not on Event Dates",
"食事する":"Eat",
"宿泊":"Stay",
"商品を見る":"View Items",
"購入する":"Buy",
"行動":"Action",
"周辺スポット・アクセス":"Nearby Places & Access",
"徒歩で楽しめるスポット":"Nearby Attractions on Foot",
"アクセス：":"Access: ",
"営業時間：":"Opening Hours: ",
"営業期間：":"Season: ",
"開催日：":"Event Dates: ",
"平日 ":"Weekdays ",
"休日 ":"Weekends ",
"名物：":"Specialty: ",
"料理：":"Cuisine: ",
"合計約":"Approx. total ",
"合計 ¥":"Total ¥",
"今夜 ¥":"Tonight ¥",
"種類のお土産":" souvenir items",
"種類":" items",
"営業時間内":"Open",
"現在は":"Current season: ",
"季節限定スポットのうち":"Seasonal attractions: ",
"件は、別の季節に訪問できます。":" can be visited in another season.",
"都道府県スタンプ獲得！":"Prefecture Stamp Earned!",
"のスタンプを獲得（":" stamp earned (",
"達成報酬：":"Achievement Reward: ",
"認定":"CERTIFIED",
"閉じる":"Close",
"お土産図鑑を見る":"View Souvenir Collection",
"入手済み":"Collected",
"未入手":"Not Collected",
"県内共通":"Available Across Prefecture",
"この拠点限定":"Exclusive to This Location",
"拠点限定：":"Location Exclusive: ",
"特定ショップ":"Selected Shop",
"入手：":"Obtained: ",
"全国コンプリート率 ":"National Completion: ",
"COLLECTION":"COLLECTION",
"全国コンプリート率":"National Completion Rate",
"お問い合わせ・改善要望":"Feedback & Suggestions",
"投稿を受け付けました。チャットで確認してから修正に進みます。":"Your feedback has been received. It will be reviewed in chat before changes are made.",
"このショップの商品データがありません。":"No products are listed for this shop.",
"体力が0になったため、旅行は強制終了しました。":"Your trip ended because your stamina reached zero.",
"旅行日数：":"Trip Duration: ",
"訪問した観光地：":"Attractions Visited: "
});

Object.assign(uiTextEn, {
  "ラーメン": "Ramen",
  "うどん": "Udon",
  "そば": "Soba",
  "焼きそば": "Yakisoba",
  "丼もの": "Rice Bowls",
  "カレー": "Curry",
  "粉もの": "Griddle Dishes",
  "餃子": "Gyoza",
  "肉料理": "Meat Dishes",
  "鍋・汁物": "Hot Pots & Soups",
  "揚げ物": "Fried Dishes",
  "寿司・海鮮": "Sushi & Seafood",
  "洋食": "Western Dishes",
  "バーガー": "Burgers",
  "スイーツ・軽食": "Sweets & Snacks",
  "郷土料理": "Local Cuisine",
  "麺類": "Noodle Dishes",
  "定食": "Set Meals",
  "軽食・ご飯もの": "Snacks & Rice Dishes",
  "名物：": "Specialty: ",
  "の専門店": " Specialty Restaurant",
  "地元の名物料理「": "Try the local specialty “",
  "」を味わえる店。": "” restaurant.",
  "のご当地グルメを3店舗で味わう": " local specialties at three restaurants",
  "ジャンル「": "Cuisine category “",
  "」のご当地グルメを3店舗で味わおう。": "” — enjoy local specialties at three restaurants.",
  "豚丼": "Butadon",
  "オホーツク北見塩やきそば": "Okhotsk Kitami Salt Yakisoba",
  "ザンギ": "Zangi",
  "スープカレー": "Soup Curry",
  "ホッキ貝料理": "Surf Clam Dishes",
  "エスカロップ": "Escalope",
  "函館ご当地バーガー": "Hakodate Local Burger",
  "美唄焼き鳥": "Bibai Yakitori",
  "富良野オムカレー": "Furano Omelet Curry",
  "室蘭やきとり": "Muroran Yakitori",
  "青森生姜味噌おでん": "Aomori Ginger Miso Oden",
  "黒石やきそば": "Kuroishi Yakisoba",
  "八戸せんべい汁": "Hachinohe Senbei Soup",
  "十和田バラ焼き": "Towada Barayaki",
  "盛岡じゃじゃ麺": "Morioka Jajamen",
  "盛岡冷麺": "Morioka Reimen",
  "北上コロッケ": "Kitakami Croquette",
  "石巻焼きそば": "Ishinomaki Yakisoba",
  "油麸丼": "Abura-fu Rice Bowl",
  "牛たん焼き": "Grilled Beef Tongue",
  "横手やきそば": "Yokote Yakisoba",
  "あいがけ神代カレー": "Aigake Jindai Curry",
  "きりたんぽ鍋": "Kiritanpo Hot Pot",
  "冷やしラーメン": "Hiyashi Ramen",
  "どんどん焼き": "Dondon-yaki",
  "会津ソースカツ丼": "Aizu Sauce Katsudon",
  "福島の焼き鳥": "Fukushima Yakitori",
  "なみえ焼そば": "Namie Yakisoba",
  "喜多方ラーメン": "Kitakata Ramen",
  "たらし焼き": "Tarashi-yaki",
  "龍ケ崎コロッケ": "Ryugasaki Croquette",
  "水戸納豆料理": "Mito Natto Dishes",
  "じゃがいも入りやきそば": "Potato Yakisoba",
  "ポテト入りやきそば": "Potato Yakisoba (Ashikaga)",
  "宇都宮餃子": "Utsunomiya Gyoza",
  "スープ入り焼きそば": "Soup Yakisoba",
  "太田焼きそば": "Ota Yakisoba",
  "桐生ソースカツ丼": "Kiryu Sauce Katsudon",
  "ゼリーフライ": "Jelly Fry",
  "行田フライ": "Gyoda Fry",
  "雪くま": "Yukikuma Shaved Ice",
  "東松山やきとり": "Higashimatsuyama Yakitori",
  "勝浦タンタンメン": "Katsuura Tantanmen",
  "八千代カレー": "Yachiyo Curry",
  "銚子つりきんめ料理": "Choshi Kinmedai Dishes",
  "深川めし": "Fukagawa Meshi",
  "月島もんじゃ焼き": "Tsukishima Monjayaki",
  "江戸前寿司": "Edomae Sushi",
  "厚木シロコロ・ホルモン": "Atsugi Shirokoro Horumon",
  "よこすか海軍カレー": "Yokosuka Navy Curry",
  "ヨコスカネイビーバーガー": "Yokosuka Navy Burger",
  "三崎まぐろ拉麺": "Misaki Tuna Ramen",
  "たんたんたぬきの担々やきそば": "Tantan Tanuki Tantan Yakisoba",
  "足柄まさカリー": "Ashigara Masa Curry",
  "おつけだんご": "Otsuke Dango",
  "甲府鳥もつ煮": "Kofu Chicken Giblets",
  "ほうとう": "Hoto Noodles",
  "駒ヶ根ソースかつ丼": "Komagane Sauce Katsudon",
  "ローメン": "Romen Noodles",
  "信州おやき": "Shinshu Oyaki",
  "新潟イタリアン": "Niigata Italian",
  "醤油だれカツ丼": "Soy Sauce Katsudon",
  "若鶏の半身揚げ": "Half-Fried Young Chicken",
  "糸魚川ブラック焼きそば": "Itoigawa Black Yakisoba",
  "へぎそば": "Hegi Soba",
  "高岡コロッケ": "Takaoka Croquette",
  "富山ブラック": "Toyama Black Ramen",
  "ハントンライス": "Hanton Rice",
  "ボルガライス": "Volga Rice",
  "福井ソースカツ丼": "Fukui Sauce Katsudon",
  "各務原キムチ鍋": "Kakamigahara Kimchi Hot Pot",
  "奥美濃カレー": "Okumino Curry",
  "鶏ちゃん": "Keichan",
  "トマト丼": "Tomato Rice Bowl",
  "あんかけカツ丼": "Ankake Katsudon",
  "静岡おでん": "Shizuoka Oden",
  "富士宮やきそば": "Fujinomiya Yakisoba",
  "すその水ギョーザ": "Susono Water Gyoza",
  "浜松餃子": "Hamamatsu Gyoza",
  "遠州焼き": "Enshu-yaki",
  "牡蠣カバ丼": "Oyster Kaba Rice Bowl",
  "袋井宿たまごふわふわ": "Fukuroi-juku Tamago Fuwafuwa",
  "みしまコロッケ": "Mishima Croquette",
  "豊川稲荷寿司": "Toyokawa Inari Sushi",
  "あんかけスパゲティ": "Ankake Spaghetti",
  "味噌カツ": "Miso Katsu",
  "四日市とんてき": "Yokkaichi Tonteki",
  "しぐれ肉巻きおにぎり": "Shigure Meat-Wrapped Rice Ball",
  "名張牛汁": "Nabari Beef Soup",
  "津ぎょうざ": "Tsu Gyoza",
  "近江ちゃんぽん": "Omi Champon",
  "まいづる肉じゃが": "Maizuru Nikujaga",
  "ゴム焼きそば": "Gomu Yakisoba",
  "かしみん焼き": "Kashimin-yaki",
  "大阪たこ焼き": "Osaka Takoyaki",
  "大阪お好み焼き": "Osaka Okonomiyaki",
  "新世界の串カツ": "Shinsekai Kushikatsu",
  "かつめし": "Katsumeshi",
  "にくてん": "Nikuten",
  "姫路おでん": "Himeji Oden",
  "ちゃんぽん焼き": "Champon-yaki",
  "明石焼き": "Akashiyaki",
  "天理スタミナラーメン": "Tenri Stamina Ramen",
  "巾着うどん": "Kinchaku Udon",
  "大和肉鶏照焼丼": "Yamato Chicken Teriyaki Rice Bowl",
  "黒米カレー": "Black Rice Curry",
  "たっちょほねく丼": "Tatcho Honeku Rice Bowl",
  "和歌山ラーメン": "Wakayama Ramen",
  "鳥取カレー": "Tottori Curry",
  "境港の海鮮料理": "Sakaiminato Seafood",
  "とうふちくわ": "Tofu Chikuwa",
  "出雲ぜんざい": "Izumo Zenzai",
  "出雲そば": "Izumo Soba",
  "津山ホルモンうどん": "Tsuyama Hormone Udon",
  "えびめし": "Ebimeshi",
  "デミカツ丼": "Demi-katsu Rice Bowl",
  "ひるぜん焼そば": "Hiruzen Yakisoba",
  "呉冷麺": "Kure Reimen",
  "くれ肉じゃが": "Kure Nikujaga",
  "広島つけ麺": "Hiroshima Tsukemen",
  "府中焼き": "Fuchu-yaki",
  "長門やきとり": "Nagato Yakitori",
  "瓦そば": "Kawara Soba",
  "徳島ラーメン": "Tokushima Ramen",
  "讃岐うどん": "Sanuki Udon",
  "骨付鳥": "Honetsuki-dori",
  "鉄板焼鳥": "Teppan Yakitori",
  "焼豚玉子飯": "Yakitama Rice Bowl",
  "鯛めし": "Tai Meshi",
  "鍋焼きラーメン": "Nabeyaki Ramen",
  "カツオのたたき丼": "Seared Bonito Rice Bowl",
  "小倉発祥焼うどん": "Kokura Yaki Udon",
  "門司焼きカレー": "Mojiko Baked Curry",
  "久留米やきとり": "Kurume Yakitori",
  "博多ラーメン": "Hakata Ramen",
  "シシリアンライス": "Sicilian Rice",
  "たらふく丼": "Tarafuku Rice Bowl",
  "エミュー料理": "Emu Dishes",
  "大村あま辛まっ黒!カレー": "Omura Sweet-and-Spicy Black Curry",
  "佐世保バーガー": "Sasebo Burger",
  "トルコライス": "Turkish Rice",
  "小浜ちゃんぽん": "Obama Champon",
  "太平燕": "Taipien",
  "熊本ラーメン": "Kumamoto Ramen",
  "いきなり団子": "Ikinari Dango",
  "日田やきそば": "Hita Yakisoba",
  "佐伯ごまだしうどん": "Saiki Gomadashi Udon",
  "とり天": "Toriten",
  "チキン南蛮": "Chicken Nanban",
  "冷や汁": "Hiyajiru",
  "宮崎辛麺": "Miyazaki Spicy Noodles",
  "白くま": "Shirokuma Shaved Ice",
  "黒豚とんかつ": "Kurobuta Pork Cutlet",
  "さつま揚げ": "Satsuma-age",
  "タコライス": "Taco Rice",
  "沖縄そば": "Okinawa Soba",
  "ゴーヤーチャンプルー": "Goya Champuru"
});
Object.assign(uiTextEn, {"鶏飯":"Keihan Chicken Rice","島野菜定食":"Amami Island Vegetable Set Meal","対州そば":"Taishu Soba"});
Object.assign(uiTextEn, {"厚岸産生牡蠣":"Akkeshi Raw Oyster","厚岸の生牡蠣を味わう店":"Akkeshi Oyster Specialty Restaurant"});
Object.assign(uiTextEn, {"各方面の次発・次々発の行き先も確認できます。街で観光や買い物をしてから戻ることも、発車時刻まで時間を進めることもできます。":"Check the destinations of the next and following departures in each direction. You can explore or shop in town and return, or advance time to the departure.","この列車まで待つ":"Wait for This Train","まもなく発車":"Departing soon","次発":"Next","次々発":"Following","降車駅":"Get off at","行先 ":"Destination ","交通機関を選び直す":"Choose Another Transport Mode"});
let uiTextEnKeys = Object.keys(uiTextEn).sort((a,b)=>b.length-a.length);
let englishDictionaryLoaded = false;
const englishDictionaryReady = fetch("data/i18n-en.json?v=20261223-002")
  .then(response => { if(!response.ok) throw new Error("English dictionary unavailable"); return response.json(); })
  .then(dictionary => {
    Object.assign(uiTextEn, dictionary);
    uiTextEnKeys = Object.keys(uiTextEn).sort((a,b)=>b.length-a.length);
    englishDictionaryLoaded = true;
    if(state.language === "en") {
      applyLanguage();
      translateUiDom(document);
    }
  })
  .catch(error => console.warn("English localization data could not be loaded:", error));

const uiTextOriginals = new WeakMap();
const uiAttributeOriginals = new WeakMap();
const uiTranslatingNodes = new WeakSet();
Object.assign(uiTextEn, {
 "普通・快速列車に加え、特急・新幹線の乗車運賃も対象。特急料金・寝台料金は別途必要。":"Covers local, rapid and the base fare for limited express and Shinkansen. Surcharges are extra.",
 "購入したパスは、この旅行中のみ有効です。":"Purchased passes are valid only for this trip.",
 "（乗車運賃適用）":" (base fare covered)",
 "各方面の次発・次々発の行き先も確認できます。街で観光や買い物をしてから戻ることも、発車時刻まで時間を進めることもできます。":"Check the destinations of the next and following departures in each direction. You can explore or shop in town and return, or advance time to the departure.",
 "発車時刻まで進む":"Advance to Departure",
 "駅・街へ戻る":"Return to Station & Town",
 "行先 ":"Destination "
});
uiTextEnKeys = Object.keys(uiTextEn).sort((a,b)=>b.length-a.length);
function translateUiValue(value) {
  if (state.language !== "en" || !value) return value;
  const original=String(value);
  if (Object.prototype.hasOwnProperty.call(uiTextEn,original)) return uiTextEn[original];
  let translated=original;
  for(const source of uiTextEnKeys) {
    if(source.length>=2 && translated.includes(source)) translated=translated.split(source).join(uiTextEn[source]);
  }
  return translated;
}
function translateUiDom(root=document) {
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  const nodes=[];
  while(walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach(node=>{
    if(!uiTextOriginals.has(node)) uiTextOriginals.set(node,node.nodeValue);
    const original=uiTextOriginals.get(node);
    const translated=state.language==="en"?translateUiValue(original):original;
    if(node.nodeValue!==translated){uiTranslatingNodes.add(node);node.nodeValue=translated;}
  });
  if(root.nodeType===Node.ELEMENT_NODE || root===document){
    const elements=root===document?[...document.querySelectorAll("[placeholder],[aria-label],[title],[content]")]:[root,...(root.querySelectorAll?.("[placeholder],[aria-label],[title],[content]")||[])];
    elements.forEach(element=>["placeholder","aria-label","title","content"].forEach(attribute=>{
      const value=element.getAttribute(attribute);
      if(value===null)return;
      let originals=uiAttributeOriginals.get(element);
      if(!originals){originals={};uiAttributeOriginals.set(element,originals);}
      if(!(attribute in originals)) originals[attribute]=value;
      const original=originals[attribute];
      const translated=state.language==="en"?translateUiValue(original):original;
      if(value!==translated)element.setAttribute(attribute,translated);
    }));
  }
}
let languageObserverBusy=false;
const languageObserver=new MutationObserver(records=>{
  if(languageObserverBusy)return;
  languageObserverBusy=true;
  records.forEach(record=>{
    if(record.type==="characterData"){
      const node=record.target;
      if(uiTranslatingNodes.has(node)){uiTranslatingNodes.delete(node);return;}
      uiTextOriginals.set(node,node.nodeValue);
      const translated=state.language==="en"?translateUiValue(node.nodeValue):node.nodeValue;
      if(node.nodeValue!==translated){uiTranslatingNodes.add(node);node.nodeValue=translated;}
    }
    record.addedNodes?.forEach(node=>{
      if(node.nodeType===Node.TEXT_NODE){
        uiTextOriginals.set(node,node.nodeValue);
        const translated=state.language==="en"?translateUiValue(node.nodeValue):node.nodeValue;
        if(node.nodeValue!==translated){uiTranslatingNodes.add(node);node.nodeValue=translated;}
      }else if(node.nodeType===Node.ELEMENT_NODE)translateUiDom(node);
    });
  });
  languageObserverBusy=false;
});
languageObserver.observe(document.body,{childList:true,characterData:true,subtree:true});
function applyLanguage() {
  document.documentElement.lang = state.language;
  document.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = t(element.dataset.i18n);
  });
  $("#language-select").value = state.language;
  translateUiDom(document);
}

function runWithTravelLoading(kind,label,task){
 const icons={
  map:'<svg viewBox="0 0 48 48" aria-hidden="true"><path d="m5 12 12-6 14 6 12-6v30l-12 6-14-6-12 6z"/><path d="M17 6v30M31 12v30M9 15l5-2m17 3 5 2"/></svg>',
  timetable:'<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="8" y="6" width="32" height="36" rx="5"/><path d="M15 14h18M15 22h18M15 30h8M30 29l4 4 7-9"/></svg>',
  transport:'<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="9" y="5" width="30" height="33" rx="8"/><path d="M15 13h18v10H15zM15 30h.1M33 30h.1M15 42l5-5m13 5-5-5M5 44h38"/></svg>'
 };
 const overlay=document.createElement("div");
 overlay.className="travel-loading-overlay";
 overlay.setAttribute("role","status");
 overlay.setAttribute("aria-live","polite");
 overlay.innerHTML='<div class="travel-loading-card"><div class="travel-loading-scene travel-loading-'+kind+'"><span class="travel-loading-icon">'+(icons[kind]||icons.transport)+'</span><span class="travel-loading-track"></span></div><strong>'+escapeGameText(label)+'</strong><span class="travel-loading-dots"><i></i><i></i><i></i></span></div>';
 document.body.appendChild(overlay);
 const finish=()=>{overlay.classList.add("is-leaving");window.setTimeout(()=>overlay.remove(),180);};
 requestAnimationFrame(()=>window.setTimeout(()=>{
  try{Promise.resolve(task()).finally(finish);}catch(error){finish();console.error("Travel screen loading failed:",error);}
 },120));
}

function showSubScreen(content) {
  stopGameEffects();
  titleScreen.hidden = true;
  subScreen.hidden = false;
  $("#back-home").textContent = tripInProgress ? "メニュー" : "← タイトルへ戻る";
  $("#back-home").disabled = sleepTransitionActive;
  subContent.innerHTML = content;
  // Translate newly rendered game screens synchronously; do not rely on observer timing.
  translateUiDom(subContent);
  if (tripInProgress) saveCurrentTrip();
  window.scrollTo(0, 0);
}

const FEEDBACK_API_URL = "https://tabisuru47-feedback.yosito-omuraisu.workers.dev/api/feedback";

function renderFeedbackScreen() {
  showSubScreen(`
    <div class="setup-progress">FEEDBACK</div>
    <h1>お問い合わせ・改善要望</h1>
    <div class="panel feedback-panel">
      <p>ゲーム内で気づいた不具合や、追加してほしい機能などを教えてください。</p>
      <form id="feedback-form">
        <label class="feedback-label" for="feedback-message">投稿内容</label>
        <textarea id="feedback-message" name="message" maxlength="500" minlength="8" rows="6" required placeholder="例：スタンプラリーの一覧が長く、目的のスタンプを探しにくいです。"></textarea>
        <div class="feedback-counter"><span>ゲームに関する内容を具体的に書いてください。</span><output id="feedback-count">0 / 500</output></div>
        <p class="feedback-note">投稿はAIが内容を確認します。ゲームと無関係な文章や、修正対象が分からない曖昧な文章は受け付けられません。個人情報は入力しないでください。</p>
        <button class="action-button" id="feedback-submit" type="submit">投稿内容を確認して送信</button>
        <p class="feedback-status" id="feedback-status" role="status" aria-live="polite"></p>
      </form>
    </div>
  `);
  const form=$("#feedback-form"),input=$("#feedback-message"),count=$("#feedback-count");
  const submit=$("#feedback-submit"),status=$("#feedback-status");
  input.addEventListener("input",()=>{count.textContent=input.value.length+" / 500";});
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    const message=input.value.trim();
    if(message.length<8){status.className="feedback-status is-error";status.textContent="内容をもう少し詳しく書いてください（8文字以上）。";return;}
    if(message.length>500){status.className="feedback-status is-error";status.textContent="投稿は500文字以内にしてください。";return;}
    submit.disabled=true;
    submit.textContent="投稿内容を確認中…";
    status.className="feedback-status";
    status.textContent="AIが投稿内容を確認しています。";
    try{
      const response=await fetch(FEEDBACK_API_URL,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message})});
      const result=await response.json();
      if(!response.ok||!result.ok){
        status.className="feedback-status is-error";
        status.textContent=result.reason?result.message+" "+result.reason:(result.message||"投稿を受け付けられませんでした。");
        return;
      }
      status.className="feedback-status is-success";
      status.textContent=result.message+"（受付番号："+result.id+"）";
      form.reset();
      count.textContent="0 / 500";
    }catch(error){
      status.className="feedback-status is-error";
      status.textContent="送信に失敗しました。通信環境を確認して、もう一度お試しください。";
    }finally{
      submit.disabled=false;
      submit.textContent="投稿内容を確認して送信";
    }
  });
}

function setSleepTransition(active){
 sleepTransitionActive=!!active;
 const menuButton=$("#back-home");
 if(menuButton)menuButton.disabled=sleepTransitionActive;
 const existing=$("#sleep-transition-overlay");
 if(!sleepTransitionActive){existing?.remove();subContent.classList.remove("is-sleep-transition");return;}
 subContent.classList.add("is-sleep-transition");
 if(!existing){
  const overlay=document.createElement("div");
  overlay.id="sleep-transition-overlay";
  overlay.className="sleep-transition-overlay";
  overlay.setAttribute("role","status");
  overlay.setAttribute("aria-live","polite");
  overlay.innerHTML='<div class="sleep-transition-card"><span class="sleep-transition-moon"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M31.5 7.5A17 17 0 1 0 40.5 33 15 15 0 0 1 31.5 7.5Z"/></svg></span><strong>おやすみなさい…</strong><span>朝までゆっくり休んでいます</span></div>';
  document.body.appendChild(overlay);
 }
}
function goHome() {
  if(sleepTransitionActive)return;
  setSeasonalBackground();
  stopGameEffects();
  if (tripInProgress) saveCurrentTrip();
  tripInProgress = false;
  subScreen.hidden = true;
  titleScreen.hidden = false;
  state.mode = null;
  startTitleBgm();
  window.scrollTo(0, 0);
}

const modeNames = () => ({ free:t("free"), flag:t("flag"), score:t("score") });
const moneyOptions = [20000,50000,100000,500000,1000000];

const regions = [
  { name:"北海道", prefectures:["北海道"] },
  { name:"東北", prefectures:["青森県","岩手県","宮城県","秋田県","山形県","福島県"] },
  { name:"関東", prefectures:["茨城県","栃木県","群馬県","埼玉県","千葉県","東京都","神奈川県"] },
  { name:"北陸", prefectures:["新潟県","富山県","石川県","福井県"] },
  { name:"中部", prefectures:["山梨県","長野県","岐阜県","静岡県","愛知県"] },
  { name:"近畿", prefectures:["三重県","滋賀県","京都府","大阪府","兵庫県","奈良県","和歌山県"] },
  { name:"中国", prefectures:["鳥取県","島根県","岡山県","広島県","山口県"] },
  { name:"四国", prefectures:["徳島県","香川県","愛媛県","高知県"] },
  { name:"九州", prefectures:["福岡県","佐賀県","長崎県","熊本県","大分県","宮崎県","鹿児島県"] },
  { name:"沖縄", prefectures:["沖縄県"] }
];

function renderCommonSettings() {
  showSubScreen(`
    <div class="setup-progress">${t("step1")}</div>
    <h1>${t("setup")}</h1>
    <div class="panel setup-panel">
      <p class="muted">${t("intro")}</p>
      <label class="form-row"><span>${t("difficulty")}</span>
        <select id="difficulty">
          <option value="easy" ${state.settings.difficulty==="easy"?"selected":""}>EASY</option>
          <option value="normal" ${state.settings.difficulty==="normal"?"selected":""}>NORMAL</option>
          <option value="hard" ${state.settings.difficulty==="hard"?"selected":""}>HARD</option>
        </select>
      </label>
      <label class="form-row"><span>${t("startSeason")}</span>
        <select id="start-season">
          <option value="spring" ${state.settings.startSeason==="spring"?"selected":""}>${t("spring")}（4月1日）</option>
          <option value="summer" ${state.settings.startSeason==="summer"?"selected":""}>${t("summer")}（7月1日）</option>
          <option value="autumn" ${state.settings.startSeason==="autumn"?"selected":""}>${t("autumn")}（10月1日）</option>
          <option value="winter" ${state.settings.startSeason==="winter"?"selected":""}>${t("winter")}（1月1日）</option>
        </select>
      </label>
      <label class="form-row"><span>${t("money")}</span>
        <select id="starting-money">${moneyOptions.map(amount=>`<option value="${amount}" ${state.settings.money===amount?"selected":""}>¥${amount.toLocaleString()}</option>`).join("")}</select>
      </label>
      <div class="setup-actions"><button class="action-button" id="common-next" type="button">${t("startButton")}</button></div>
    </div>
  `);
  if(state.mode==="score"){
    $("#difficulty").closest(".form-row").remove();
    $("#starting-money").closest(".form-row").remove();
  }
  $("#common-next").addEventListener("click", () => {
    if(state.mode==="score"){
      state.settings.money=state.settings.days===3?100000:state.settings.days===7?300000:200000;
    }else{
      state.settings.money=Number($("#starting-money").value);
      state.settings.difficulty=$("#difficulty").value;
    }
    state.settings.startSeason=$("#start-season").value;
    state.settings.startNode=null;
    renderStartLocationSelection();
  });
}

let selectedStartPrefecture = null;

function renderStartLocationSelection() {
  selectedStartPrefecture = null;
  showSubScreen(
    '<div class="setup-progress">2. 開始地点の選択</div>'+
    '<h1>開始地点を選ぶ</h1>'+
    '<p class="muted">地図を拡大・縮小し、都道府県を選択してください。</p>'+
    '<div class="prefecture-map-wrap start-national-wrap"><div class="prefecture-map prefecture-map--national" id="start-prefecture-map">地図を読み込み中…</div></div>'+
    '<div class="selected-prefecture-confirm" id="selected-prefecture-confirm" hidden><strong id="selected-prefecture-name"></strong><button class="action-button" id="confirm-prefecture" type="button">この都道府県から選ぶ</button></div>'+
    '<p class="map-source-note">都道府県を選択するとオレンジ色で表示されます。</p>'+
    '<div class="setup-actions start-location-actions">'+
      '<button class="text-button" id="start-location-back" type="button">戻る</button>'+
      '<button class="action-button" id="start-location-random" type="button">ランダムに決める</button>'+
    '</div>'
  );
  $("#start-location-back").addEventListener("click",renderCommonSettings);
  $("#start-location-random").addEventListener("click",async()=>{
    const loadedNodes=await transportNodesReady;
    const candidates=loadedNodes.filter(node=>["station","port","airport","destination"].includes(node.type));
    if(!candidates.length){alert("ランダムに選べる交通拠点がありません。");return;}
    state.settings.startNode=candidates[Math.floor(Math.random()*candidates.length)];
    state.settings.start="random";
    renderModeSettings();
  });
  $("#confirm-prefecture").addEventListener("click",()=>{
    if(selectedStartPrefecture) renderStartPrefecturePlaces(selectedStartPrefecture);
  });
  loadPrefectureSvg("start-prefecture-map",null,(prefecture,region,path)=>{
    selectedStartPrefecture=prefecture;
    const map=$("#start-prefecture-map svg");
    map.querySelectorAll("[data-prefecture]").forEach(item=>item.classList.toggle("is-selected",item.dataset.prefecture===prefecture));
    $("#selected-prefecture-name").textContent=prefecture+"から開始地点を選択";
    $("#selected-prefecture-confirm").hidden=false;
  },{showNodes:false,zoom:true});
}

function renderStartPrefecturePlaces(prefecture) {
  showSubScreen(
    '<div class="setup-progress">2. 開始地点の選択</div>'+
    '<h1>'+prefecture+'の交通拠点</h1>'+
    '<p class="muted">地図を拡大・縮小できます。地点のマーカーを選択してください。</p>'+
    '<div class="prefecture-map-wrap prefecture-map-wrap--detail start-detail-map"><div class="tokyo-map-switch" id="start-selected-prefecture-map-tokyo-switch" hidden><span>表示範囲</span><button type="button" data-tokyo-part="mainland" class="is-active">本土</button><button type="button" data-tokyo-part="islands">島嶼部</button></div><div class="prefecture-map prefecture-map--detail" id="start-selected-prefecture-map">地図を読み込み中…</div></div>'+
    '<div class="game-panel map-node-detail" id="start-node-detail"><p class="muted">地図上の点を押すと地点の詳細が表示されます。</p></div>'+
    '<div class="setup-actions"><button class="text-button" id="start-prefecture-back" type="button">全国マップへ戻る</button><button class="action-button" id="start-location-random-prefecture" type="button">この県からランダム</button></div>'
  );
  $("#start-prefecture-back").addEventListener("click",renderStartLocationSelection);
  $("#start-location-random-prefecture").addEventListener("click",()=>{
    const candidates=transportNodes.filter(node=>node.prefecture===prefecture&&["station","port","airport","destination"].includes(node.type));
    if(!candidates.length){alert(prefecture+"には登録地点がありません。");return;}
    chooseStartNode(candidates[Math.floor(Math.random()*candidates.length)]);
  });
  loadPrefectureSvg("start-selected-prefecture-map",prefecture,null,{showNodes:true,zoom:true,onNodeSelect:node=>showStartNodeDetail(node)});
}

function showStartNodeDetail(node) {
  const typeLabel=node.type==="station"?"駅":node.type==="airport"?"空港":node.type==="destination"?"観光拠点":"港";
  const detail=$("#start-node-detail");
  if(!detail)return;
  detail.innerHTML='<span class="route-type">'+typeLabel+'</span><h2>'+node.name+'</h2><p>'+node.prefecture+' '+node.city+'</p><p class="muted">'+(node.operator||"")+'</p><p class="muted">接続：'+(node.lines||[]).join("・")+'</p><button class="game-main-button" id="confirm-start-node">ここに決定</button>';
  $("#confirm-start-node").addEventListener("click",()=>chooseStartNode(node));
}

function chooseStartNode(node) {
  state.settings.startNode=node;
  state.settings.start="manual";
  renderModeSettings();
}

function renderModeSettings() {
  const mode=state.mode;
  let body="";
  if (mode==="flag") {
    body=`
      <label class="form-row"><span>${t("flagType")}</span>
        <select id="flag-type">
          <option value="single" ${state.settings.flagType==="single"?"selected":""}>${t("singleFlag")}</option>
          <option value="continuous" ${state.settings.flagType==="continuous"?"selected":""}>${t("continuousFlag")}</option>
        </select>
      </label>
      <p class="muted">${t("flagNote")}</p>
      <label class="form-row" id="flag-count-row" ${state.settings.flagType==="single"?"hidden":""}><span>目的地の数</span>
        <select id="flag-count">${[3,5,7,10].map(n=>`<option value="${n}" ${state.settings.flagCount===n?"selected":""}>${n}か所</option>`).join("")}</select>
      </label>`;
  } else if (mode==="score") {
    const scoreBudget=state.settings.days===3?100000:state.settings.days===7?300000:200000;
    body=`
      <label class="form-row"><span>${t("days")}</span>
        <select id="trip-days">
          ${[3,5,7].map(n=>`<option value="${n}" ${state.settings.days===n?"selected":""}>${n} ${t("daysUnit")}</option>`).join("")}
        </select>
      </label>
      <div class="score-budget-preview">
        <p>初期予算：<strong id="score-budget-value">¥${scoreBudget.toLocaleString("ja-JP")}</strong></p>
        <p class="muted">追加資金はありません。交通費・食費・宿泊費は所持金から支払います。</p>
      </div>`;
  } else {
    body=`<p>${t("freeNote")}</p>`;
  }
  showSubScreen(`
    <div class="setup-progress">${t("step2")}</div>
    <h1>${t("modeSettings")}</h1>
    <div class="panel setup-panel">
      <p class="muted">${modeNames()[mode]}</p>
      ${body}
      <div class="setup-actions">
        <button class="text-button" id="mode-back" type="button">${t("edit")}</button>
        <button class="action-button" id="mode-next" type="button">${t("startButton")}</button>
      </div>
    </div>
  `);
  $("#mode-back").addEventListener("click",renderStartLocationSelection);
  const flagTypeSelect=$("#flag-type");
  if(flagTypeSelect) flagTypeSelect.addEventListener("change",()=>{ $("#flag-count-row").hidden=flagTypeSelect.value!=="continuous"; });
  const scoreDaysSelect=$("#trip-days");
  if(scoreDaysSelect) scoreDaysSelect.addEventListener("change",()=>{
    const days=Number(scoreDaysSelect.value);
    const budget=days===3?100000:days===7?300000:200000;
    $("#score-budget-value").textContent="¥"+budget.toLocaleString("ja-JP");
  });
  $("#mode-next").addEventListener("click",()=>{
    if(mode==="flag") {
      state.settings.flagType=$("#flag-type").value;
      state.settings.flagCount=state.settings.flagType==="continuous"?Number($("#flag-count").value||3):1;
    }
    if(mode==="score"){
      state.settings.days=Number($("#trip-days").value);
      state.settings.money=state.settings.days===3?100000:state.settings.days===7?300000:200000;
    }
    renderConfirmation();
  });
}

function renderConfirmation() {
  const s=state.settings;
  const rows=[
    [t("selectedMode"),modeNames()[state.mode]],
    [t("selectedDifficulty"),s.difficulty.toUpperCase()],
    [t("selectedMoney"),s.money.toLocaleString()+" "+t("yen")],
    [t("startSeason"),t(s.startSeason||"spring")+"（"+seasonStartDate(s.startSeason||"spring")+"）"],
    [t("selectedStart"),s.startNode?s.startNode.name+"（"+s.startNode.prefecture+"・"+startNodeTypeLabel(s.startNode.type)+"）":"未選択"]
  ];
  if(state.mode==="score") rows.splice(1,1);
  if(state.mode==="flag") {
    rows.push([t("selectedFlag"),s.flagType==="single"?t("singleFlag"):t("continuousFlag")]);
    if(s.flagType==="continuous") rows.push(["目的地の数",(s.flagCount||3)+"か所"]);
  }
  if(state.mode==="score"){
    rows.push([t("selectedDays"),s.days+" "+t("daysUnit")]);
  }
  showSubScreen(`
    <div class="setup-progress">${t("step3")}</div>
    <h1>${t("confirm")}</h1>
    <div class="panel setup-panel">
      <dl class="confirmation-list">${rows.map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl>
      <div class="setup-actions">
        <button class="text-button" id="confirm-back" type="button">${t("edit")}</button>
        <button class="action-button" id="begin-trip" type="button">${t("startTrip")}</button>
      </div>
    </div>
  `);
  $("#confirm-back").addEventListener("click",renderModeSettings);
  $("#begin-trip").addEventListener("click",async()=>{
    const previousSave=readSavedTrip();
    if(previousSave && !tripInProgress){
      const savedDate=previousSave.savedAt?new Date(previousSave.savedAt).toLocaleString("ja-JP"):"日時不明";
      const overwrite=window.confirm("前回の旅行データ（"+savedDate+"）があります。\n新しい旅行を始めると、前回のセーブデータは上書きされます。\n新しい旅行を始めますか？");
      if(!overwrite)return;
    }
    await startNewTrip();
  });
}

function startNodeTypeLabel(type) {
  return type==="station"?"駅":type==="airport"?"空港":type==="destination"?"観光拠点":"港";
}

async function startNewTrip() {
  const [loadedNodes]=await Promise.all([transportNodesReady,transportServicesReady]);
  // Flag and Score destinations are generated from registered attractions; wait until the places dataset is ready.
  if(state.mode==="flag"||state.mode==="score")await placesDataReady;
  const eligibleTypes=["station","port","airport","destination"];
  let selectedStart=null;

  // Use the exact node selected during setup; only choose randomly when random mode was requested.
  if(state.settings.startNode?.id){
    selectedStart=loadedNodes.find(node=>node.id===state.settings.startNode.id)||null;
  }else if(state.settings.start==="random"){
    const candidates=loadedNodes.filter(node=>eligibleTypes.includes(node.type));
    if(candidates.length)selectedStart=candidates[Math.floor(Math.random()*candidates.length)];
  }

  if(!selectedStart||!eligibleTypes.includes(selectedStart.type)){
    alert("開始地点を読み込めませんでした。もう一度、開始地点を選択してください。");
    state.settings.startNode=null;
    renderStartLocationSelection();
    return false;
  }

  state.settings.startNode=selectedStart;
  tripInProgress = true;
  demoGame.money = state.settings.money;
  demoGame.passes = [];
  demoGame.stamina = 100;
  demoGame.staminaMax = 100;
  demoGame.gameOver = false;
  demoGame.fullness = 10;
  demoGame.fullnessMax = 10;
  demoGame.minutes = 6 * 60;
  demoGame.startDate = seasonStartDate(state.settings.startSeason||"spring");
  // Weather is randomized per new trip, then remains consistent across saves and forecast refreshes.
  demoGame.weatherSeed = Math.floor(Math.random()*0x100000000)>>>0;
  // Non-weather transport incidents are independently randomized for each new trip.
  demoGame.disruptionSeed = Math.floor(Math.random()*0x100000000)>>>0;
  transportDisruptionCache.clear();
  dailyWeatherAffectedRoutesCache.clear();
  demoGame.mode = state.mode;
  demoGame.difficulty = state.settings.difficulty;
  demoGame.visitedPlaces = [];
  demoGame.travelLog = [];
  demoGame.loggedEnvironmentEventKeys = [];
  demoGame.stampRally = { prefectures: [], rewards: [], sheets: [] };
  demoGame.horseRacing = null; demoGame.horseRaceNumber = 0; demoGame.lastLotteryResult = null;
  demoGame.stampNotice = null;
  demoGame.themeStampNotice = null;
  demoGame.themeStampNotices = [];
  demoGame.lastVisitedPlace = null;
  demoGame.fullnessElapsedMinutes = 0;
  demoGame.staminaLoad = 0;
  demoGame.fullnessDistanceKm = 0;
  demoGame.flagTargets = state.mode==="flag" ? generateFlagTargets(selectedStart,state.settings.flagType,state.settings.flagCount||3) : [];
  if(state.mode==="flag"&&!demoGame.flagTargets.length){
    alert("目的地を選べませんでした。開始地点を変更してもう一度お試しください。");
    tripInProgress=false;
    renderStartLocationSelection();
    return false;
  }
  demoGame.flagTargetIndex = 0;
  demoGame.flagCompletedTargets = [];
  demoGame.flagTransportCost = 0;
  demoGame.flagStartedAtMinutes = demoGame.minutes;
  demoGame.flagCompleted = false;
  demoGame.flagRetired = false;
  demoGame.startNodeId=selectedStart.id;
  demoGame.station={
    id:selectedStart.id,
    name:selectedStart.name,
    prefecture:selectedStart.prefecture,
    city:selectedStart.city||selectedStart.name,
    region:selectedStart.region||"",
    type:startNodeTypeLabel(selectedStart.type),
    lines:selectedStart.lines||[],
    walkAreas:selectedStart.walkAreas||[],
    nearbyPlaces:selectedStart.nearbyPlaces||[],
    spots:selectedStart.spots||[]
  };
  checkStampRallyArrival(selectedStart.id);
  if(state.mode==="score") initializeScoreAttack(selectedStart);
  renderStationScreen();
  saveCurrentTrip();
  return true;
}

function openMode(mode) {
  state.mode=mode;
  state.settings={difficulty:"normal",money:mode==="score"?200000:100000,start:"random",startNode:null,startSeason:"spring",flagType:"single",flagCount:3,days:5};
  renderCommonSettings();
}

const TITLE_BACKGROUND_IMAGES = [
  { season: "spring", path: "./assets/backgrounds/spring.jpg" },
  { season: "summer", path: "./assets/backgrounds/summer.jpg" },
  { season: "autumn", path: "./assets/backgrounds/autumn.jpg" },
  { season: "winter", path: "./assets/backgrounds/winter.jpg" }
];
const TITLE_BACKGROUND_QUEUE_KEY = "tabisuru-title-background-queue-v1";
let lastTitleBackground = "";
let titleBackgroundLoadToken = 0;

function getNextTitleBackground() {
  let queue = [];
  try {
    const saved = JSON.parse(localStorage.getItem(TITLE_BACKGROUND_QUEUE_KEY) || "[]");
    if (Array.isArray(saved)) {
      queue = saved.filter(season => TITLE_BACKGROUND_IMAGES.some(item => item.season === season));
    }
  } catch (error) {
    console.info("Title background rotation will be initialized:", error);
  }

  // 4季節を毎回シャッフルし、一巡するまで重複抽選しない。
  if (!queue.length) {
    queue = TITLE_BACKGROUND_IMAGES.map(item => item.season);
    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }
  }

  const season = queue.shift();
  try {
    localStorage.setItem(TITLE_BACKGROUND_QUEUE_KEY, JSON.stringify(queue));
  } catch (error) {
    console.info("Title background rotation could not be saved:", error);
  }
  return TITLE_BACKGROUND_IMAGES.find(item => item.season === season) || TITLE_BACKGROUND_IMAGES[0];
}

function setSeasonalBackground() {
  const image = $("#title-background-image");
  const scenery = $(".scenery");
  if (!image || !scenery || TITLE_BACKGROUND_IMAGES.length !== 4) return;

  const selected = getNextTitleBackground();
  const token = ++titleBackgroundLoadToken;
  const attempted = new Set();

  const tryImage = (item) => {
    if (token !== titleBackgroundLoadToken || attempted.has(item.path)) return;
    attempted.add(item.path);
    image.onload = () => {
      if (token !== titleBackgroundLoadToken) return;
      lastTitleBackground = item.path;
      image.style.opacity = "1";
      image.dataset.season = item.season;
      image.dataset.background = item.path;
      scenery.dataset.season = item.season;
      scenery.dataset.background = item.path;
    };
    image.onerror = () => {
      const next = TITLE_BACKGROUND_IMAGES.find(candidate => !attempted.has(candidate.path));
      if (next) {
        tryImage(next);
      } else {
        image.style.opacity = "0";
        image.removeAttribute("src");
        scenery.dataset.season = "fallback";
        scenery.dataset.background = "gradient-fallback";
        console.warn("All title background images failed to load.");
      }
    };
    image.alt = "";
    image.decoding = "async";
    image.loading = "eager";
    image.style.display = "block";
    image.style.visibility = "visible";
    image.style.opacity = "0";
    scenery.style.backgroundImage = "none";
    image.src = item.path;
  };

  tryImage(selected);
}
// Title background is selected once after the DOM is ready, below.
// Try title music on load; browsers may defer playback until the first user gesture.
startTitleBgm();
titleScreen.addEventListener("click",event=>{
  if(event.target.closest("[data-mode], #resume-button")) return;
  startTitleBgm();
},true);

document.querySelectorAll("[data-mode]").forEach(button=>button.addEventListener("click",()=>{startGameBgm();openMode(button.dataset.mode);}));
$("#ranking-open").addEventListener("click",()=>renderScoreRanking());
$("#records-open").addEventListener("click",()=>renderScoreRecords());
$("#feedback-open").addEventListener("click",()=>renderFeedbackScreen());
$("#souvenirs-open").addEventListener("click",()=>renderSouvenirEncyclopedia(goHome));
$("#game-menu-close").addEventListener("click",()=>$("#game-menu-dialog").close());
const freeTripEndButton=$("#free-trip-end");
$("#back-home").addEventListener("click",()=>{ if(sleepTransitionActive)return; if(freeTripEndButton)freeTripEndButton.hidden=state.mode!=="free"; if(tripInProgress){ $("#game-menu-dialog").showModal(); } else { goHome(); } });
freeTripEndButton?.addEventListener("click",()=>{
  $("#game-menu-dialog").close();
  if(state.mode!=="free"||!tripInProgress)return;
  const elapsedMinutes=Math.max(0,Number(demoGame.minutes)-360);
  const days=Math.max(1,Math.floor(elapsedMinutes/1440)+1);
  if(!window.confirm("この旅行を終了しますか？\n終了すると、この旅行データから再開することはできません。\n旅の記録には保存されます。"))return;
  const record=saveCompletedTravelRecord({status:"completed",endReason:"manual",days,elapsedMinutes});
  renderGameFrame("旅の終了",'<div class="game-panel score-result-panel"><span class="mission-tag">TRIP FINISHED</span><h2>旅行お疲れさまでした！</h2><p>旅行日数：'+record.days+'日間</p><p>訪問した観光地：'+record.visitedCount+'か所</p><p>所要時間：約'+Math.floor(record.elapsedMinutes/60)+'時間'+(record.elapsedMinutes%60)+'分</p><p>最終地点：'+escapeGameText(demoGame.station?.name||"不明")+'</p><p>残金：¥'+record.money.toLocaleString("ja-JP")+'</p><p>この旅行は終了しました。旅の記録から内容を確認できます。</p><button class="game-main-button" id="free-trip-finished-home" type="button">タイトル画面へ</button></div>',"タイトル画面へ",goHome);
  $("#free-trip-finished-home")?.addEventListener("click",goHome);
});
$("#game-menu-return").addEventListener("click",()=>{ if(sleepTransitionActive)return; $("#game-menu-dialog").close(); if(window.confirm("タイトル画面に戻りますか？\n現在の旅行データは自動保存されます。"))goHome(); });
$("#resume-button").addEventListener("click",()=>{startGameBgm();resumeSavedTrip();});
$("#settings-open").addEventListener("click",()=>settingsDialog.showModal());

["bgm","se"].forEach(key=>{
  const input=$(`#${key}-volume`),output=$(`#${key}-value`);
  const saved=localStorage.getItem(`tabisuru-${key}-volume`);
  if(saved!==null) { const stored=Number(saved); input.value=stored>10?Math.round(stored/10):stored; }
  output.value=`${input.value} / 10`;
  input.addEventListener("input",()=>{const level=Math.max(0,Math.min(10,Number(input.value)));output.value=`${level} / 10`;localStorage.setItem(`tabisuru-${key}-volume`,String(level));applyAudioVolumes();});
});

$("#language-select").addEventListener("change",event=>{
  state.language=event.target.value;
  localStorage.setItem("tabisuru-language",state.language);
  applyLanguage();
});

setSeasonalBackground();
applyLanguage();
updateResumeButton();


let transportNodes = [];
let transportRoutes = [];
let transportPlatformLayouts = {};
let transportServices = [];
let transportServicesData = {};
let lastTransportEvents = []; // 直近の時間進行で発生した全国の発着イベント
let passCatalog = {version:1,jrPasses:[],prefecturePasses:[]};
const passCatalogReady = fetch("data/passes.json?v=20261229-1").then(r=>{if(!r.ok)throw new Error("フリーパスデータを読み込めませんでした");return r.json();}).then(data=>{passCatalog=data;return data;}).catch(error=>{console.warn("フリーパス:",error.message);return passCatalog;});
const transportNodesReady = fetch("data/transport-nodes.json?v=20261229-banetsusai-kitakata1")
  .then(response => {
    if (!response.ok) throw new Error("交通データを読み込めませんでした");
    return response.json();
  })
  .then(data => {
    transportNodes = Array.isArray(data.nodes) ? data.nodes : [];
    transportPlatformLayouts = data.platformLayouts && typeof data.platformLayouts === "object" ? data.platformLayouts : {};
    transportRoutes = Array.isArray(data.routes) ? data.routes : [];
    return transportNodes;
  })
  .catch(error => {
    console.warn("交通データ:", error.message);
    return [];
  });
const transportServicesReady = fetch("data/transport-services.json?v=20261229-banetsusai-kitakata1")
  .then(response => {
    if (!response.ok) throw new Error("運行サービスデータを読み込めませんでした");
    return response.json();
  })
  .then(data => {
    transportServicesData = data;
    transportServices = Array.isArray(data.services) ? data.services : [];
    timetableServicesCache=null;
    return transportServices;
  })
  .catch(error => {
    console.warn("運行サービス:", error.message);
    return [];
  });
Promise.all([transportNodesReady,transportServicesReady]).then(()=>{
 const validateWhenIdle=()=>{
  const report=validateTransportTimetableData();
  if(report.issues.length===0)console.info("全国ダイヤグラム検証完了:",report.serviceCount+"便系統 / "+report.stationCount+"拠点 / "+report.routeCount+"路線");
 };
 // 全便の整合性点検は初回表示・操作を止めないよう、アイドル時に実行する。
 if(typeof window.requestIdleCallback==="function")window.requestIdleCallback(validateWhenIdle,{timeout:8000});
 else window.setTimeout(validateWhenIdle,2500);
});

let placeDataByNodeId = {};
let dishCatalogById = {};
const dishesDataReady = fetch("data/dishes.json?v=20261222-005").then(response=>{if(!response.ok)throw new Error("料理データを読み込めませんでした");return response.json();}).then(data=>{dishCatalogById=Object.fromEntries((data.dishes||[]).map(dish=>[dish.id,dish]));return dishCatalogById;}).catch(error=>{console.warn("料理データ:",error.message);return {};});
const placesDataReady = fetch("data/places.json?v=20261229-convenience-stores2")
  .then(response => {
    if (!response.ok) throw new Error("施設データを読み込めませんでした");
    return response.json();
  })
  .then(data => {
    placeDataByNodeId = Object.fromEntries((data.places||[]).map(place=>[place.nodeId,place]));
    return placeDataByNodeId;
  })
  .catch(error => {
    console.warn("施設データ:", error.message);
    return {};
  });

let souvenirCatalog = {version:1,prefectures:[],shops:[],items:[]};
const souvenirCollectionKey = "tabisuru47-souvenir-collection";
const souvenirCollectionResetKey = "tabisuru47-souvenir-collection-reset-v2";
if(localStorage.getItem(souvenirCollectionResetKey)!=="done"){
  localStorage.removeItem(souvenirCollectionKey);
  localStorage.setItem(souvenirCollectionResetKey,"done");
}
function formatSouvenirAcquiredAt(value){
  if(!value)return "記録あり";
  const date=new Date(value);
  if(Number.isNaN(date.getTime()))return String(value);
  return date.toLocaleString("ja-JP",{timeZone:"Asia/Tokyo",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"});
}
function getSouvenirCollection() {
  try {
    const value=JSON.parse(localStorage.getItem(souvenirCollectionKey)||"{}");
    return value&&typeof value==="object"?value:{};
  } catch(_) { return {}; }
}
function saveSouvenirCollection(collection) {
  localStorage.setItem(souvenirCollectionKey,JSON.stringify(collection));
}
const souvenirDataReady = fetch("data/souvenirs.json?v=20261222-002")
  .then(response=>{if(!response.ok)throw new Error("お土産データを読み込めませんでした");return response.json();})
  .then(data=>{souvenirCatalog=data;return data;})
  .catch(error=>{console.warn("お土産データ:",error.message);return souvenirCatalog;});

/* Playable station/town prototype */
const demoGame = {
  station: { id:null, name:"開始地点未設定", prefecture:"", city:"", region:"", type:"" },
  money: 100000, stamina: 100, staminaMax: 100, fullness: 10, fullnessMax: 10, minutes: 6 * 60, passes: [],
  selectedRegion: "北陸",
  mission: "新潟県内の観光地を1か所訪問する"
};

function recordTravelLog(type,details={}){
 if(!Array.isArray(demoGame.travelLog))demoGame.travelLog=[];
 const entry={id:"travel-log-"+Date.now()+"-"+demoGame.travelLog.length,type,date:gameDateKey(),time:gameTime(),minute:demoGame.minutes,nodeId:demoGame.station?.id||null,...details};
 demoGame.travelLog.push(entry);
 if(demoGame.travelLog.length>1000)demoGame.travelLog=demoGame.travelLog.slice(-1000);
 return entry;
}
function saveCompletedTravelRecord(extra={}) {
  const modeLabel=modeNames()[state.mode]||"旅行";
  const startedAt=state.mode==="flag"?Number(demoGame.flagStartedAtMinutes):state.mode==="score"?Number(demoGame.scoreStartedAt):360;
  const elapsedMinutes=Number.isFinite(startedAt)?Math.max(0,demoGame.minutes-startedAt):Math.max(0,demoGame.minutes-360);
  const actualDays=Math.max(1,Math.floor(elapsedMinutes/1440)+1);
  const record={
    id:extra.id||"trip-"+Date.now(),
    finishedAt:new Date().toISOString(),
    status:"cleared",
    mode:state.mode,
    modeLabel,
    days:state.mode==="score"?(Number(state.settings.days)||actualDays):actualDays,
    startNode:demoGame.startNodeId||state.settings.startNode?.id||null,
    finalNode:demoGame.station?.id||null,
    startDate:demoGame.startDate||null,
    elapsedMinutes,
    money:Number(demoGame.money)||0,
    visitedCount:(demoGame.visitedPlaces||[]).length,
    visitedPlaces:(demoGame.visitedPlaces||[]).slice(),
    visitedStations:(state.mode==="score"&&Array.isArray(demoGame.scoreVisitedStations)?demoGame.scoreVisitedStations:[demoGame.startNodeId,demoGame.station?.id].filter(Boolean)).slice(),
    travelLog:(demoGame.travelLog||[]).map(item=>({...item})),
    travelDays:[...new Set([demoGame.startDate,gameDateKey(),...(demoGame.travelLog||[]).map(item=>item.date)].filter(Boolean))],
    attractionHistory:(demoGame.travelLog||[]).filter(item=>item.type==="attraction").map(item=>({...item})),
    transportHistory:(demoGame.travelLog||[]).filter(item=>item.type==="transport"||item.type==="taxi").map(item=>({...item})),
    foodHistory:(demoGame.travelLog||[]).filter(item=>item.type==="meal").map(item=>({...item})),
    lodgingHistory:(demoGame.travelLog||[]).filter(item=>item.type==="lodging").map(item=>({...item})),
    eventHistory:(demoGame.travelLog||[]).filter(item=>item.type==="event").map(item=>({...item})),
    totalDistanceKm:(demoGame.travelLog||[]).reduce((sum,item)=>sum+(Number(item.distanceKm)||0),0),
    settings:{...state.settings},
    ...extra
  };
  try {
    const saved=JSON.parse(localStorage.getItem(TRAVEL_RECORDS_KEY)||"[]");
    const records=Array.isArray(saved)?saved:[];
    const withoutDuplicate=records.filter(item=>item.id!==record.id);
    withoutDuplicate.push(record);
    localStorage.setItem(TRAVEL_RECORDS_KEY,JSON.stringify(withoutDuplicate.slice(-50)));
  } catch(error) {
    console.warn("旅の記録を保存できませんでした:",error);
  }
  tripInProgress=false;
  localStorage.removeItem(SAVE_KEY);
  updateResumeButton();
  return record;
}

function saveCurrentTrip() {
  if(tripInProgress&&Number(demoGame.money)<=0&&!demoGame.gameOver){triggerMoneyGameOver();return;}
  if(state.mode==="score"&&checkScoreAttackDeadline())return;
  if (!tripInProgress) return;
  try {
    const payload = {
      version: 1,
      savedAt: new Date().toISOString(),
      mode: state.mode,
      settings: state.settings,
      game: demoGame
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    updateResumeButton();
  } catch (error) {
    console.warn("旅行データを保存できませんでした:", error);
  }
}

function readSavedTrip() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    if (!saved || saved.version !== 1 || !saved.game || !saved.game.station) return null;
    return saved;
  } catch (error) {
    console.warn("保存データを読み込めませんでした:", error);
    return null;
  }
}

function updateResumeButton() {
  const button = $("#resume-button");
  if (button) button.hidden = !readSavedTrip();
}

async function resumeSavedTrip() {
  const saved = readSavedTrip();
  if (!saved) {
    alert("再開できる旅行データがありません。");
    updateResumeButton();
    return;
  }
  state.mode = saved.mode || "free";
  state.settings = saved.settings || state.settings;
  Object.assign(demoGame, saved.game);
  if(!demoGame.startDate) demoGame.startDate=seasonStartDate(state.settings.startSeason||"spring");
  if(!demoGame.startNodeId)demoGame.startNodeId=state.settings.startNode?.id||demoGame.station.id;
  if(!state.settings.startSeason) state.settings.startSeason="spring";
  tripInProgress = true;
  await Promise.all([transportNodesReady,transportServicesReady,placesDataReady]);
  if(state.mode==="score"&&typeof normalizeScoreAttackMissions==="function")normalizeScoreAttackMissions();
  renderStationScreen();
}

const demoRoutes = [
  { name:"上越新幹線", destination:"東京・新潟方面", interval:30, next:18, service:"新幹線" },
  { name:"信越本線", destination:"新潟・直江津方面", interval:30, next:12, service:"在来線" },
  { name:"上越線", destination:"越後湯沢・水上方面", interval:60, next:42, service:"在来線" },
  { name:"路線バス", destination:"長岡市内", interval:20, next:7, service:"バス" }
];
const demoPlaces = [
  {name:"長岡城跡・長岡駅周辺", category:"観光地", icon:"landmark", description:"駅周辺で歴史に触れられるスポット。", cost:0, duration:30, stamina:5, score:35},
  {name:"新潟県立近代美術館", category:"観光地", icon:"palette", description:"新潟ゆかりの作品などを楽しめる美術館。", cost:430, duration:60, stamina:10, score:70},
  {name:"地元の食堂", category:"飲食店", icon:"utensils", description:"新潟のご当地料理を楽しめる食堂。", cost:1200, duration:45, stamina:-5, score:0},
  {name:"駅前ビジネスホテル", category:"宿泊施設", icon:"bed", description:"旅の拠点となる宿泊施設。", cost:6500, duration:60, stamina:-20, score:0},
  {name:"駅ビル・お土産店", category:"商業施設", icon:"shopping-bag", description:"地元のお土産や日用品を購入できる。", cost:0, duration:20, stamina:0, score:0},
  {name:"観光案内所", category:"その他", icon:"info", description:"周辺の観光情報を確認できる。", cost:0, duration:10, stamina:0, score:0}
];
const iconPaths = {
  map:'<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15m6-12v15"/>',
  train:'<rect x="5" y="2" width="14" height="16" rx="4"/><path d="M8 22h8m-4-4v4M8 7h8M8 13h.01M16 13h.01M7 18l-2 3m12-3 2 3"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  building:'<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M9 21v-4h6v4M8 7h2m4 0h2M8 11h2m4 0h2"/>',
  landmark:'<path d="m3 10 9-7 9 7M4 10h16M5 10v10m4-10v10m6-10v10m4-10v10M3 20h18"/>',
  palette:'<circle cx="12" cy="12" r="9"/><path d="M8 13h.01M11 8h.01M16 10h.01M15 16c-3 1-4-2-2-3 2-1 5 2 2 3z"/>',
  utensils:'<path d="M7 3v7m-3-7v4a3 3 0 0 0 6 0V3m-3 7v11m10-18v18m0-18c4 3 4 8 0 10"/>',
  bed:'<path d="M3 18v-8m0 5h18v3M3 15V7m0 4h18v4M7 11V8h5v3m2 0V8h5v3"/>',
  shopping:'<path d="M4 8h16l-1 13H5L4 8zM9 8V6a3 3 0 0 1 6 0v2"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9h.01"/>',
  plane:'<path d="m2 16 20-6-20-6 5 6-5 6zm5-6 3 0m4 4 2 4"/>',
  ship:'<path d="M3 17h18l-3 4H6l-3-4zm9-14v14m0-14 6 5h-6M4 14l8 3 8-3"/>',
  bus:'<rect x="4" y="3" width="16" height="16" rx="3"/><path d="M7 7h10M7 12h.01M17 12h.01M7 19v2m10-2v2"/>',
  wallet:'<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 8h18m-5 6h.01"/>',
  heart:'<path d="M20.8 8.8c0 5-8.8 11-8.8 11s-8.8-6-8.8-11A4.8 4.8 0 0 1 12 6a4.8 4.8 0 0 1 8.8 2.8z"/>',
  meal:'<path d="M4 3v8m4-8v8M4 7h4m-2 4v10m9-18v18m0-18c4 3 4 8 0 10"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  taxi:'<path d="M5 16h14l-1-6H6l-1 6zm2-6 1-4h8l1 4M7 16v2m10-2v2M7 12h.01M17 12h.01"/>',
  back:'<path d="m15 18-6-6 6-6M9 12h12"/>',
  alert:'<path d="M12 3 2.8 20h18.4L12 3z"/><path d="M12 9v5m0 3h.01"/>'
};
function gameIcon(name, size=22) {
  return '<svg class="game-icon" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(iconPaths[name]||iconPaths.info)+'</svg>';
}
const SEASON_START_DATES = { spring:"2027-04-01", summer:"2027-07-01", autumn:"2027-10-01", winter:"2027-01-01" };
function seasonStartDate(season) { return SEASON_START_DATES[season] || SEASON_START_DATES.spring; }
function currentGameDate() {
  const start=demoGame.startDate||SEASON_START_DATES.spring;
  const [year,month,day]=start.split("-").map(Number);
  const date=new Date(Date.UTC(year,month-1,day)+Math.floor(demoGame.minutes/1440)*86400000);
  return date;
}
function currentGameSeason(date=currentGameDate()) {
  const month=date.getUTCMonth()+1;
  if(month>=3&&month<=5)return "春";
  if(month>=6&&month<=8)return "夏";
  if(month>=9&&month<=11)return "秋";
  return "冬";
}
function isPlaceAvailableOnDate(place,date=currentGameDate()) {
  if(!place||!(date instanceof Date)||Number.isNaN(date.getTime()))return false;
  const seasonKey=({春:"spring",夏:"summer",秋:"autumn",冬:"winter"})[currentGameSeason(date)]||"spring";
  const month=date.getUTCMonth()+1;
  if(Array.isArray(place.availableSeasons)&&!place.availableSeasons.includes(seasonKey))return false;
  if(Array.isArray(place.availableMonths)&&!place.availableMonths.includes(month))return false;
  const schedule=place.eventSchedule;
  if(!schedule)return true;
  if(month!==Number(schedule.month))return false;
  const day=date.getUTCDate();
  if(schedule.type==="fixed-days")return Array.isArray(schedule.days)&&schedule.days.includes(day);
  if(schedule.type==="last-weekday"){
    const lastDay=new Date(Date.UTC(date.getUTCFullYear(),month,0)).getUTCDate();
    const lastWeekday=lastDay-((new Date(Date.UTC(date.getUTCFullYear(),month-1,lastDay)).getUTCDay()-Number(schedule.weekday)+7)%7);
    return day===lastWeekday;
  }
  if(schedule.type==="first-weekday"){
    const firstWeekday=1+((Number(schedule.weekday)-new Date(Date.UTC(date.getUTCFullYear(),month-1,1)).getUTCDay()+7)%7);
    return day===firstWeekday;
  }
  return false;
}
function gameDateLabel() {
  const date=currentGameDate();
  const weekdays=["日","月","火","水","木","金","土"];
  return date.getUTCFullYear()+"年"+(date.getUTCMonth()+1)+"月"+date.getUTCDate()+"日（"+weekdays[date.getUTCDay()]+"）・"+currentGameSeason(date);
}
function gameTime() {
  const h=Math.floor(demoGame.minutes/60)%24, m=demoGame.minutes%60;
  return String(h).padStart(2,"0")+":"+String(m).padStart(2,"0");
}

function getGameTimeOfDayClass() {
  const minute=((Number(demoGame.minutes)||0)%1440+1440)%1440;
  // 朝焼け・夕焼けの時間を分け、時間経過に合わせて段階的に変化させる。
  if(minute<300||minute>=1260)return "time-night";
  if(minute<420)return "time-dawn";
  if(minute<600)return "time-morning";
  if(minute<960)return "time-day";
  if(minute<1140)return "time-evening";
  return "time-dusk";
}
function advanceGame(minutes,travel={}) {
  const elapsed=Math.max(0,Number(minutes)||0);
  const waitMinutes=Math.max(0,Number(travel.waitMinutes)||0);
  const travelMinutes=Math.max(0,Number(travel.travelMinutes)||0);
  const sleepMinutes=Math.min(elapsed,Math.max(0,Number(travel.sleepMinutes)||0));
  const staminaRecoveryMinutes=Math.min(elapsed-sleepMinutes,Math.max(0,Number(travel.staminaRecoveryMinutes)||0));
  const fullnessRecoveryMinutes=Math.min(elapsed-sleepMinutes,Math.max(0,Number(travel.fullnessRecoveryMinutes)||0));
  const distance=Math.max(0,Number(travel.distanceKm)||0);
  // 全国全便のイベント展開は負荷が大きいため、時間進行時には実行しない。
  lastTransportEvents=[];
  demoGame.minutes+=elapsed;

  // 満腹度：通常の活動中は約42分で1減少。食事中は満腹度が減らない。
  // 睡眠中は消耗を緩やかにし、翌朝に満腹度が必ず0になるのを防ぐ。
  const activeMinutes=elapsed-sleepMinutes;
  const hungerMinutes=activeMinutes-fullnessRecoveryMinutes+sleepMinutes*0.35;
  const fullnessBefore=Math.max(0,Number(demoGame.fullness)||0);
  const fullnessProgressBefore=Math.max(0,Number(demoGame.fullnessElapsedMinutes)||0)%42;
  const hungerProgressAdded=Math.max(0,hungerMinutes+distance*(120/180));
  const hungerLoad=fullnessProgressBefore+hungerMinutes+distance*(120/180);
  const hungerLoss=Math.floor(Math.max(0,hungerLoad)/42);
  demoGame.fullness=Math.max(0,fullnessBefore-hungerLoss);
  demoGame.fullnessElapsedMinutes=((Math.max(0,hungerLoad)%42)+42)%42;
  demoGame.fullnessDistanceKm=0;

  // 体力：1日の活動で夜に消耗しきる水準。休憩・睡眠中は体力が減らない。
  const activeTravelMinutes=Math.max(0,travelMinutes-sleepMinutes);
  const activeTravelRatio=travelMinutes>0?activeTravelMinutes/travelMinutes:0;
  const travelFatigueMultiplier=Math.max(.2,Math.min(2,Number(travel.fatigueMultiplier)||1));
  const distanceFatigueMultiplier=1+Math.min(.8,Math.max(0,distance-100)/500);
  const nonTravelActiveMinutes=Math.max(0,elapsed-sleepMinutes-staminaRecoveryMinutes-activeTravelMinutes);
  const previousStaminaLoad=Math.max(0,Number(demoGame.staminaLoad)||0);
  const newStaminaLoad=nonTravelActiveMinutes/12+waitMinutes/30+(activeTravelMinutes/20+distance*activeTravelRatio/60)*travelFatigueMultiplier*distanceFatigueMultiplier;

  // 満腹度が0になる前の疲労は通常どおり。0になった後の疲労だけ1.5倍にする。
  // 時間経過中に満腹度が0になった場合も、空腹だった区間の割合だけを増幅する。
  let emptyHungerRatio=0;
  if(fullnessBefore<=0){
    emptyHungerRatio=1;
  }else if(hungerProgressAdded>0){
    const progressUntilEmpty=Math.max(0,fullnessBefore*42-fullnessProgressBefore);
    emptyHungerRatio=Math.max(0,Math.min(1,(hungerProgressAdded-progressUntilEmpty)/hungerProgressAdded));
  }
  const staminaLoad=previousStaminaLoad+newStaminaLoad*(1+0.5*emptyHungerRatio);
  const staminaLoss=Math.floor(staminaLoad);
  demoGame.stamina=Math.max(0,demoGame.stamina-staminaLoss);
  demoGame.staminaLoad=staminaLoad-staminaLoss;
  // 船内休息など、移動完了時の回復をゲームオーバー判定より先に反映する。
  const directStaminaRecovery=Math.max(0,Number(travel.staminaRecovery)||0);
  if(directStaminaRecovery>0)demoGame.stamina=Math.min(getStaminaMax(),demoGame.stamina+directStaminaRecovery);
  // 飛行機での移動中は機内で休息できる想定とし、到着時の体力を最低1保証する。
  if(travel.protectStaminaOnArrival)demoGame.stamina=Math.max(1,demoGame.stamina);
  if(demoGame.stamina<=0){triggerStaminaGameOver();return;}
}
function triggerStaminaGameOver(){
  if(!tripInProgress||demoGame.gameOver)return;
  demoGame.gameOver=true;
  playGameOverSound();
  setTimeout(()=>{
    if(!tripInProgress)return;
    if(state.mode==="score"){finishScoreAttack("exhausted");return;}
    const record=saveCompletedTravelRecord({status:"exhausted",endReason:"stamina",mode:state.mode||"free",modeLabel:modeNames()[state.mode]||"旅行"});

    renderGameFrame("ゲームオーバー",'<div class="game-panel score-result-panel"><span class="mission-tag">GAME OVER</span><h2>体力が尽きた</h2><p>体力が0になったため、旅行は強制終了しました。</p><p>訪問した観光地：'+record.visitedCount+'か所</p><p>最終地点：'+escapeGameText(demoGame.station?.name||"不明")+'</p><p>残金：¥'+record.money.toLocaleString("ja-JP")+'</p><button class="game-main-button" id="exhaustion-home" type="button">タイトル画面へ</button></div>',"タイトル画面へ",goHome);
    $("#exhaustion-home")?.addEventListener("click",goHome);
  },0);
}

function triggerMoneyGameOver(){
  if(!tripInProgress||demoGame.gameOver||Number(demoGame.money)>0)return;
  demoGame.gameOver=true;
  playGameOverSound();
  setTimeout(()=>{
    if(!tripInProgress)return;
    if(state.mode==="score"){finishScoreAttack("bankrupt");return;}
    const record=saveCompletedTravelRecord({status:"bankrupt",endReason:"money",mode:state.mode||"free",modeLabel:modeNames()[state.mode]||"旅行"});
    renderGameFrame("ゲームオーバー",'<div class="game-panel score-result-panel"><span class="mission-tag">GAME OVER</span><h2>所持金が尽きた</h2><p>所持金が0円になったため、旅行は強制終了しました。</p><p>訪問した観光地：'+record.visitedCount+'か所</p><p>最終地点：'+escapeGameText(demoGame.station?.name||"不明")+'</p><p>残金：¥'+record.money.toLocaleString("ja-JP")+'</p><button class="game-main-button" id="money-gameover-home" type="button">タイトル画面へ</button></div>',"タイトル画面へ",goHome);
    $("#money-gameover-home")?.addEventListener("click",goHome);
  },0);
}

// The full async startNewTrip above initializes the selected starting node.
function renderGameFrame(title, body, backLabel="駅に戻る", backAction=renderStationScreen) {
  const backControl=title==="移動中"?"":'<button class="game-back-button" id="game-back" type="button">'+gameIcon("back",17)+escapeGameText(backLabel)+'</button>';
  showSubScreen('<div class="game-topbar"><div class="game-topbar-title"><span class="game-eyebrow">TABISURU 47 · '+escapeGameText(title)+'</span><h1>'+escapeGameText(title)+'</h1></div><div class="game-topbar-actions">'+backControl+'<div class="game-clock">'+gameIcon("clock",17)+' '+gameDateLabel()+' '+gameTime()+'</div></div></div>'+body);
  $("#game-back")?.addEventListener("click",event=>{
    event.preventDefault();
    backAction();
  });
}
function getTravelVehicleImage(mode) {
  const icons = {
    rail: "assets/icons/train.png",
    shinkansen: "assets/icons/sinkansen.png",
    bus: "assets/icons/bus.png",
    ferry: "assets/icons/ferry.png",
    flight: "assets/icons/plane.png",
    taxi: "assets/icons/taxi.png"
  };
  return icons[mode] || icons.rail;
}
function removeWhiteIconBackground(img) {
  if (!img || img.dataset.backgroundRemoved === "true") return;
  const process = () => {
    if (!img.naturalWidth || !img.naturalHeight) return;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d", { willReadFrequently:true });
      ctx.drawImage(img, 0, 0);
      const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const pixels = frame.data;
      const width = canvas.width;
      const height = canvas.height;
      const visited = new Uint8Array(width * height);
      const queue = new Int32Array(width * height);
      let head = 0;
      let tail = 0;
      const isBackgroundWhite = (pixelIndex) => {
        const i = pixelIndex * 4;
        return Math.min(pixels[i], pixels[i+1], pixels[i+2]) > 220;
      };
      const addBackgroundPixel = (pixelIndex) => {
        if (visited[pixelIndex] || !isBackgroundWhite(pixelIndex)) return;
        visited[pixelIndex] = 1;
        queue[tail++] = pixelIndex;
      };
      // Only remove near-white pixels connected to the image edges.
      // Enclosed white areas, such as vehicle windows, stay opaque.
      for (let x = 0; x < width; x++) {
        addBackgroundPixel(x);
        addBackgroundPixel((height - 1) * width + x);
      }
      for (let y = 0; y < height; y++) {
        addBackgroundPixel(y * width);
        addBackgroundPixel(y * width + width - 1);
      }
      while (head < tail) {
        const pixelIndex = queue[head++];
        const x = pixelIndex % width;
        const y = Math.floor(pixelIndex / width);
        if (x > 0) addBackgroundPixel(pixelIndex - 1);
        if (x < width - 1) addBackgroundPixel(pixelIndex + 1);
        if (y > 0) addBackgroundPixel(pixelIndex - width);
        if (y < height - 1) addBackgroundPixel(pixelIndex + width);
      }
      for (let n = 0; n < tail; n++) {
        const i = queue[n] * 4;
        const whiteness = Math.min(pixels[i], pixels[i+1], pixels[i+2]);
        pixels[i+3] = Math.round(pixels[i+3] * (255 - whiteness) / 35);
        pixels[i] = 0;
        pixels[i+1] = 0;
        pixels[i+2] = 0;
      }
      ctx.putImageData(frame, 0, 0);
      img.src = canvas.toDataURL("image/png");
      img.dataset.backgroundRemoved = "true";
    } catch (error) {
      console.warn("乗り物アイコンの背景透過に失敗しました", error);
    }
  };
  if (img.complete) process();
  else img.addEventListener("load", process, { once:true });
}

function beginTravelAnimation({from,to,mode="rail",minutes=0,detail="",walkingTransfer=false},onArrive) {
  const vehicle=walkingTransfer?"":getTravelVehicleImage(mode);
  const modeName=walkingTransfer?"徒歩連絡":({rail:"鉄道",shinkansen:"新幹線",bus:"バス",ferry:"船",flight:"飛行機",taxi:"タクシー"})[mode]||"移動";
  const walkMotion=walkingTransfer
    ?'<span class="walk-animation-footsteps" aria-hidden="true"></span><span class="walk-animation-person" aria-hidden="true"><svg viewBox="0 0 48 64" focusable="false"><circle cx="24" cy="8" r="6" fill="currentColor"/><path d="M24 17 L24 37 M24 22 L13 31 M24 22 L35 29 M24 37 L14 53 M24 37 L34 53" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 53 L9 59 M34 53 L39 59" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg></span>'
    :'<span class="travel-animation-vehicle"><img src="' + vehicle + '" alt="" aria-hidden="true" draggable="false"></span>';
  const body='<section class="travel-animation'+(walkingTransfer?' travel-animation--walk':'')+'" role="status" aria-live="polite">'+
    '<p class="travel-animation-kicker">'+modeName+'で移動中</p>'+
    '<div class="travel-animation-route"><div class="travel-animation-place"><span class="travel-animation-pin">●</span><strong>'+escapeGameText(from)+'</strong><small>出発</small></div>'+
    '<div class="travel-animation-track"><span class="travel-animation-line"></span>'+walkMotion+'</div>'+
    '<div class="travel-animation-place destination"><span class="travel-animation-pin">●</span><strong>'+escapeGameText(to)+'</strong><small>到着予定</small></div></div>'+
    '<div class="travel-animation-info"><strong>約'+Math.max(1,Math.round(minutes))+'分</strong>'+(detail?'<span>'+escapeGameText(detail)+'</span>':"")+'</div>'+
    '<p class="travel-animation-caption">'+(walkingTransfer?'連絡通路を通って、次の乗り場へ向かっています…':'車窓の景色を楽しみながら、目的地へ向かっています…')+'</p>'+
    '<div class="travel-animation-progress"><span></span></div></section>';
  renderGameFrame(walkingTransfer?"徒歩連絡中":"移動中",body);
  if(!walkingTransfer)removeWhiteIconBackground(document.querySelector(".travel-animation-vehicle img"));
  if(["rail","shinkansen","bus","ferry","flight","taxi"].includes(mode))playGameEffect(mode);
  window.setTimeout(()=>{if(typeof onArrive==="function")onArrive();},3200);
}
function getStaminaMax(){return Math.max(100,Number(demoGame.staminaMax)||100,Number(demoGame.stamina)||0);}
function getFullnessMax(){return Math.max(10,Number(demoGame.fullnessMax)||10,Number(demoGame.fullness)||0);}
function renderStatusBar() {
  return '<div class="travel-status"><div><span>所持金</span><strong>¥'+demoGame.money.toLocaleString("ja-JP")+'</strong></div><div><span>体力</span><strong>'+gameIcon("heart",15)+' '+demoGame.stamina+'/'+getStaminaMax()+'</strong></div><div><span>満腹度</span><strong>'+gameIcon("meal",15)+' '+demoGame.fullness+'/'+getFullnessMax()+'</strong></div></div>';
}
function renderFlagTargetsPanel() {
  if(state.mode!=="flag"||!Array.isArray(demoGame.flagTargets)||!demoGame.flagTargets.length)return "";
  const completed=new Set(demoGame.flagCompletedTargets||[]);
  const targets=demoGame.flagTargets;
  const done=targets.filter(target=>completed.has(target.id)).length;
  const percent=Math.round(done/targets.length*100);
  return '<section class="game-panel flag-hub-panel"><div class="flag-hub-heading"><div><span class="mission-tag">FLAG CHALLENGE</span><h2>目的地</h2></div><strong>'+done+' / '+targets.length+' 達成</strong></div><div class="flag-progress-track"><span style="width:'+percent+'%"></span></div><div class="flag-target-list">'+targets.map((target,index)=>{const isDone=completed.has(target.id);return '<div class="flag-target-item '+(isDone?'is-complete':'')+'"><span>'+(isDone?'✓':index+1)+'</span><div><strong>'+escapeGameText(target.name)+'</strong><small>'+escapeGameText(target.prefecture)+'・'+escapeGameText(target.nodeName||"拠点不明")+'（拠点）</small></div><em>'+(isDone?'達成':'未達成')+'</em></div>';}).join("")+'</div><button class="game-outline-button flag-retire-button" id="flag-retire" type="button">リタイアする</button></section>';
}

function retireFlagChallenge(){
 if(state.mode!=="flag"||demoGame.flagCompleted||demoGame.flagRetired)return;
 if(!window.confirm("フラッグモードをリタイアしますか？\n現在の進行状況を旅行記録に保存して終了します。"))return;
 demoGame.flagRetired=true;
 const targets=Array.isArray(demoGame.flagTargets)?demoGame.flagTargets:[];
 const completed=(demoGame.flagCompletedTargets||[]).slice();
 const elapsedMinutes=Math.max(0,demoGame.minutes-(Number(demoGame.flagStartedAtMinutes)||0));
 saveCompletedTravelRecord({
  status:"retired",endReason:"retired",mode:"flag",modeLabel:"フラッグモード",
  flagType:state.settings.flagType,
  flagTargets:targets.map(target=>({id:target.id,name:target.name,prefecture:target.prefecture,nodeName:target.nodeName})),
  completedTargets:completed,transportCost:Number(demoGame.flagTransportCost)||0,elapsedMinutes
 });
 renderGameFrame("フラッグチャレンジをリタイア",'<div class="game-panel score-result-panel"><span class="mission-tag">RETIRED</span><h2>リタイアしました</h2><p>達成した目的地：'+completed.length+' / '+targets.length+'か所</p><p>所要時間：約'+Math.floor(elapsedMinutes/60)+'時間'+(elapsedMinutes%60)+'分</p><p>交通費：¥'+(Number(demoGame.flagTransportCost)||0).toLocaleString("ja-JP")+'</p><p>ここまでの進行状況は旅行記録に保存されました。</p><button class="game-main-button" id="flag-retired-home" type="button">タイトル画面へ</button></div>',"タイトル画面へ",goHome);
 $("#flag-retired-home")?.addEventListener("click",goHome);
}
function renderLotteryScreen(resultMessage="",returnAction=renderTownScreen){
 const prizes=[{rank:"1等",amount:1000000,threshold:1},{rank:"2等",amount:500000,threshold:5},{rank:"3等",amount:100000,threshold:50},{rank:"4等",amount:50000,threshold:200},{rank:"5等",amount:10000,threshold:1000},{rank:"6等",amount:3000,threshold:5000}];
 const prizeRows=prizes.map(p=>'<div class="game-panel"><strong>'+p.rank+'</strong><span>　¥'+p.amount.toLocaleString("ja-JP")+'</span></div>').join("");
 const last=demoGame.lastLotteryResult;
 const lastPanel=last?'<div class="game-panel"><h3>前回の結果</h3><strong>'+escapeGameText(last.rank)+'</strong><p>'+(last.prize?'払戻総額：¥'+last.prize.toLocaleString("ja-JP"):'残念、ハズレ！')+(last.count?'（'+last.count+'枚）':'')+'</p></div>':"";
 const purchaseOptions=[1,10,50,100].map(count=>'<button class="game-outline-button lottery-buy-option" data-lottery-count="'+count+'" '+(demoGame.money<count*500?'disabled':'')+'>'+count+'枚購入<br><small>¥'+(count*500).toLocaleString("ja-JP")+'</small></button>').join("");
 const body=lastPanel+(resultMessage?'<div class="game-panel lottery-result-message">'+resultMessage+'</div>':"")+'<div class="game-panel"><span class="game-eyebrow">LOTTERY</span><h2>旅する宝くじ</h2><p>1枚 ¥500。複数枚購入すると、1枚ずつ独立して抽選されます。</p><p>所持金：<strong>¥'+Number(demoGame.money||0).toLocaleString("ja-JP")+'</strong></p><div class="lottery-purchase-options">'+purchaseOptions+'</div></div><h3>当選金額</h3><div class="stamp-reward-list lottery-prize-grid">'+prizeRows+'</div><p class="muted">当選確率は1等から順に 1/100,000・4/100,000・45/100,000・150/100,000・800/100,000・4,000/100,000。その他はハズレです。</p>';
 renderGameFrame("宝くじ",body,"街に戻る",returnAction);
 document.querySelectorAll("[data-lottery-count]").forEach(button=>button.addEventListener("click",()=>{
  const count=Number(button.dataset.lotteryCount),cost=count*500;
  if(![1,10,50,100].includes(count)||demoGame.money<cost)return;
  demoGame.money-=cost;
  const counts=Object.fromEntries(prizes.map(p=>[p.rank,0]));
  let totalPrize=0;
  for(let i=0;i<count;i++){
   const roll=Math.floor(Math.random()*100000);
   const prize=prizes.find(p=>roll<p.threshold);
   if(prize){counts[prize.rank]++;totalPrize+=prize.amount;}
  }
  demoGame.money+=totalPrize;
  demoGame.lastLotteryResult={rank:count+"枚まとめ買い",prize:totalPrize,count,prizeCounts:counts,drawnAt:gameDateKey()};
  const detail=prizes.map(p=>'<p>'+p.rank+'：'+counts[p.rank]+'本（'+(counts[p.rank]*p.amount).toLocaleString("ja-JP")+'円）</p>').join("");
  const result='<h3>'+count+'枚の抽選結果</h3>'+detail+'<hr><p><strong>購入金額：¥'+cost.toLocaleString("ja-JP")+'</strong></p><p><strong>払戻総額：¥'+totalPrize.toLocaleString("ja-JP")+'</strong></p><p><strong>差引：'+(totalPrize-cost>=0?'+':'−')+'¥'+Math.abs(totalPrize-cost).toLocaleString("ja-JP")+'</strong></p>';
  const resultEffect=totalPrize===0?"lose":totalPrize>=100000?"bigachieve":"smallachieve";
  saveCurrentTrip();
  renderLotteryScreen(result,returnAction);
  playGameEffect(resultEffect);
 }));
}
const HORSE_RACECOURSES={
 "sapporo-sta":{name:"札幌競馬場",placeId:"facility-racecourse-sapporo-sta"},
 "niigata-sta":{name:"新潟競馬場",placeId:"facility-racecourse-niigata-sta"},
 "tokyo-sta":{name:"東京競馬場",placeId:"facility-racecourse-tokyo-sta"},
 "nagoya-sta":{name:"中京競馬場",placeId:"facility-racecourse-nagoya-sta"},
 "kyoto-sta":{name:"京都競馬場",placeId:"facility-racecourse-kyoto-sta"},
 "kokura-sta":{name:"小倉競馬場",placeId:"facility-racecourse-kokura-sta"}
};
const HORSE_RACE_FIELDS=[
 {name:"あかつき",chance:.30,odds:2.5,style:"先行型"},
 {name:"しらゆき",chance:.24,odds:3.1,style:"差し型"},
 {name:"かぜのたより",chance:.18,odds:4.1,style:"逃げ型"},
 {name:"みなも",chance:.13,odds:5.8,style:"追込型"},
 {name:"ほしあかり",chance:.09,odds:8.4,style:"差し型"},
 {name:"ゆきつばき",chance:.06,odds:12.5,style:"追込型"}
];
function createHorseRace(){
 const course=HORSE_RACECOURSES[demoGame.station?.id];
 if(!course)return false;
 const number=(Number(demoGame.horseRaceNumber)||0)+1;
 demoGame.horseRaceNumber=number;
 demoGame.horseRacing={number,courseNodeId:demoGame.station.id,courseName:course.name,horses:HORSE_RACE_FIELDS.map((horse,index)=>({...horse,id:"horse-"+index})),ticket:null,winner:null,payout:0,finished:false};
 return true;
}
function renderHorseRacingScreen(){
 const course=HORSE_RACECOURSES[demoGame.station?.id];
 if(!course){renderGameFrame("競馬場","<p>競馬場が設置された拠点で利用できます。</p>","街に戻る",renderTownScreen);return;}
 if(!demoGame.horseRacing||demoGame.horseRacing.courseNodeId!==demoGame.station.id)createHorseRace();
 const race=demoGame.horseRacing;
 const horses=race.horses.map(h=>'<option value="'+h.id+'">'+escapeGameText(h.name)+'（単勝 '+h.odds.toFixed(1)+'倍）</option>').join("");
 let content='<div class="game-panel"><span class="game-eyebrow">HORSE RACING · RACE '+race.number+'</span><h2>'+escapeGameText(course.name)+'</h2><p>ゲーム内通貨を使う架空のレースです。単勝：選んだ馬が1着になれば的中。オッズに応じて払戻しを受け取れます。</p><p>所持金：<strong>¥'+Number(demoGame.money||0).toLocaleString("ja-JP")+'</strong></p></div><h3>出走馬</h3><div class="stamp-reward-list horse-field-grid">'+race.horses.map(h=>'<div class="game-panel"><strong>'+escapeGameText(h.name)+'</strong><p>'+escapeGameText(h.style)+' · 単勝 '+h.odds.toFixed(1)+'倍</p></div>').join("")+'</div>';
 if(race.finished){
  const winner=race.horses.find(h=>h.id===race.winner);
  content+='<div class="game-panel"><h3>レース結果</h3><p>1着：<strong>'+escapeGameText(winner?.name||"不明")+'</strong></p><p>'+(race.ticket&&race.ticket.horseId===race.winner?'的中！ 払戻金：¥'+race.payout.toLocaleString("ja-JP"):'不的中。今回は残念！')+'</p></div><button class="game-main-button" id="next-horse-race">次のレースへ</button>';
 }else if(race.ticket){
  const selected=race.horses.find(h=>h.id===race.ticket.horseId);
  content+='<div class="game-panel"><h3>購入済み馬券</h3><p>'+escapeGameText(selected?.name||"")+' の単勝</p><p>購入金額：¥'+race.ticket.amount.toLocaleString("ja-JP")+' · オッズ '+selected.odds.toFixed(1)+'倍</p><button class="game-main-button" id="start-horse-race">レースを開始する</button></div>';
 }else{
  content+='<div class="game-panel"><h3>単勝馬券を購入</h3><label class="form-row"><span>応援する馬</span><select class="game-select" id="horse-choice">'+horses+'</select></label><label class="form-row"><span>購入金額</span><select class="game-select" id="horse-bet-amount"><option value="100">¥100</option><option value="500" selected>¥500</option><option value="1000">¥1,000</option><option value="5000">¥5,000</option></select></label><button class="game-main-button" id="buy-horse-ticket" '+(demoGame.money<100?'disabled':'')+'>馬券を購入する</button></div>';
 }
 renderGameFrame("競馬",content,"街に戻る",renderTownScreen);
 $("#buy-horse-ticket")?.addEventListener("click",()=>{
  const horseId=$("#horse-choice")?.value,amount=Number($("#horse-bet-amount")?.value||0),horse=race.horses.find(h=>h.id===horseId);
  if(!horse||!Number.isFinite(amount)||amount<100||amount>5000||demoGame.money<amount)return;
  demoGame.money-=amount;race.ticket={horseId,amount,odds:horse.odds};saveCurrentTrip();renderHorseRacingScreen();playGameEffect("settlement");
 });
 $("#start-horse-race")?.addEventListener("click",()=>{
  if(!race.ticket||race.finished)return;
  let roll=Math.random(),winner=race.horses[race.horses.length-1];
  for(const horse of race.horses){roll-=horse.chance;if(roll<0){winner=horse;break;}}
  race.winner=winner.id;race.finished=true;
  const ticketHorse=race.horses.find(h=>h.id===race.ticket.horseId);
  let resultEffect;
  if(race.winner===race.ticket.horseId){
   race.payout=Math.floor(race.ticket.amount*ticketHorse.odds);
   demoGame.money+=race.payout;
   resultEffect=race.payout>=100000?"bigachieve":"smallachieve";
  }else{race.payout=0;resultEffect="lose";}
  saveCurrentTrip();renderHorseRacingScreen();
  playGameEffect(resultEffect);
 });
 $("#next-horse-race")?.addEventListener("click",()=>{createHorseRace();saveCurrentTrip();renderHorseRacingScreen();});
}

// Exact transport-node IDs keep each local landmark at its real game location.
const HUB_LOCAL_SCENES={
 "sapporo-sta":{className:"local-scene-hokkaido",label:"札幌テレビ塔"},
 "aomori-sta":{className:"local-scene-aomori",label:"青森ベイブリッジ"},
 "iwate-morioka-sta":{className:"local-scene-iwate",label:"岩手山と城下町"},
 "matsushima-kaigan-sta":{className:"local-scene-miyagi",label:"松島の島影"},
 "kakunodate-sta":{className:"local-scene-akita",label:"角館の武家屋敷"},
 "yamadera-sta":{className:"local-scene-yamagata",label:"山寺の堂宇"},
 "aizuwakamatsu-sta":{className:"local-scene-fukushima",label:"鶴ヶ城"},
 "mito-sta":{className:"local-scene-ibaraki",label:"偕楽園の借景"},
 "nikko-area":{className:"local-scene-tochigi",label:"日光東照宮"},
 "kusatsu-area":{className:"local-scene-gunma",label:"草津温泉の湯畑"},
 "kawagoe-sta":{className:"local-scene-saitama",label:"川越の時の鐘"},
 "narita-sta":{className:"local-scene-chiba",label:"成田山新勝寺"},
 "tokyo-sta":{className:"local-scene-tokyo",label:"東京駅丸の内駅舎と遠景の東京タワー"},
 "kamakura-sta":{className:"local-scene-kanagawa",label:"鎌倉大仏と寺社の屋根"},
 "niigata-sta":{className:"local-scene-niigata",label:"萬代橋と信濃川"},
 "nagaoka-sta":{className:"local-scene-nagaoka",label:"信濃川と東山方面の山並み"},
 "tateyama-area":{className:"local-scene-toyama",label:"立山連峰"},
 "kanazawa-sta":{className:"local-scene-ishikawa",label:"金沢城の石川門"},
 "echizen-area":{className:"local-scene-fukui",label:"東尋坊の断崖"},
 "fuji-area":{className:"local-scene-yamanashi",label:"富士山"},
 "matsumoto-sta":{className:"local-scene-nagano",label:"松本城と北アルプス"},
 "shirakawa-area":{className:"local-scene-gifu",label:"白川郷の合掌造り"},
 "atami-sta":{className:"local-scene-shizuoka",label:"熱海の海岸と温泉街"},
 "nagoya-sta":{className:"local-scene-aichi",label:"名古屋城"},
 "ise-sta":{className:"local-scene-mie",label:"伊勢神宮の宇治橋"},
 "rail-1160102":{className:"local-scene-shiga",label:"彦根城"},
 "amanohashidate-area":{className:"local-scene-kyoto",label:"天橋立"},
 "osaka-sta":{className:"local-scene-osaka",label:"大阪城天守"},
 "himeji-sta":{className:"local-scene-hyogo",label:"姫路城"},
 "nara-sta":{className:"local-scene-nara",label:"東大寺大仏殿"},
 "koyasan-area":{className:"local-scene-wakayama",label:"高野山の寺院群"},
 "tottori-sta":{className:"local-scene-tottori",label:"鳥取砂丘"},
 "izumoshi-sta":{className:"local-scene-shimane",label:"出雲大社の大社造"},
 "kurashiki-sta":{className:"local-scene-okayama",label:"倉敷美観地区"},
 "miyajima-area":{className:"local-scene-hiroshima",label:"厳島神社の大鳥居"},
 "shimonoseki-sta":{className:"local-scene-yamaguchi",label:"関門橋"},
 "naruto-sta":{className:"local-scene-tokushima",label:"鳴門海峡の渦潮"},
 "takamatsu-sta":{className:"local-scene-kagawa",label:"高松城の水堀"},
 "matsuyama-sta":{className:"local-scene-ehime",label:"松山城"},
 "kochi-sta":{className:"local-scene-kochi",label:"高知城"},
 "rail-1190202":{className:"local-scene-fukuoka",label:"門司港駅舎"},
 "rail-1190504":{className:"local-scene-saga",label:"吉野ヶ里の物見櫓"},
 "nagasaki-sta":{className:"local-scene-nagasaki",label:"長崎港と稲佐山"},
 "kumamoto-sta":{className:"local-scene-kumamoto",label:"熊本城"},
 "beppu-sta":{className:"local-scene-oita",label:"別府の湯けむり"},
 "takachiho-area":{className:"local-scene-miyazaki",label:"高千穂峡の柱状節理"},
 "sakurai-area":{className:"local-scene-kagoshima",label:"桜島"},
 "naha-kencho-sta":{className:"local-scene-okinawa",label:"首里城の城郭"},
 "hakodate-sta":{className:"local-scene-hakodate",label:"函館山から望む港町"},
 "otaru-sta":{className:"local-scene-otaru",label:"小樽運河の倉庫群"},
 "yokohama-sta":{className:"local-scene-yokohama",label:"横浜ランドマークタワー"},
 "matsue-sta":{className:"local-scene-matsue",label:"松江城"},
 "hiroshima-sta":{className:"local-scene-hiroshima-city",label:"原爆ドーム"},
 "takamatsu-sta":{className:"local-scene-takamatsu",label:"高松城と玉藻公園"}
};
const HUB_LOCAL_LANDMARK_TYPES={
 "hirosaki-sta":"castle-hirosaki",
 "nagano-sta":"zenkoji-temple",
 "takayama-sta":"takayama-oldtown",
 "kyoto-sta":"kyoto-pagoda",
 "uji-sta":"byodoin",
 "kobe-sta":"kobe-port-tower",
 "onomichi-sta":"onomichi-slope",
 "kagoshima-chuo-sta":"sakurajima",
 "toyama-sta":"toyama-castle",
 "takaoka-sta":"takaoka-buddha",
 "sapporo-sta":"sapporo-tv-tower",
 "aomori-sta":"bridge-aomori",
 "iwate-morioka-sta":"mountain",
 "matsushima-kaigan-sta":"islands",
 "kakunodate-sta":"kakunodate-oldtown",
 "yamadera-sta":"yamadera-temple",
 "aizuwakamatsu-sta":"castle-aizu",
 "mito-sta":"garden",
 "nikko-area":"nikko-shrine",
 "kusatsu-area":"kusatsu-yubatake",
 "kawagoe-sta":"kawagoe-bell",
 "narita-sta":"naritasan-temple",
 "tokyo-sta":"tokyo-station-building",
 "asakusa-sta":"tokyo-skytree",
 "hamamatsucho-sta":"tokyo-tower",
 "kamakura-sta":"buddha",
 "niigata-sta":"bridge-bandai",
 "nagaoka-sta":"shinano-river-hills",
 "tateyama-area":"mountain-range",
 "kanazawa-sta":"castle-kanazawa-gate",
 "echizen-area":"cliffs",
 "fuji-area":"fuji",
 "matsumoto-sta":"castle-matsumoto",
 "shirakawa-area":"gassho",
 "atami-sta":"coast",
 "nagoya-sta":"castle-nagoya",
 "ise-sta":"bridge-wooden",
 "rail-1160102":"castle-hikone",
 "amanohashidate-area":"sandbar",
 "osaka-sta":"castle-osaka",
 "himeji-sta":"castle-himeji",
 "nara-sta":"todaiji-hall",
 "koyasan-area":"pagoda",
 "tottori-sta":"dunes",
 "izumoshi-sta":"izumo-shrine",
 "kurashiki-sta":"kurashiki-canal",
 "miyajima-area":"torii",
 "shimonoseki-sta":"bridge-suspension",
 "naruto-sta":"whirlpool",
 "takamatsu-sta":"takamatsu-moat",
 "matsuyama-sta":"castle-matsuyama",
 "kochi-sta":"castle-kochi",
 "rail-1190202":"mojiko-station",
 "rail-1190504":"yoshinogari-watchtower",
 "nagasaki-sta":"port",
 "kumamoto-sta":"castle-kumamoto",
 "beppu-sta":"beppu-steam",
 "takachiho-area":"gorge",
 "sakurai-area":"volcano",
 "naha-kencho-sta":"castle-shuri",
 "hakodate-sta":"hakodate-mountain-view",
 "otaru-sta":"otaru-canal",
 "yokohama-sta":"yokohama-landmark-tower",
 "matsue-sta":"matsue-castle",
 "hiroshima-sta":"hiroshima-dome",
 "takamatsu-sta":"takamatsu-castle"
};
function getHubLocalLandmarkType(station){return HUB_LOCAL_LANDMARK_TYPES[String(station?.id||"")]||"";}
function getHubLocalScene(station){return HUB_LOCAL_SCENES[String(station?.id||"")]||null;}
function getHubLocalSceneClass(station){return getHubLocalScene(station)?.className||"";}

function getHubSceneryClass(station){
 const city=String(station?.city||"");
 const place=[station?.name,city,station?.prefecture].filter(Boolean).join(" ");
 const populationTiers=[
  ["scenery-urban-large",/東京都|横浜市|大阪市|名古屋市|札幌市|福岡市|神戸市|京都市|川崎市|さいたま市|広島市|仙台市|千葉市|北九州市/],
  ["scenery-urban-medium",/新潟市|浜松市|静岡市|岡山市|熊本市|相模原市|堺市|船橋市|鹿児島市|八王子市|姫路市|松山市|宇都宮市|金沢市|長野市|岐阜市|大分市|倉敷市|藤沢市|町田市|柏市|高松市|富山市|宮崎市|豊田市|高崎市|長崎市|那覇市|和歌山市|奈良市|高知市|秋田市|青森市|盛岡市|福島市|郡山市|いわき市|四日市市|春日井市|所沢市|川越市|越谷市|前橋市|甲府市|水戸市|津市|大津市|佐賀市|山口市|徳島市|福井市|鳥取市|松江市|山形市/],
  ["scenery-urban-small",/長岡市|三条市|燕市|上越市|柏崎市|新発田市|村上市|十日町市|魚沼市|南魚沼市|小千谷市|加茂市|見附市|五泉市|妙高市|糸魚川市|佐渡市|鶴岡市|酒田市|米沢市|新庄市|会津若松市|白河市|須賀川市|高岡市|小松市|敦賀市|松本市|上田市|飯田市|伊那市|諏訪市|塩尻市|沼津市|富士市|焼津市|掛川市|伊東市|熱海市|彦根市|舞鶴市|福知山市|鳥栖市|唐津市|別府市|日田市|延岡市|都城市|霧島市|鹿屋市|宜野湾市|沖縄市/]
 ];
 const tier=populationTiers.find(([_,re])=>re.test(city)||re.test(place));
 if(tier)return tier[0]+" "+getHubTerrainClass(station);
 return "scenery-rural "+getHubTerrainClass(station);
}
function getHubTerrainClass(station){
 const id=String(station?.id||"");
 const type=String(station?.type||"");
 const stationName=String(station?.name||"");
 const city=String(station?.city||"").replace(/[都道府県]/g,"");
 const place=[stationName,city].filter(Boolean).join(" ");
 // 地名だけで沿岸判定しない。同じ市内でも駅・港・空港の実所在地は異なる。
 // 位置を確認した主要拠点はIDで固定し、港は施設種別で沿岸扱いにする。
 const terrainByHubId={
  "nagaoka-sta":"terrain-plain",
  "niigata-sta":"terrain-plain",
  "niigata-port":"terrain-coast",
  "niigata-airport":"terrain-coast",
  "hamamatsu-sta":"terrain-plain",
  "shimizu-port":"terrain-coast",
  "new-chitose-airport":"terrain-rolling",
  "kushiro-airport":"terrain-rolling",
  "aomori-airport":"terrain-rolling",
  "sendai-airport":"terrain-coast",
  "narita-airport":"terrain-rolling",
  "haneda-airport":"terrain-coast",
  "chubu-airport":"terrain-coast",
  "kansai-airport":"terrain-coast",
  "hiroshima-airport":"terrain-rolling",
  "fukuoka-airport":"terrain-rolling",
  "kagoshima-airport":"terrain-rolling",
  "naha-airport":"terrain-coast",
  "komatsu-airport":"terrain-plain",
  "yonago-airport":"terrain-coast",
  "kochi-airport":"terrain-coast"
 };
 if(terrainByHubId[id])return terrainByHubId[id];
 if(type==="port"||type==="港")return "terrain-coast";
 // 登録済み港湾の座標との距離で、駅・観光拠点の沿岸性を判定する。
 // 市町村名では判定せず、近接する港がある場合だけ海辺の景観にする。
 const node=transportNodes.find(item=>item.id===id);
 const lat=Number(station?.lat??node?.lat),lon=Number(station?.lon??node?.lon);
 if(Number.isFinite(lat)&&Number.isFinite(lon)){
  const nearbyPort=transportNodes.some(port=>{
   if(port.type!=="port"||port.id===id||!Number.isFinite(port.lat)||!Number.isFinite(port.lon))return false;
   const rad=Math.PI/180,dLat=(port.lat-lat)*rad,dLon=(port.lon-lon)*rad;
   const a=Math.sin(dLat/2)**2+Math.cos(lat*rad)*Math.cos(port.lat*rad)*Math.sin(dLon/2)**2;
   return 6371*2*Math.asin(Math.sqrt(a))<=1.8;
  });
  if(nearbyPort)return "terrain-coast";
 }
 // 港湾施設・海岸駅は名称でも補完する。
 if(/港駅|港町駅|フェリーターミナル|海岸駅|マリーナ|漁港|埠頭|波止場|海浜公園/.test(stationName))return "terrain-coast";
 if(/山間|山岳|山麓|山あい|岳|峠|高原|渓谷|白馬|妙高|魚沼|十日町|飯山|高山|飛騨|奥飛騨|箱根|日光|那須|軽井沢|富良野|美瑛|阿蘇|霧島|高千穂|由布|白川|津川|只見|会津|湯沢町|南魚沼|奥多摩|秩父|中津川|木曽|大町|安曇野/.test(place))return "terrain-mountain";
 if(/新潟|長岡|三条|燕|庄内|酒田|鶴岡|秋田|大潟|佐賀平野|越後平野|岡山|帯広|十勝|筑紫平野|関東平野|濃尾平野/.test(place))return "terrain-plain";
 return "terrain-rolling";
}
function getHubLandmarkClass(station){
 const hubId=String(station?.id||"");
 // 東京エリアでは都名・区名による一括割り当てを避け、拠点IDごとの登録だけを表示する。
 if(String(station?.prefecture||"")==="東京都"){
  const tokyoLandmarks={
   "tokyo-sta":"landmark-tokyo-station",
   "asakusa-sta":"landmark-skytree",
   "hamamatsucho-sta":"landmark-tokyo-tower"
  };
  return tokyoLandmarks[hubId]||"";
 }

 const place=[station?.name,station?.city,station?.prefecture].filter(Boolean).join(" ");
 const rules=[
  ["landmark-tokyo-station",/東京駅|丸の内駅舎|丸の内口|八重洲口/],
  ["landmark-tokyo-tower",/東京タワー|神谷町駅|赤羽橋駅|芝公園駅|御成門駅/],
  ["landmark-skytree",/東京スカイツリー|とうきょうスカイツリー|スカイツリー駅|押上駅/],
  ["landmark-kaminarimon",/雷門|浅草寺|浅草駅/],
  ["landmark-fuji",/富士山|富士市|富士駅|富士宮|河口湖|富士吉田|新富士/],
  ["landmark-sapporo",/札幌駅|札幌市/],
  ["landmark-aomori",/青森駅|新青森|青森市/],
  ["landmark-iwate",/盛岡駅|盛岡市/],
  ["landmark-sendai",/仙台駅|仙台市/],
  ["landmark-akita",/秋田駅|秋田市/],
  ["landmark-yamagata",/山形駅|山形市/],
  ["landmark-fukushima",/会津若松駅|会津若松市/],
  ["landmark-ibaraki",/水戸駅|水戸市/],
  ["landmark-tochigi",/日光駅|日光市/],
  ["landmark-gunma",/高崎駅|高崎市/],
  ["landmark-saitama",/大宮駅|さいたま市/],
  ["landmark-chiba",/千葉駅|千葉市/],
  ["landmark-yokohama",/横浜駅|横浜市|みなとみらい/],
  ["landmark-niigata",/新潟駅|新潟市/],
  ["landmark-nagaoka",/長岡駅|長岡市/],
  ["landmark-toyama",/富山駅|富山市/],
  ["landmark-kanazawa",/金沢駅|金沢市/],
  ["landmark-fukui",/福井駅|福井市/],
  ["landmark-matsumoto",/松本駅|松本市/],
  ["landmark-gifu",/岐阜駅|岐阜市/],
  ["landmark-shizuoka",/静岡駅|静岡市/],
  ["landmark-aichi",/名古屋駅|名古屋市/],
  ["landmark-mie",/伊勢市駅|伊勢市/],
  ["landmark-shiga",/彦根駅|彦根市/],
  ["landmark-kyoto",/京都駅|京都市|宇治/],
  ["landmark-osaka",/大阪駅|新大阪駅|大阪市|梅田|難波/],
  ["landmark-kobe",/神戸市中央区|三宮駅/],
  ["landmark-hyogo",/姫路駅|姫路市/],
  ["landmark-nara",/奈良駅|奈良市/],
  ["landmark-wakayama",/和歌山駅|和歌山市/],
  ["landmark-tottori",/鳥取駅|鳥取市/],
  ["landmark-shimane",/松江駅|松江市|出雲市駅/],
  ["landmark-okayama",/岡山駅|岡山市/],
  ["landmark-hiroshima",/広島駅|広島市/],
  ["landmark-yamaguchi",/岩国駅|岩国市/],
  ["landmark-tokushima",/徳島駅|徳島市/],
  ["landmark-kagawa",/高松駅|高松市/],
  ["landmark-ehime",/松山駅|松山市/],
  ["landmark-kochi",/高知駅|高知市/],
  ["landmark-fukuoka",/博多駅|福岡市|博多/],
  ["landmark-saga",/佐賀駅|佐賀市/],
  ["landmark-nagasaki",/長崎駅|長崎市/],
  ["landmark-kumamoto",/熊本駅|熊本市/],
  ["landmark-oita",/別府駅|別府市/],
  ["landmark-miyazaki",/宮崎駅|宮崎市/],
  ["landmark-kagoshima",/鹿児島中央駅|鹿児島市/],
  ["landmark-naha",/県庁前駅|那覇空港|那覇市|那覇/]
 ];
 return (rules.find(([cls,re])=>re.test(place))||[])[0]||"";
}
function getHubBackgroundGroup(station){
 const name=String(station?.name||""),city=String(station?.city||""),prefecture=String(station?.prefecture||""),id=String(station?.id||"");
 const place=[name,city,prefecture,id].join(" "),type=String(station?.type||"");
 if(type==="airport"||/空港/.test(name)||/-airport$/.test(id))return "airport";
 if(type==="port"||type==="港"||/港駅|港町駅|フェリーターミナル|漁港|埠頭|波止場/.test(name))return "port";
 if(/富士山|富士市|富士駅|富士宮|河口湖|富士吉田|新富士/.test(place))return "fuji-view";
 if(prefecture==="東京都"&&!/大島|八丈島|三宅島|新島|神津島|父島|母島|小笠原/.test(place))return "tokyo-metropolitan";
 if(/天橋立/.test(place))return "amanohashidate";
 if(/宮島|厳島/.test(place))return "miyajima";
 if(/草津温泉|草津町/.test(place))return "kusatsu-onsen";
 if(/京都市|京都駅/.test(place))return "kyoto";
 // City names do not imply a specific landmark: use the local terrain class below.
 // Hakodate, Yokohama, Matsumoto, Sapporo, Niigata and castle towns retain
 // their own landmark silhouette classes, but share only broad scenery types.
 const scenery=getHubSceneryClass(station);
 if(scenery.includes("scenery-urban"))return "urban";
 if(scenery.includes("terrain-coast"))return "coastal-town";
 if(scenery.includes("terrain-mountain"))return "mountain-village";
 if(scenery.includes("terrain-plain"))return "rice-country";
 return "rural";
}
function getHubLandmarkPalette(type,isNight=false){
 const t=String(type||"");
 const palettes=[
  [/^castle-shuri$/,{fill:"#b95f4f",accent:"#e1b37d",night:"#87564f",nightAccent:"#c79b75"}],
  [/^castle-|^matsue-castle$|^takamatsu-(?:moat|castle)$/,{fill:"#d7d2c2",accent:"#4b5558",night:"#8e9b9c",nightAccent:"#394b55"}],
  [/^tokyo-tower$|^sapporo-tv-tower$|^kobe-port-tower$/,{fill:"#c96d48",accent:"#efc18b",night:"#985e4d",nightAccent:"#d4a67c"}],
  [/^tokyo-skytree$/,{fill:"#a9c3c6",accent:"#e0e8e4",night:"#718e99",nightAccent:"#b5c7c7"}],
  [/temple|shrine|pagoda|byodoin|todaiji|nikko|izumo|yamadera|naritasan/,{fill:"#765c48",accent:"#bd9563",night:"#554e4b",nightAccent:"#a88a68"}],
  [/tower|yokohama-landmark-tower/,{fill:"#d0d0c3",accent:"#b9654f",night:"#89999a",nightAccent:"#a96857"}],
  [/bridge/,{fill:"#b9c5bd",accent:"#718e91",night:"#778f94",nightAccent:"#9cb3b2"}],
  [/mountain|fuji|volcano|sakurajima|cliffs|gorge|islands|sandbar|dunes/,{fill:"#647f78",accent:"#d0d9ce",night:"#536b70",nightAccent:"#aab9b8"}],
  [/oldtown|canal|station|port|coast|garden/,{fill:"#8b7862",accent:"#c3ad8c",night:"#625f5a",nightAccent:"#a99b83"}],
  [/buddha/,{fill:"#9a9a8d",accent:"#d0c6ad",night:"#747f80",nightAccent:"#b2b7ae"}]
 ];
 const match=palettes.find(([re])=>re.test(t));
 const p=match?.[1]||{fill:"#71888a",accent:"#c5d4cf",night:"#586e73",nightAccent:"#a8b8b6"};
 return isNight?{fill:p.night,accent:p.nightAccent}:{fill:p.fill,accent:p.accent};
}
function getHubLandmarkArtwork(type,fill,accent){
 const shapes={
  tower:'<path d="M76 14 Q90 22 88 38 L98 48 L91 55 L87 178 L62 178 L58 55 L50 48 L62 38 Q61 22 76 14Z"/><path d="M55 65 Q76 57 94 65 L96 76 Q76 69 54 76Z" fill="'+accent+'"/><path d="M59 98 Q76 90 91 98 L92 108 Q76 101 58 108Z" fill="'+accent+'"/>',
  bridge:'<path d="M0 135 Q48 112 92 135 Q137 110 190 135 L190 145 Q137 126 92 148 Q48 126 0 148Z"/><path d="M20 132 L20 48 Q23 38 27 48 L31 130 M158 130 L162 48 Q166 38 169 48 L170 132" fill="none" stroke="'+fill+'" stroke-width="8"/><path d="M23 51 Q94 -10 166 51" fill="none" stroke="'+fill+'" stroke-width="7"/>',
  castle:'<path d="M22 176 L22 118 Q43 110 60 119 L60 96 Q77 87 94 97 L94 77 Q112 68 130 78 L130 176Z"/><path d="M12 120 Q40 99 70 120 Q95 94 143 103 L156 118 Q119 109 94 132 Q57 111 12 137Z"/><path d="M54 90 Q75 76 98 90 L92 99 L60 99Z M86 69 Q108 54 133 69 L126 79 L93 79Z" fill="'+accent+'"/>',
  shrine:'<path d="M35 176 L35 84 L48 84 L48 176 M126 176 L126 84 L139 84 L139 176"/><path d="M20 78 Q86 49 154 78 L145 88 Q87 70 29 88Z"/><path d="M10 66 Q86 35 164 66 L151 76 Q86 54 22 76Z" fill="'+accent+'"/>',
  temple:'<path d="M30 176 L30 102 L142 102 L142 176Z"/><path d="M16 100 Q86 58 157 100 L148 110 Q86 81 25 110Z"/><path d="M39 85 Q86 42 134 85 L126 95 Q86 67 47 95Z"/><path d="M70 65 Q86 47 103 65 L97 74 L76 74Z" fill="'+accent+'"/>',
  station:'<path d="M8 176 L8 94 Q24 65 54 94 L54 176Z M60 176 L60 80 Q94 40 128 80 L128 176Z M134 176 L134 101 Q158 77 181 101 L181 176Z"/><path d="M0 95 Q30 52 61 95 Q95 24 133 82 Q161 66 190 100 L178 108 Q157 88 135 114 Q94 62 56 109 Q28 77 8 109Z" fill="'+accent+'"/>',
  pagoda:'<path d="M47 176 L47 145 L117 145 L117 176Z M55 140 L109 140 L117 132 Q82 111 47 132Z M58 120 L106 120 L115 112 Q82 91 49 112Z M64 99 L100 99 L109 91 Q82 72 55 91Z"/><path d="M80 58 L84 25 L88 58Z M70 72 Q82 61 95 72 L105 81 L61 81Z" fill="'+accent+'"/>',
  gassho:'<path d="M16 176 L16 111 L81 48 L146 111 L146 176Z"/><path d="M6 113 L81 35 L156 113 L142 119 L81 57 L20 119Z" fill="'+accent+'"/>',
  buddha:'<path d="M86 35 Q113 35 117 66 Q120 87 103 99 Q126 109 128 140 L143 176 L28 176 L43 140 Q45 110 68 99 Q51 86 55 66 Q59 35 86 35Z"/><path d="M72 73 Q86 66 100 73 M67 112 Q86 103 105 112" fill="none" stroke="'+accent+'" stroke-width="5" stroke-linecap="round"/>',
  torii:'<path d="M39 72 L51 72 L51 176 L39 176Z M130 72 L142 72 L142 176 L130 176Z"/><path d="M15 63 Q88 42 165 63 L159 76 Q88 58 21 76Z"/><path d="M26 43 Q88 24 154 43 L165 54 Q88 39 15 54Z" fill="'+accent+'"/>',
  mountain:'<path d="M0 176 Q38 108 72 52 Q84 31 96 52 Q131 109 180 176Z"/><path d="M60 75 Q82 38 96 52 Q111 70 121 91 Q101 83 91 95 Q79 79 60 75Z" fill="'+accent+'"/>',
  volcano:'<path d="M0 176 Q42 120 71 84 Q87 66 101 83 Q143 130 180 176Z"/><path d="M70 87 Q86 67 102 85 L95 95 Q86 89 77 97Z" fill="'+accent+'"/><path d="M88 68 Q77 48 93 32 Q98 49 108 58 Q104 69 88 68Z" fill="'+accent+'" opacity=".55"/>',
  lighthouse:'<path d="M69 176 L79 53 L104 53 L115 176Z"/><path d="M72 54 Q91 40 111 54 L107 66 L76 66Z M77 42 L77 31 L106 31 L106 42Z" fill="'+accent+'"/>',
  dunes:'<path d="M0 176 Q42 93 94 128 Q132 150 180 91 L180 176Z"/><path d="M0 154 Q47 109 88 145 Q130 177 180 127" fill="none" stroke="'+accent+'" stroke-width="7" stroke-linecap="round"/>',
  cliffs:'<path d="M0 176 L0 100 Q27 90 40 116 L60 75 Q79 91 91 120 L113 63 Q137 82 148 117 L180 88 L180 176Z"/><path d="M0 151 Q50 132 87 151 Q132 130 180 145" fill="none" stroke="'+accent+'" stroke-width="7"/>',
  islands:'<path d="M0 176 Q25 138 48 144 Q67 107 88 143 Q112 119 130 145 Q153 128 180 176Z"/><path d="M45 137 Q50 109 64 104 Q78 113 82 143 M103 140 Q111 112 127 108 Q142 122 145 151" fill="none" stroke="'+accent+'" stroke-width="5"/>',
  steam:'<path d="M18 176 L18 146 Q48 126 76 146 L76 176 M89 176 L89 136 Q118 114 148 136 L148 176Z"/><path d="M51 135 Q35 107 57 86 Q76 67 60 45 M111 126 Q93 96 117 74 Q134 58 120 34" fill="none" stroke="'+accent+'" stroke-width="8" stroke-linecap="round" opacity=".8"/>',
  gorge:'<path d="M0 176 L0 60 Q25 75 42 110 Q58 142 75 176 M180 176 L180 54 Q152 77 139 112 Q124 146 107 176Z"/><path d="M88 176 Q83 137 92 104 Q102 137 98 176Z" fill="'+accent+'"/>',
  sandbar:'<path d="M0 176 Q38 130 68 146 Q101 118 133 145 Q155 132 180 176Z"/><path d="M0 157 Q42 130 74 151 Q117 129 180 158" fill="none" stroke="'+accent+'" stroke-width="8"/>',
  whirlpool:'<path d="M0 152 Q40 120 78 152 Q112 180 180 138 L180 176 L0 176Z"/><path d="M28 126 Q68 91 108 126 Q133 150 157 121 M50 144 Q81 119 111 144" fill="none" stroke="'+accent+'" stroke-width="7" stroke-linecap="round"/>',
  oldtown:'<path d="M8 176 L8 116 Q24 91 48 116 L48 176 M52 176 L52 90 Q75 65 98 90 L98 176 M103 176 L103 108 Q128 84 153 108 L153 176Z"/><path d="M8 116 Q28 89 48 116 M52 90 Q76 59 98 90 M103 108 Q128 78 153 108" fill="none" stroke="'+accent+'" stroke-width="7"/>',
  port:'<path d="M0 176 L0 126 Q26 107 53 126 L53 176 M64 176 L64 95 Q88 67 113 95 L113 176 M125 176 L125 119 Q153 99 180 119 L180 176Z"/><path d="M0 158 Q45 143 90 158 Q135 143 180 158" fill="none" stroke="'+accent+'" stroke-width="6"/>',
  coast:'<path d="M0 176 Q35 120 72 145 Q112 95 145 133 Q165 149 180 176Z"/><path d="M0 150 Q40 132 78 153 Q120 127 180 148" fill="none" stroke="'+accent+'" stroke-width="7"/>' ,
  "sapporo-tv-tower":'<path d="M80 20 L100 20 L108 48 L103 56 L99 164 L81 164 L77 56 L72 48Z"/><path d="M65 48 H115 V62 H65Z M72 72 H108 V83 H72Z" fill="'+accent+'"/><path d="M88 8 H92 V20 H88Z M55 166 H125 V176 H55Z"/>',
  "bridge-aomori":'<path d="M0 138 H180 V151 H0Z"/><path d="M75 138 L82 24 H94 L103 138Z" /><path d="M88 28 L10 132 M88 28 L35 132 M88 28 L145 132 M88 28 L170 132" fill="none" stroke="'+accent+'" stroke-width="3"/><path d="M0 151 Q90 160 180 151" fill="none" stroke="'+fill+'" stroke-width="5"/>',
  "bridge-bandai":'<path d="M0 90 Q90 83 180 90 L180 104 Q90 97 0 104Z"/><path d="M4 104 Q18 166 32 104 M34 104 Q48 166 62 104 M64 104 Q78 166 92 104 M94 104 Q108 166 122 104 M124 104 Q138 166 152 104 M154 104 Q168 166 178 104" fill="none" stroke="'+fill+'" stroke-width="7"/><path d="M0 88 H180" stroke="'+accent+'" stroke-width="5"/>',
  "bridge-suspension":'<path d="M0 136 H180 V147 H0Z"/><path d="M32 136 V24 H43 V136 M137 136 V24 H148 V136" fill="none" stroke="'+fill+'" stroke-width="8"/><path d="M36 28 Q90 88 144 28 M36 28 Q20 52 0 64 M144 28 Q160 52 180 64" fill="none" stroke="'+accent+'" stroke-width="4"/>'+Array.from({length:9},(_,i)=>'<path d="M'+(12+i*19)+' '+(58+Math.abs(4-i)*5)+' V136" stroke="'+accent+'" stroke-width="2"/>').join(""),
  "bridge-wooden":'<path d="M0 125 Q90 82 180 125 L180 139 Q90 101 0 139Z"/><path d="M8 112 Q90 70 172 112 M8 121 Q90 82 172 121" fill="none" stroke="'+accent+'" stroke-width="5"/><path d="M22 119 V143 M48 105 V132 M74 95 V123 M106 95 V123 M132 105 V132 M158 119 V143" stroke="'+fill+'" stroke-width="4"/>',
  "tokyo-station":'<path d="M4 176 V108 H28 V89 Q45 55 66 89 V108 H114 V88 Q136 52 157 88 V108 H176 V176Z"/><path d="M0 105 Q45 75 90 105 L90 114 Q45 88 0 114Z M90 105 Q135 75 180 105 L180 114 Q135 88 90 114Z" fill="'+accent+'"/><path d="M17 126 H33 V151 H17Z M43 126 H58 V151 H43Z M68 126 H84 V151 H68Z M98 126 H114 V151 H98Z M123 126 H139 V151 H123Z M149 126 H165 V151 H149Z" fill="'+accent+'" opacity=".8"/><path d="M0 160 H180" stroke="'+accent+'" stroke-width="5"/>',
  "shinano-river-hills":'<path d="M0 132 Q30 78 63 112 Q91 44 126 104 Q151 72 180 120 L180 176 H0Z"/><path d="M0 145 Q42 126 86 144 T180 140 V176 H0Z" fill="'+accent+'"/><path d="M0 156 Q42 147 84 158 T180 153" fill="none" stroke="'+fill+'" stroke-width="4"/>',
  "mountain-range":'<path d="M0 176 L26 112 L43 132 L76 42 L98 104 L120 64 L143 118 L158 96 L180 176Z"/><path d="M62 71 L76 42 L91 78 L80 71 L76 80Z M108 89 L120 64 L134 96 L122 87 L118 94Z" fill="'+accent+'"/>',
  "fuji":'<path d="M0 176 Q42 104 73 46 Q88 18 103 46 Q139 112 180 176Z"/><path d="M62 67 Q88 18 103 46 L118 76 Q105 68 96 79 Q85 66 75 80Z" fill="'+accent+'"/>',
  "garden":'<path d="M0 151 Q42 132 88 151 T180 148 V176 H0Z"/><path d="M18 142 Q22 92 50 94 Q76 94 78 142 M89 142 Q95 76 123 78 Q153 79 156 142" fill="none" stroke="'+fill+'" stroke-width="10"/><path d="M12 145 Q48 126 82 145 M82 145 Q122 123 164 145" fill="none" stroke="'+accent+'" stroke-width="6"/><circle cx="44" cy="91" r="7" fill="'+accent+'"/><circle cx="118" cy="73" r="7" fill="'+accent+'"/>',
  "kakunodate-oldtown":'<path d="M4 176 V102 L45 72 L86 102 V176Z M92 176 V112 L134 83 L176 112 V176Z"/><path d="M0 104 L45 63 L91 104 L81 112 L45 82 L10 112Z M88 113 L134 74 L180 113 L170 121 L134 94 L98 121Z" fill="'+accent+'"/><path d="M12 130 H78 M100 138 H168" stroke="'+accent+'" stroke-width="4"/>',
  "kawagoe-bell":'<path d="M58 176 V78 H122 V176Z"/><path d="M44 82 L90 52 L136 82 L126 92 L90 72 L54 92Z M52 54 L90 26 L128 54 L118 63 L90 44 L62 63Z" fill="'+accent+'"/><path d="M78 100 H102 V127 H78Z M85 130 H95 V145 H85Z"/><path d="M90 26 V12" stroke="'+fill+'" stroke-width="5"/>',
  "kurashiki-canal":'<path d="M0 118 H180 V176 H0Z"/><path d="M8 118 V54 H60 V118 M66 118 V42 H122 V118 M128 118 V62 H174 V118Z"/><path d="M2 54 Q34 34 66 54 M60 42 Q94 20 128 42 M122 62 Q150 44 180 62" fill="none" stroke="'+accent+'" stroke-width="7"/><path d="M0 145 Q45 130 90 145 T180 144" fill="none" stroke="'+accent+'" stroke-width="5"/>',
  "yamadera-temple":'<path d="M18 176 L18 115 L162 115 L162 176Z"/><path d="M4 115 Q90 65 176 115 L164 126 Q90 91 16 126Z M30 91 Q90 48 150 91 L140 102 Q90 74 40 102Z" fill="'+accent+'"/><path d="M0 176 L0 151 L28 134 L50 151 L74 128 L96 148 L120 124 L145 147 L180 128 L180 176Z"/>',
  "naritasan-temple":'<path d="M58 176 V105 H122 V176Z"/><path d="M48 108 Q90 76 132 108 L124 118 H56Z M54 80 Q90 51 126 80 L118 90 H62Z M64 54 Q90 32 116 54 L108 64 H72Z" fill="'+accent+'"/><path d="M84 34 V16 H96 V34 M74 130 H106 V152 H74Z"/>',
  "todaiji-hall":'<path d="M10 176 V88 H170 V176Z"/><path d="M0 89 Q90 35 180 89 L168 102 Q90 65 12 102Z M24 68 Q90 22 156 68 L146 79 Q90 49 34 79Z" fill="'+accent+'"/><path d="M36 112 V176 M144 112 V176 M76 108 V176 H104 V108Z" fill="none" stroke="'+accent+'" stroke-width="5"/>',
  "nikko-shrine":'<path d="M30 176 V92 H52 V176 M128 176 V92 H150 V176"/><path d="M12 88 Q90 42 168 88 L154 101 Q90 66 26 101Z M24 66 Q90 22 156 66 L143 78 Q90 48 37 78Z" fill="'+accent+'"/><path d="M55 112 H125 V139 H55Z M70 139 V176 M110 139 V176" fill="none" stroke="'+fill+'" stroke-width="5"/>',
  "izumo-shrine":'<path d="M30 176 V104 H150 V176Z"/><path d="M8 104 Q90 36 172 104 L158 118 Q90 66 22 118Z" fill="'+accent+'"/><path d="M68 76 L60 44 L72 44 L90 66 L108 44 L120 44 L112 76" fill="none" stroke="'+fill+'" stroke-width="7"/><path d="M90 42 V15" stroke="'+accent+'" stroke-width="5"/>',
  "sapporo-tv-tower":'<path d="M78 24 H102 L110 52 L102 62 L98 160 H82 L78 62 L70 52Z"/><path d="M62 46 H118 V61 H62Z M70 76 H110 V88 H70Z" fill="'+accent+'"/><path d="M90 8 V24 M54 166 H126 V176 H54Z" stroke="'+fill+'" stroke-width="5"/>',
  "yoshinogari-watchtower":'<path d="M78 64 H102 V176 H78Z"/><path d="M56 66 L90 38 L124 66 L116 76 L90 55 L64 76Z M64 38 L90 16 L116 38 L108 48 L90 33 L72 48Z" fill="'+accent+'"/><path d="M66 82 H114 M66 104 H114 M66 126 H114" stroke="'+accent+'" stroke-width="4"/>',
  "kusatsu-yubatake":'<path d="M12 116 H168 V176 H12Z"/><path d="M0 104 H180 V116 H0Z M18 120 V164 M48 120 V164 M78 120 V164 M108 120 V164 M138 120 V164 M168 120 V164" fill="none" stroke="'+accent+'" stroke-width="5"/><path d="M42 100 Q20 70 45 45 Q65 22 48 5 M92 100 Q72 69 96 43 Q115 22 102 4 M140 100 Q120 72 144 48 Q162 28 150 10" fill="none" stroke="'+fill+'" stroke-width="7" stroke-linecap="round"/>',
  "beppu-steam":'<path d="M0 176 Q36 146 72 176 M70 176 Q108 142 144 176 M132 176 Q158 150 180 176" fill="none" stroke="'+fill+'" stroke-width="7"/><path d="M38 158 Q12 126 42 94 Q66 68 48 38 M96 156 Q70 120 100 88 Q126 62 110 28 M148 156 Q126 130 150 104 Q168 84 158 58" fill="none" stroke="'+accent+'" stroke-width="9" stroke-linecap="round"/>',
  "castle-aizu":'<path d="M35 176 V104 H145 V176Z"/><path d="M48 104 Q90 78 132 104 L122 114 H58Z M56 80 Q90 56 124 80 L114 90 H66Z M66 57 Q90 38 114 57 L106 67 H74Z" fill="'+accent+'"/><path d="M77 128 H103 V176 H77Z"/>',
  "castle-kanazawa-gate":'<path d="M8 176 V96 H62 V176 M118 176 V96 H172 V176"/><path d="M0 96 Q35 58 70 96 L62 108 H8Z M110 96 Q145 58 180 96 L172 108 H118Z" fill="'+accent+'"/><path d="M62 176 V126 H118 V176Z M54 126 Q90 96 126 126 L118 136 H62Z" fill="'+fill+'"/>',
  "castle-matsumoto":'<path d="M42 176 V104 H138 V176Z"/><path d="M32 106 Q90 72 148 106 L138 116 H42Z M48 80 Q90 51 132 80 L122 91 H58Z M60 56 Q90 32 120 56 L112 67 H68Z" fill="'+accent+'"/><path d="M74 126 H106 V176 H74Z"/>',
  "castle-nagoya":'<path d="M30 176 V108 H150 V176Z"/><path d="M18 108 Q90 66 162 108 L150 120 H30Z M38 82 Q90 47 142 82 L132 94 H48Z M52 57 Q90 28 128 57 L118 69 H62Z M68 34 Q90 17 112 34 L106 44 H74Z" fill="'+accent+'"/><path d="M82 124 H98 V176 H82Z"/>',
  "castle-hikone":'<path d="M52 176 V102 H128 V176Z"/><path d="M40 102 Q90 75 140 102 L130 112 H50Z M50 76 Q90 51 130 76 L120 87 H60Z M62 52 Q90 32 118 52 L108 62 H72Z" fill="'+accent+'"/><path d="M82 124 H98 V176 H82Z"/>',
  "castle-osaka":'<path d="M24 176 L42 132 H138 L156 176Z"/><path d="M38 132 Q90 99 142 132 L132 142 H48Z M48 105 Q90 76 132 105 L122 116 H58Z M58 79 Q90 55 122 79 L112 90 H68Z M70 54 Q90 37 110 54 L104 65 H76Z" fill="'+accent+'"/><path d="M80 145 H100 V176 H80Z"/>',
  "castle-himeji":'<path d="M18 176 V132 H162 V176Z"/><path d="M30 132 Q90 95 150 132 L140 142 H40Z M42 105 Q90 72 138 105 L128 116 H52Z M54 78 Q90 49 126 78 L116 89 H64Z M66 52 Q90 31 114 52 L106 63 H74Z" fill="'+accent+'"/><path d="M82 124 H98 V176 H82Z"/>',
  "castle-matsuyama":'<path d="M20 176 L34 132 H146 L160 176Z"/><path d="M42 132 Q90 96 138 132 L128 142 H52Z M54 104 Q90 76 126 104 L116 115 H64Z M66 77 Q90 57 114 77 L106 88 H74Z" fill="'+accent+'"/><path d="M80 142 H100 V176 H80Z"/>',
  "castle-kochi":'<path d="M42 176 V116 H138 V176Z"/><path d="M32 116 Q90 80 148 116 L138 126 H42Z M48 88 Q90 58 132 88 L122 99 H58Z M62 62 Q90 42 118 62 L108 73 H72Z" fill="'+accent+'"/><path d="M78 136 H102 V176 H78Z"/>',
  "castle-kumamoto":'<path d="M12 176 L28 132 L48 110 L132 110 L152 132 L168 176Z"/><path d="M38 110 Q90 76 142 110 L132 120 H48Z M52 83 Q90 53 128 83 L118 94 H62Z M66 57 Q90 36 114 57 L106 68 H74Z" fill="'+accent+'"/><path d="M78 140 H102 V176 H78Z"/>',
  "castle-shuri":'<path d="M8 176 V112 H172 V176Z"/><path d="M0 112 Q90 75 180 112 L168 124 H12Z M18 88 Q90 50 162 88 L150 100 H30Z" fill="'+accent+'"/><path d="M36 124 H144 V140 H36Z M54 140 V176 M126 140 V176" fill="none" stroke="'+fill+'" stroke-width="5"/>',
  "takamatsu-moat":'<path d="M0 142 Q90 130 180 142 V176 H0Z"/><path d="M16 92 H164 V142 H16Z M4 92 Q90 60 176 92 L164 104 H16Z" fill="'+accent+'"/><path d="M0 156 Q90 148 180 156" fill="none" stroke="'+accent+'" stroke-width="5"/>',
  "mojiko-station":'<path d="M8 176 V82 H172 V176Z"/><path d="M0 82 Q90 52 180 82 L168 94 H12Z" fill="'+accent+'"/><path d="M22 104 H52 V150 H22Z M62 104 H90 V150 H62Z M100 104 H128 V150 H100Z M138 104 H158 V150 H138Z" fill="'+accent+'" opacity=".7"/><path d="M0 160 H180" stroke="'+accent+'" stroke-width="5"/>',
  "hakodate-mountain-view":'<path d="M0 176 Q34 118 66 124 Q91 75 120 119 Q150 101 180 176Z"/><path d="M0 151 Q42 134 76 150 Q118 127 180 148" fill="none" stroke="'+accent+'" stroke-width="6"/>',
  "otaru-canal":'<path d="M0 74 H180 V176 H0Z"/><path d="M0 92 H180 M0 112 H180" stroke="'+accent+'" stroke-width="5"/><path d="M12 74 V38 H65 V74 M76 74 V25 H130 V74 M140 74 V44 H170 V74" fill="none" stroke="'+fill+'" stroke-width="7"/><path d="M0 142 Q90 132 180 142" fill="none" stroke="'+accent+'" stroke-width="8"/>',
  "yokohama-landmark-tower":'<path d="M70 176 L82 42 L98 42 L110 176Z"/><path d="M76 42 L84 24 H96 L104 42Z M83 24 L88 8 H92 L97 24Z" fill="'+accent+'"/><path d="M78 62 H102 M76 88 H104 M74 116 H106 M72 145 H108" stroke="'+accent+'" stroke-width="5"/><path d="M22 176 V110 H56 V176 M124 176 V96 H158 V176" fill="'+fill+'" opacity=".72"/>',
  "matsue-castle":'<path d="M28 176 V112 H152 V176Z"/><path d="M40 112 Q90 82 140 112 L132 122 H48Z M52 88 Q90 58 128 88 L120 98 H60Z M65 64 Q90 42 115 64 L107 74 H73Z" fill="'+accent+'"/><path d="M80 42 L90 20 L100 42Z" fill="'+fill+'"/>',
  "hiroshima-dome":'<path d="M22 176 V110 H158 V176Z"/><path d="M40 110 V75 H140 V110 M55 75 V52 H125 V75" fill="none" stroke="'+fill+'" stroke-width="7"/><path d="M76 52 Q90 26 104 52 L100 75 H80Z" fill="'+accent+'"/><path d="M12 176 H168" stroke="'+accent+'" stroke-width="5"/>',
  "takamatsu-castle":'<path d="M24 176 V112 H156 V176Z"/><path d="M38 112 Q90 82 142 112 L132 122 H48Z M54 88 Q90 60 126 88 L118 98 H62Z M70 64 Q90 46 110 64 L102 74 H78Z" fill="'+accent+'"/><path d="M0 154 Q90 144 180 154" fill="none" stroke="'+accent+'" stroke-width="6"/>',
  "tokyo-tower":'<path d="M70 176 L83 46 L97 46 L110 176Z"/><path d="M77 46 L84 27 H96 L103 46Z M84 27 L88 8 H92 L96 27Z" fill="'+accent+'"/><path d="M79 70 H101 M76 98 H104 M73 128 H107" stroke="'+accent+'" stroke-width="5"/><path d="M64 176 H116" stroke="'+fill+'" stroke-width="5"/>',
  "tokyo-station-building":'<g><path d="M0 176 V112 H92 V176Z"/><path d="M-6 112 Q46 88 98 112 L92 122 H0Z" fill="'+accent+'"/><path d="M12 132 H28 V160 H12Z M38 132 H54 V160 H38Z M64 132 H80 V160 H64Z" fill="'+accent+'"/></g>',
  "tokyo-skytree":'<g><path d="M82 176 L88 55 L92 55 L98 176Z"/><path d="M86 55 L88 34 H92 L94 55Z M88 34 L89 12 H91 L92 34Z" fill="'+accent+'"/><path d="M77 83 H103 L100 91 H80Z M79 112 H101 L99 120 H81Z M82 145 H98 L97 152 H83Z" fill="'+accent+'"/><path d="M64 176 H116" stroke="'+accent+'" stroke-width="5"/>',
  "castle-hirosaki":'<path d="M28 176 V118 H152 V176Z"/><path d="M38 118 Q90 88 142 118 L132 128 H48Z M54 92 Q90 65 126 92 L116 102 H64Z M70 68 Q90 48 110 68 L102 78 H78Z" fill="'+accent+'"/><path d="M80 136 H100 V176 H80Z"/>',
  "zenkoji-temple":'<path d="M20 176 V104 H160 V176Z"/><path d="M8 104 Q90 55 172 104 L158 116 Q90 79 22 116Z M38 78 Q90 38 142 78 L130 90 H50Z"/><path d="M62 78 V176 M118 78 V176" stroke="'+accent+'" stroke-width="5"/>',
  "takayama-oldtown":'<path d="M8 176 V100 H58 V176 M64 176 V80 H116 V176 M122 176 V108 H172 V176Z"/><path d="M2 100 L33 76 L64 100 M58 80 L90 53 L122 80 M116 108 L147 84 L178 108" fill="none" stroke="'+accent+'" stroke-width="8"/><path d="M18 122 H48 M74 104 H106 M132 130 H162" stroke="'+accent+'" stroke-width="4"/>',
  "kyoto-pagoda":'<path d="M48 176 V144 H132 V176Z M55 139 H125 L139 128 Q90 103 41 128Z M61 111 H119 L132 100 Q90 78 48 100Z M68 83 H112 L124 73 Q90 54 56 73Z"/><path d="M76 54 L86 25 H94 L104 54 M84 25 V10" fill="none" stroke="'+accent+'" stroke-width="6"/>',
  "byodoin":'<path d="M10 145 H170 V176 H10Z"/><path d="M28 145 V102 H52 V145 M128 145 V102 H152 V145"/><path d="M0 102 Q45 72 90 102 Q135 72 180 102 L168 112 Q135 90 90 118 Q45 90 12 112Z" fill="'+accent+'"/><path d="M78 96 L90 70 L102 96 M90 70 V46" fill="none" stroke="'+accent+'" stroke-width="6"/>',
  "kobe-port-tower":'<path d="M70 176 L78 54 H102 L110 176Z"/><path d="M74 54 H106 V68 H74Z M78 88 H102 V100 H78Z M82 122 H98 V134 H82Z" fill="'+accent+'"/><path d="M56 176 V112 H70 V176 M110 176 V112 H124 V176" fill="'+fill+'"/>',
  "onomichi-slope":'<path d="M0 176 L0 130 L38 112 L65 128 L92 82 L118 99 L146 58 L180 78 V176Z"/><path d="M20 130 V108 H52 V130 M76 108 V82 H108 V108 M128 78 V52 H160 V78" fill="'+accent+'"/><path d="M0 151 L180 98" stroke="'+fill+'" stroke-width="5"/>',
  "sakurajima":'<path d="M0 176 Q28 130 56 120 Q82 60 106 96 Q130 112 150 130 Q165 138 180 176Z"/><path d="M65 108 Q82 70 106 96 L118 115 Q97 104 85 119Z" fill="'+accent+'"/><path d="M90 82 Q82 62 98 42 Q108 62 120 72" fill="none" stroke="'+accent+'" stroke-width="7" opacity=".7"/>',
  "toyama-castle":'<path d="M28 176 V122 H152 V176Z"/><path d="M38 122 Q90 92 142 122 L132 132 H48Z M54 96 Q90 70 126 96 L116 106 H64Z M68 72 Q90 52 112 72 L104 82 H76Z" fill="'+accent+'"/><path d="M0 154 Q90 145 180 154" fill="none" stroke="'+accent+'" stroke-width="5"/>',
  "takaoka-buddha":'<path d="M86 40 Q112 40 116 70 Q119 91 102 103 Q125 112 130 142 L145 176 H27 L42 142 Q46 112 69 103 Q52 91 56 70 Q60 40 86 40Z"/><path d="M71 78 Q86 70 101 78 M68 116 Q86 108 104 116" fill="none" stroke="'+accent+'" stroke-width="5" stroke-linecap="round"/>',
  "tokyo-station-tower":'<g><path d="M0 176 V112 H92 V176Z"/><path d="M-6 112 Q46 88 98 112 L92 122 H0Z" fill="'+accent+'"/><path d="M12 132 H28 V160 H12Z M38 132 H54 V160 H38Z M64 132 H80 V160 H64Z" fill="'+accent+'" opacity=".65"/><path d="M126 176 L136 45 L151 45 L162 176Z"/><path d="M132 45 L140 27 H147 L156 45Z M140 27 L143 8 H145 L150 27Z" fill="'+accent+'"/><path d="M134 70 H158 M132 98 H160 M130 128 H162" stroke="'+accent+'" stroke-width="5"/></g>',
 };
 const baseType=String(type||"").split("-")[0];
 const artwork=shapes[type]||shapes[baseType]||shapes.oldtown;
 return '<g fill="'+fill+'" stroke="'+fill+'" stroke-linejoin="round" stroke-linecap="round">'+artwork+'</g>';
}
// Nationwide coverage metadata: the same renderer now uses each hub's assigned scene family.
let hubCoverageIndex=null;
let hubCoverageIndexPromise=null;
function loadHubCoverageIndex(){
 if(hubCoverageIndex)return Promise.resolve(hubCoverageIndex);
 if(!hubCoverageIndexPromise){
  hubCoverageIndexPromise=fetch("data/backgrounds/coverage.json",{cache:"no-cache"})
   .then(r=>{if(!r.ok)throw new Error("background coverage unavailable");return r.json();})
   .then(data=>{
    hubCoverageIndex=new Map((Array.isArray(data.entries)?data.entries:[]).map(entry=>[entry.nodeId,entry]));
    return hubCoverageIndex;
   })
   .catch(()=>null);
 }
 return hubCoverageIndexPromise;
}
function getHubCoverageEntry(station){
 const id=String(station?.id||"");
 return id&&hubCoverageIndex instanceof Map?hubCoverageIndex.get(id)||null:null;
}
function getHubCoverageSceneryClass(station,fallbackClass){
 const entry=getHubCoverageEntry(station);
 if(!entry)return fallbackClass;
 const scale=entry.urbanScale;
 const urbanClass=scale==="large"?"scenery-urban-large":
  scale==="medium"?"scenery-urban-medium":
  ["small","small-to-medium"].includes(scale)?"scenery-urban-small":"scenery-rural";
 const terrainFamily=String(entry.artFamily||"")+" "+String(entry.terrain||"");
 const terrainClass=/island/.test(terrainFamily)?"terrain-island":
  /mountain|valley/.test(terrainFamily)?"terrain-mountain":
  /coast|harbor/.test(terrainFamily)?"terrain-coast":
  "terrain-plain";
 return urbanClass+" "+terrainClass+" coverage-"+String(entry.artFamily||"regional-town-or-landscape").replace(/[^a-z0-9-]/gi,"-");
}
loadHubCoverageIndex();

// Illustration-first background manifest; keep the legacy renderer as a safe fallback.
let hubIllustrationManifest=null;
let hubIllustrationManifestPromise=null;
function loadHubIllustrationManifest(){
 if(hubIllustrationManifest)return Promise.resolve(hubIllustrationManifest);
 if(!hubIllustrationManifestPromise){
  hubIllustrationManifestPromise=fetch("data/backgrounds/manifest.json",{cache:"no-cache"})
   .then(r=>{if(!r.ok)throw new Error("background manifest unavailable");return r.json();})
   .then(data=>(hubIllustrationManifest=data))
   .catch(()=>null);
 }
 return hubIllustrationManifestPromise;
}
loadHubIllustrationManifest();

function getHubPortGroundOverlayMarkup(){
 const buildings=[
  {x:42,w:112,h:72,roof:18,shade:0},
  {x:190,w:136,h:88,roof:22,shade:1},
  {x:365,w:104,h:64,roof:16,shade:0},
  {x:510,w:142,h:82,roof:20,shade:1},
  {x:690,w:92,h:58,roof:14,shade:0}
 ].map((building,index)=>{
  const baseY=318,topY=baseY-building.h,roofY=topY-building.roof;
  const wall=building.shade?"#596f70":"#71888a";
  return '<g data-port-building="'+index+'" data-base-y="'+baseY+'"><ellipse cx="'+(building.x+building.w/2)+'" cy="'+(baseY+3)+'" rx="'+(building.w*.62)+'" ry="4" fill="#263a3a" opacity=".2"/><path d="M'+building.x+' '+baseY+' V'+topY+' H'+(building.x+building.w)+' V'+baseY+'Z" fill="'+wall+'" stroke="#435b5e" stroke-width="2.5"/><path d="M'+(building.x-9)+' '+topY+' L'+(building.x+building.w/2)+' '+roofY+' L'+(building.x+building.w+9)+' '+topY+'Z" fill="#596f70" stroke="#435b5e" stroke-width="2.5"/><path d="M'+(building.x+14)+' '+(topY+18)+' h14 v13 h-14z M'+(building.x+42)+' '+(topY+18)+' h14 v13 h-14z M'+(building.x+building.w-31)+' '+(topY+18)+' h14 v13 h-14z" fill="#c5d4cf" opacity=".72"/><path d="M'+(building.x+building.w/2-9)+' '+(baseY-30)+' h18 v30 h-18z" fill="#65777b"/><path d="M'+(building.x-2)+' '+baseY+' H'+(building.x+building.w+2)+'" stroke="#d2d4c7" stroke-width="3"/></g>';
 }).join("");
 return '<svg class="hub-illustration-port-ground" viewBox="0 0 1200 420" preserveAspectRatio="none" aria-hidden="true"><g data-port-ground-contact="true"><path d="M0 236 Q170 220 340 244 T700 240 T980 246 T1200 238 L1200 324 Q980 332 760 326 T360 330 T0 326Z" fill="#b5b9a9" stroke="#7f928d" stroke-width="2"/><path d="M0 326 Q210 319 410 326 T820 326 T1200 322" fill="none" stroke="#d5d2c2" stroke-width="5"/>'+buildings+'</g></svg>';
}

function getHubTransportForegroundMarkup(station){
 const type=String(station?.type||"").toLowerCase(),group=String(getHubBackgroundGroup(station)||"").toLowerCase();
 const extra=[station?.facilityType,station?.transportType,station?.category,station?.kind].map(v=>String(v||"").toLowerCase()).join(" ");
 const isStation=type==="station"||type.includes("駅"),isAirport=type==="airport"||type.includes("空港")||group==="airport",isPort=!isAirport&&(type==="port"||type.includes("港")||group==="port");
 const isBus=!isStation&&!isPort&&!isAirport&&/bus|バス/.test(type+" "+group+" "+extra);
 if(!isStation&&!isPort&&!isAirport&&!isBus)return "";
 let scene="";
 if(isStation)scene='<g class="station-platform-view" data-view-layer="platform-and-track">'
  +'<g class="station-platform-structure">'
   +'<path d="M0 320 H1200 V332 H0Z" fill="#d9d9ce"/>'
   +'<path d="M0 326 H1200 V339 H0Z" fill="#e5c82b"/>'
   +'<path d="M0 340 H1200 V352 H0Z" fill="#858e8b"/>'
   +'<path d="M0 352 H1200 V368 H0Z" fill="#555e5d"/>'
   +'<path d="M0 368 H1200 V420 H0Z" fill="#777f7d"/>'
   +'<path d="M0 375 H1200 M0 405 H1200" stroke="#343d3e" stroke-width="9"/>'
   +'<path d="M0 371 H1200 M0 401 H1200" stroke="#d8ded8" stroke-width="4"/>'
   +'<path d="M0 380 H1200 M0 410 H1200" stroke="#3d4545" stroke-width="3"/>'
   +'<g fill="#b7a991">'+Array.from({length:34},(_,i)=>'<rect x="'+(i*38)+'" y="382" width="25" height="19" rx="2"/>').join("")+'</g>'
   +'<path d="M0 416 H1200" stroke="#929a94" stroke-width="4" opacity=".72"/>'
  +'</g>'
  +'<path d="M0 320 H1200" stroke="#f1e7bb" stroke-width="3" opacity=".85"/>'
 +'</g>';
 else if(isBus)scene='<g><path d="M0 292 H1200 V420 H0Z" fill="#858d8a"/><path d="M0 292 H1200" stroke="#d7d4c7" stroke-width="8"/><path d="M0 322 H1200" stroke="#e7cf4c" stroke-width="5" stroke-dasharray="46 20"/><path d="M80 278 V90 M1120 278 V90 M80 90 H1120" stroke="#465b60" stroke-width="18" fill="none"/><path d="M80 105 H1120" stroke="#d8dfd8" stroke-width="7"/><g transform="translate(420 210)"><path d="M0 35 Q0 0 35 0 H245 Q280 0 290 35 L300 83 H-5Z" fill="#e6e4d9" stroke="#4d6266" stroke-width="7"/><path d="M35 10 H248 L265 48 H25Z" fill="#789aa0"/><path d="M-5 57 H300 V84 H-5Z" fill="#c45d43"/><circle cx="55" cy="84" r="16" fill="#303a3c"/><circle cx="242" cy="84" r="16" fill="#303a3c"/></g></g>';
 else if(isPort)scene='<g><path d="M0 274 H1200 V420 H0Z" fill="#87928d"/><path d="M0 274 H1200" stroke="#e0ddd0" stroke-width="10"/><path d="M0 302 H1200" stroke="#596d70" stroke-width="5"/><path d="M0 342 Q180 330 360 342 T720 342 T1200 338 V420 H0Z" fill="#527f8d"/><path d="M0 360 Q200 348 400 360 T800 360 T1200 356" fill="none" stroke="#b5d0d0" stroke-width="4"/><path d="M110 274 V385 M285 274 V385 M460 274 V385 M635 274 V385" stroke="#596a69" stroke-width="12"/><path d="M0 286 H1200" stroke="#d6d1c2" stroke-width="4"/></g>';
 else if(isAirport)scene='<g><path d="M0 275 H1200 V420 H0Z" fill="#929995"/><path d="M0 275 H1200" stroke="#d9ddd4" stroke-width="9"/><path d="M0 320 H1200" stroke="#e9e7d9" stroke-width="4" stroke-dasharray="42 26"/><g transform="translate(760 198)"><path d="M0 54 H320 V100 H0Z" fill="#e4e5df" stroke="#53686c" stroke-width="6"/><path d="M25 0 H295 V54 H25Z" fill="#dfe7e3" stroke="#53686c" stroke-width="6"/><path d="M42 10 H90 V45 H42Z M104 10 H152 V45 H104Z M166 10 H214 V45 H166Z M228 10 H276 V45 H228Z" fill="#7799a0"/></g><g transform="translate(240 205)" fill="#edf0e8" stroke="#50666b" stroke-width="5"><path d="M0 46 L130 32 L210 0 L230 8 L190 38 L330 48 L345 60 L190 65 L220 102 L200 108 L145 67 L20 72Z"/></g></g>';
 return '<svg class="hub-transport-foreground '+(isStation?'transport-station':isBus?'transport-bus':isPort?'transport-port':'transport-airport')+'" viewBox="0 0 1200 420" preserveAspectRatio="none" aria-hidden="true">'+scene+'</svg>';
}

function getHubSceneryMarkup(station,weatherCondition="sunny"){
 const season=currentGameSeason(currentGameDate()),time=getGameTimeOfDayClass();
 const group=getHubBackgroundGroup(station),cls=getHubCoverageSceneryClass(station,getHubSceneryClass(station)),localScene=getHubLocalScene(station);
 const hubId=String(station?.id||"");
 const hubType=String(station?.type||"");
 const isAirportHub=hubType==="airport"||hubType.includes("空港")||group==="airport";
 const isPort=!isAirportHub&&(hubType==="port"||hubType.includes("港")||group==="port");
 const hubIllustrationEntry=hubIllustrationManifest?.hubBackgrounds?.find(item=>item.nodeId===hubId);
 const prototypeIllustrationEntry=hubIllustrationManifest?.prototypes?.find(item=>item.hubName===String(station?.name||""));
 const illustrationEntry=typeof hubIllustrationEntry?.asset==="string"?hubIllustrationEntry:(prototypeIllustrationEntry||hubIllustrationEntry);
 const illustrationAsset=typeof illustrationEntry?.asset==="string"&&/^[\w./-]+$/.test(illustrationEntry.asset)?illustrationEntry.asset:"";
 const portGroundOverlay=isPort?getHubPortGroundOverlayMarkup():"";
 if(illustrationAsset){
  const focus=illustrationEntry.focus||{x:.5,y:.55};
  const focusX=Math.max(0,Math.min(1,Number(focus.x)||.5))*100;
  const focusY=Math.max(0,Math.min(1,Number(focus.y)||.55))*100;
  const season=currentGameSeason(currentGameDate()),time=getGameTimeOfDayClass(),weather=weatherCondition||"sunny";
  const label=localScene?.label||illustrationEntry.hubName||station?.name||"日本の旅先";
  const illustrationFamily=String(illustrationEntry.artFamily||hubIllustrationEntry?.artFamily||"");
  const illustrationSeed=hubId.split("").reduce((n,ch)=>(n*31+ch.charCodeAt(0))>>>0,0);
  const isRuralIllustration=/rural-station-landscape|mountain-valley-settlement|regional-town-or-landscape/.test(illustrationFamily);
  const ruralVariant=isRuralIllustration?illustrationSeed%4:-1;
  const localLandmarkType=getHubLocalLandmarkType(station);
  // ランドマークは遠景（山・タワー等）と近景（橋・川・建造物）で縮尺・地面位置・描画層を分離する。
  const landmarkFarTypes=new Set(["mountain","tower","tokyo-tower","tokyo-skytree","mountain-range","fuji","volcano","cliffs","islands","gorge","sandbar","dunes","whirlpool","hakodate-mountain-view","sapporo-tv-tower","yokohama-landmark-tower"]);
  let landmarkFarMarkup="",landmarkNearMarkup="",landmarkDepth="";
  if(localLandmarkType==="tokyo-station-building"){
   landmarkDepth="near";
   landmarkNearMarkup='<g data-landmark-overlay="'+localLandmarkType+'" data-landmark-depth="near" transform="translate(470 188) scale(1.42)" opacity=".98">'+getHubLandmarkArtwork("tokyo-station-building","#596f70","#c5d4cf")+'</g>';
  }else if(localLandmarkType==="shinano-river-hills"){
   landmarkDepth="mixed";
   landmarkFarMarkup='<g data-landmark-overlay="'+localLandmarkType+'" data-landmark-depth="far" transform="translate(405 72) scale(1.42)" opacity=".94">'+getHubLandmarkArtwork("mountain-range","#71888a","#c5d4cf")+'</g>';
   landmarkNearMarkup='<g data-landmark-overlay="'+localLandmarkType+'" data-landmark-depth="near" data-major-river-hub="nagaoka-sta"><path d="M0 292 C160 270 300 330 455 300 S760 270 930 310 S1080 330 1200 288 L1200 420 H0Z" fill="#719da8" opacity=".9"/><path d="M0 300 C160 278 300 338 455 308 S760 278 930 318 S1080 338 1200 296" fill="none" stroke="#d5e4df" stroke-width="7" opacity=".82"/></g>';
  }else if(localLandmarkType==="mountain"||localLandmarkType==="mountain-range"){
   // 山は単独の小さな三角形ではなく、地平線の奥に連なる大きな山並みとして描く。
   landmarkDepth="far";
   landmarkFarMarkup='<g data-landmark-overlay="'+localLandmarkType+'" data-landmark-depth="far" data-mountain-range="true">'
    +'<path d="M0 310 L0 250 Q70 205 145 246 Q220 150 315 222 Q390 125 485 218 Q575 150 665 220 Q760 115 850 218 Q940 155 1035 232 Q1120 178 1200 238 L1200 400 H0Z" fill="#8da2a0" opacity=".58"/>'
    +'<path d="M0 326 L0 278 Q90 226 180 270 Q270 184 360 258 Q450 166 540 250 Q635 176 730 258 Q820 170 910 250 Q1010 194 1090 270 Q1150 236 1200 260 L1200 400 H0Z" fill="#718987" opacity=".84"/>'
    +'<path d="M0 338 Q120 280 245 318 Q350 235 470 304 Q580 244 700 310 Q820 232 930 304 Q1060 250 1200 318 L1200 400 H0Z" fill="#596f70" opacity=".92"/>'
    +'<path d="M270 258 L315 222 L348 256 L326 247 L314 253 L302 242 L290 255Z M438 257 L485 218 L520 255 L500 244 L484 250 L469 238 L455 255Z M806 257 L850 218 L884 253 L865 244 L850 250 L837 239 L822 255Z" fill="#d0d9d3" opacity=".72"/>'
    +'</g>';
  }else if(localLandmarkType==="bridge-bandai"){
   landmarkDepth="near";
   landmarkNearMarkup='<g data-landmark-overlay="bridge-bandai" data-landmark-depth="near" data-major-river-hub="niigata-sta"><path d="M0 248 C170 226 330 258 500 244 S850 220 1030 248 S1140 252 1200 238 L1200 420 H0Z" fill="#719da8" opacity=".92"/><path d="M0 257 C170 235 330 267 500 253 S850 229 1030 257 S1140 261 1200 247" fill="none" stroke="#d5e4df" stroke-width="7" opacity=".86"/><g transform="translate(450 142) scale(1.58)" fill="#596f70" stroke="#435b5e" stroke-width="1.5" stroke-linejoin="round">'+getHubLandmarkArtwork("bridge-bandai","#71888a","#c5d4cf")+'</g></g>';
  }else if(localLandmarkType){
   const isFar=landmarkFarTypes.has(localLandmarkType);
   landmarkDepth=isFar?"far":"near";
   const isMountain=/mountain|fuji|volcano|cliffs|gorge/.test(localLandmarkType);
   const isTower=/tower/.test(localLandmarkType);
   const scale=isFar?(isMountain?1.42:(isTower?1.02:1.28)):(["bridge-bandai","bridge-aomori","bridge-suspension","bridge-wooden"].includes(localLandmarkType)?1.62:1.34);
   const x=isFar?(isMountain?390:680):(localLandmarkType.startsWith("bridge-")?540:660);
   const baseY=isFar?(isMountain?326:310):392;
   const y=baseY-176*scale;
   const landmarkPalette=getHubLandmarkPalette(localLandmarkType,/night|深夜|夜/.test(time));
   const artwork='<g data-landmark-overlay="'+escapeGameText(localLandmarkType)+'" data-landmark-depth="'+landmarkDepth+'"><ellipse cx="'+(x+90*scale)+'" cy="'+(baseY+2)+'" rx="'+(94*scale)+'" ry="'+(5*scale)+'" fill="#263d3d" opacity="'+(isFar?".10":".22")+'"/><g transform="translate('+x+' '+y+') scale('+scale+')" fill="'+landmarkPalette.fill+'" stroke="'+landmarkPalette.fill+'" stroke-width="1.5" stroke-linejoin="round" opacity="'+(isFar?".82":".96")+'">'+getHubLandmarkArtwork(localLandmarkType,landmarkPalette.fill,landmarkPalette.accent)+'</g></g>';
   if(isFar)landmarkFarMarkup=artwork;else landmarkNearMarkup=artwork;
  }
  const landmarkLayerMarkup=(markup,depth)=>markup?'<svg class="hub-illustration-landmark-layer landmark-'+depth+'" data-landmark-layer="'+depth+'" viewBox="0 0 1200 400" preserveAspectRatio="xMidYMid meet" aria-hidden="true">'+markup+'</svg>':"";
  const ruralOverlay=ruralVariant===0
   ?'<g fill="none" stroke="#d5c89e" stroke-width="3" opacity=".62"><path d="M30 316 Q250 292 470 316 T910 315 T1190 305 M0 345 Q230 320 460 346 T920 344 T1200 334"/><path d="M170 310 L145 390 M420 310 L445 390 M730 310 L705 390 M1010 305 L1040 390" stroke-width="2"/></g>'
   :ruralVariant===1
    ?'<g opacity=".78"><path d="M70 350 H1130" stroke="#536c55" stroke-width="5" opacity=".5"/>'+[150,300,450,600,750,900,1050].map((x,i)=>'<g transform="translate('+x+' '+(326+(i%2)*8)+')"><path d="M0 8 V34" stroke="#665b48" stroke-width="5"/><circle cx="0" cy="0" r="17" fill="#668365"/><circle cx="-11" cy="7" r="10" fill="#78916d"/><circle cx="11" cy="7" r="10" fill="#78916d"/></g>').join("")+'</g>'
    :ruralVariant===2
     ?'<g transform="translate(860 270)" stroke="#435b4d" stroke-width="3" stroke-linejoin="round"><path d="M0 36 L62 0 L124 36 V82 H0Z" fill="#718b75"/><path d="M-9 38 L62 -8 L133 38" fill="none" stroke="#4b6554" stroke-width="9"/><path d="M52 51 H72 V82 H52Z" fill="#d6c9a6"/><path d="M16 48 H34 V64 H16Z M90 48 H108 V64 H90Z" fill="#d6e0d5"/></g>'
     :'<g fill="none" stroke="#c5b88f" stroke-linecap="round" opacity=".58"><path d="M0 350 Q220 328 440 350 T880 348 T1200 338" stroke-width="5"/><path d="M0 366 Q220 344 440 366 T880 364 T1200 354" stroke-width="3"/></g>';
  const illustrationOverlay=ruralOverlay
   ?'<svg class="hub-illustration-overlay" viewBox="0 0 1200 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+ruralOverlay+'</svg>'
   :"";
  const landmarkLayerOverlays=landmarkLayerMarkup(landmarkFarMarkup,"far")+landmarkLayerMarkup(landmarkNearMarkup,"near");
  const transportForeground=getHubTransportForegroundMarkup(station);
  const normalizedHubType=String(station?.type||"").toLowerCase();
  const isBusTerminal=/bus|バス/.test(normalizedHubType+" "+String(group||"").toLowerCase());
  const isAirportHub=/airport|空港/.test(normalizedHubType+" "+String(group||"").toLowerCase());
  const isTourismHub=/sightseeing|観光|tourism|spot|名所/.test(normalizedHubType+" "+String(station?.category||""));
  // 乗り場以外の観光拠点では、建物群の足元にだけ薄い地面の陰影を足し、
  // 空・山・街並みを覆う大きな帯を作らない。港・空港・バスは各専用前景に任せる。
  const groundContactOverlay=(isTourismHub&&!isPort&&!isAirportHub&&!isBusTerminal)
   ?'<svg class="hub-illustration-ground-contact" viewBox="0 0 1200 400" preserveAspectRatio="none" aria-hidden="true"><path d="M0 365 Q150 358 290 365 T590 364 T900 365 T1200 359 L1200 400 H0Z" fill="#52685b" opacity=".13"/><path d="M0 365 Q150 358 290 365 T590 364 T900 365 T1200 359" fill="none" stroke="#435d50" stroke-width="3" opacity=".2"/><path d="M0 378 Q190 371 380 378 T760 377 T1200 370" fill="none" stroke="#d5c9a9" stroke-width="2" opacity=".22"/></svg>'
   :"";
  const terminalApronOverlay=(isAirportHub||isBusTerminal)
   ?'<svg class="hub-illustration-terminal-ground" viewBox="0 0 1200 400" preserveAspectRatio="none" aria-hidden="true"><path d="M0 354 Q260 347 520 354 T1000 352 L1200 350 V400 H0Z" fill="#687773" opacity=".16"/><path d="M0 354 Q260 347 520 354 T1000 352 L1200 350" fill="none" stroke="#e0ded0" stroke-width="3" opacity=".34"/></svg>'
   :"";

  return '<div class="hub-scene-image hub-scene-illustrated season-'+season+' '+time+'" data-weather="'+escapeGameText(weather)+'" data-hub-id="'+escapeGameText(hubId)+'" data-art-family="'+escapeGameText(illustrationFamily)+'" data-rural-variant="'+(ruralVariant>=0?String(ruralVariant):"")+'" data-landmark-type="'+escapeGameText(localLandmarkType)+'" data-landmark-depth="'+escapeGameText(landmarkDepth)+'" data-background-asset="'+escapeGameText(illustrationAsset)+'" role="img" aria-label="'+escapeGameText(label)+'の風景" style="--hub-art:url('+illustrationAsset+');--hub-focus-x:'+focusX+'%;--hub-focus-y:'+focusY+'%"><div class="hub-illustration-art"></div>'+illustrationOverlay+groundContactOverlay+terminalApronOverlay+landmarkLayerOverlays+portGroundOverlay+'<div class="hub-illustration-atmosphere" aria-hidden="true"></div><div class="hub-illustration-weather" aria-hidden="true"></div>'+transportForeground+'</div>';
 }
 const isAirport=hubType==="airport"||hubType.includes("空港")||group==="airport",isStation=hubType==="station";
 const coverageEntry=getHubCoverageEntry(station);
 const artFamily=coverageEntry?.artFamily||"legacy-fallback";
 const terrain=(cls.match(/terrain-[a-z-]+/)||[])[0]||"terrain-rolling";
 const isIsland=terrain==="terrain-island"||/island/.test(artFamily);
 const isMountainScene=/mountain|valley/.test(artFamily+" "+String(coverageEntry?.terrain||""));
 const isCoastalTown=/coastal-town|coastal-tourism/.test(artFamily+" "+String(coverageEntry?.terrain||""));
 const isIslandScene=/island/.test(artFamily);
 const isCoast=terrain==="terrain-coast"||isIsland||isPort||isCoastalTown||["amanohashidate","miyajima","coastal-town"].includes(group);
 const urbanLarge=cls.includes("scenery-urban-large"),urbanMedium=cls.includes("scenery-urban-medium"),urbanSmall=cls.includes("scenery-urban-small");
 const isUrban=(urbanLarge||urbanMedium||urbanSmall)&&!isAirport&&!isPort;
 const isNight=/night|深夜|夜/.test(time),isDawn=/morning|dawn|朝/.test(time),isDusk=/evening|dusk|夕/.test(time);
 const weather=weatherCondition||"sunny",isCloudy=weather==="cloudy",isRain=weather==="rain"||weather==="heavyRain",isHeavyRain=weather==="heavyRain",isSnow=weather==="snow"||weather==="heavySnow",isHeavySnow=weather==="heavySnow",isWind=weather==="strongWind";
 // 背景ルールは「拠点種別 → 市街地規模 → 地形 → 季節/天候/時間」の順に一度だけ適用する。
 const palettes={
  "春":{sky:"#b9d2df",horizon:"#e1d9cb",far:"#a0b2b0",mountain:"#748b88",ground:"#aab3ad",tree:"#71836e",water:"#86aab5",field:"#a8b394"},
  "夏":{sky:"#a6c9dc",horizon:"#e0e1d2",far:"#91aaa2",mountain:"#657f77",ground:"#a5afa6",tree:"#607d68",water:"#78a5b3",field:"#9eaf83"},
  "秋":{sky:"#c3c9c4",horizon:"#ead5bd",far:"#b3a28d",mountain:"#897b6c",ground:"#b6aa98",tree:"#88745e",water:"#8da7a9",field:"#b7a17d"},
  "冬":{sky:"#c5d4df",horizon:"#e8eceb",far:"#b2c0c4",mountain:"#899ba2",ground:"#cbd2d2",tree:"#829397",water:"#9db6c0",field:"#c2c9bd"}
 };
 const p=palettes[season]||palettes["春"];
 let skyTop=p.sky,skyBottom=p.horizon,far=p.far,mountain=p.mountain,ground=p.ground,tree=p.tree,water=p.water,field=p.field;
 if(isCloudy){skyTop="#a8b9c2";skyBottom="#d2d8d6";far="#a0afb0";mountain="#819395";}
 if(isRain){skyTop="#8fa8b7";skyBottom="#c1ced0";far="#8e9fa3";mountain="#71858a";ground="#9ba9aa";water="#7897a2";}
 if(isHeavyRain){skyTop="#7e98a8";skyBottom="#b0c0c4";far="#82979d";mountain="#687f85";ground="#8f9fa2";water="#6f8d99";}
 if(isSnow){skyTop="#b5cbd8";skyBottom="#e6ecee";far="#c0cdd0";mountain="#9aabb0";ground="#d9dfe0";tree="#8c9c9c";water="#a7c0c9";field="#d0d6ca";}
 if(isHeavySnow){skyTop="#a6bfce";skyBottom="#dce5e8";far="#adbec4";mountain="#899da5";ground="#e0e5e6";tree="#87999d";water="#9db7c1";field="#d5dcd5";}
 if(isWind){skyTop="#a2bdca";skyBottom="#d8dfd9";far="#9eaeaa";mountain="#7d918b";}
 if(isDawn){skyTop="#a6b9cf";skyBottom=season==="冬"?"#ead1c5":"#efd0b3";}
 if(isDusk){skyTop="#8298b0";skyBottom=season==="秋"?"#e1b69a":"#e5c0a8";far="#9b938c";}
 if(isNight){skyTop="#405970";skyBottom="#718493";far="#71848a";mountain="#586f77";ground=isUrban?"#69777b":season==="冬"?"#a5b0b4":"#697e73";tree="#526b63";water="#5e7f8b";field="#788b79";}
 const seed=String(station?.id||station?.name||"hub").split("").reduce((n,ch)=>n+ch.charCodeAt(0),0);
 const mod=(n,m)=>((n%m)+m)%m;
 const silhouette=isNight?"#394950":"#586b70",silhouetteBack=isNight?"#50636a":"#84969a",outline=isNight?"#33464e":"#65777b",windowColor=isNight?"#f0dfb0":"#b8c8c8";
 const buildings=[],houses=[];
 // 都市規模に応じて密度・高さ・屋上形状を変え、拠点IDごとに街並みの輪郭も変える。
 if(isUrban){
  const count=urbanLarge?31:urbanMedium?25:19;
  const step=1200/count;
  for(let i=0;i<count;i++){
   // 建物幅を配置間隔以上にし、隣接・重複させて連続した街区を作る。
   const x=Math.round(i*step-4+mod(seed+i*23,5));
   const bw=Math.round(step*(1.18+mod(seed+i*11,12)/100));
   const base=urbanLarge?128:urbanMedium?105:78;
   const variation=urbanLarge?145:urbanMedium?104:76;
   const h=base+mod(seed*3+i*37,variation);
   const y=350-h;
   const roof=mod(seed+i,5)===0
    ?" L"+(x+bw*.2)+" "+(y+7)+" L"+(x+bw*.2)+" "+(y-12)+" L"+(x+bw*.8)+" "+(y-12)+" L"+(x+bw*.8)+" "+(y+7)
    :mod(seed+i,4)===0?" Q"+(x+bw*.5)+" "+(y-17)+" "+(x+bw)+" "+y:" L"+(x+bw)+" "+(y+5);
   const fill=mod(seed+i*3,4)===0?silhouetteBack:silhouette;
   buildings.push('<ellipse cx="'+(x+bw/2)+'" cy="352" rx="'+(bw*.58)+'" ry="4" fill="#263a3a" opacity=".16"/>');
   buildings.push('<path d="M'+x+' 350 L'+x+' '+(y+8)+roof+' L'+(x+bw)+' 350Z" fill="'+fill+'" stroke="'+outline+'" stroke-width="2" stroke-linejoin="round"/>');
   if(bw>30)buildings.push('<path d="M'+(x+8)+' '+(y+25)+' h6 v9 h-6z M'+(x+21)+' '+(y+25)+' h6 v9 h-6z M'+(x+8)+' '+(y+45)+' h6 v9 h-6z" fill="'+windowColor+'" opacity="'+(isNight?".8":".42")+'"/>');
  }
  // 都市ごとの遠景シルエット：大都市は高層群、中規模は駅前ビル、小都市は低層の街並み。
  const skylineH=urbanLarge?150:urbanMedium?100:62;
  const cx=220+mod(seed*7,720);
  buildings.push('<path d="M0 350 Q120 331 220 350 L'+(cx-100)+' 350 L'+(cx-72)+' '+(350-skylineH*.72)+' L'+(cx-35)+' '+(350-skylineH*.72)+' L'+(cx-25)+' '+(350-skylineH)+' L'+(cx+12)+' '+(350-skylineH)+' L'+(cx+25)+' '+(350-skylineH*.72)+' L'+(cx+65)+' '+(350-skylineH*.72)+' L'+(cx+88)+' 350 L1200 350Z" fill="'+silhouetteBack+'" opacity=".58"/>');
 }else if(!isAirport&&!isPort){
  const houseCount=8+mod(seed,4);
  for(let i=0;i<houseCount;i++){
   // 集落は緩やかなまとまりを持たせ、すべて同じ接地線にそろえる。
   const x=28+Math.round(i*(1135/houseCount))+mod(seed+i*19,18),y=320,w=64+mod(seed+i*13,30),h=34+mod(seed+i*19,25);
   const roofType=mod(seed+i,3);
   let roof="";
   if(roofType===0)roof='M'+(x-8)+' '+(y-h)+' L'+(x+w/2)+' '+(y-h-23)+' L'+(x+w+8)+' '+(y-h)+'Z';
   else if(roofType===1)roof='M'+(x-7)+' '+(y-h+2)+' L'+(x+10)+' '+(y-h-15)+' L'+(x+w+6)+' '+(y-h-15)+' L'+(x+w+9)+' '+(y-h+2)+'Z';
   else roof='M'+(x-8)+' '+(y-h)+' Q'+(x+w/2)+' '+(y-h-27)+' '+(x+w+8)+' '+(y-h)+'Z';
   houses.push('<ellipse cx="'+(x+w/2)+'" cy="352" rx="'+(w*.58)+'" ry="4" fill="#263a3a" opacity=".16"/>');
   houses.push('<path d="M'+x+' '+y+' L'+x+' '+(y-h)+' L'+(x+w)+' '+(y-h)+' L'+(x+w)+' '+(y+30)+' L'+x+' '+(y+30)+'Z" fill="'+silhouetteBack+'" stroke="'+outline+'" stroke-width="2"/><path d="'+roof+'" fill="'+silhouette+'" stroke="'+outline+'" stroke-width="2"/>');
  }
 }
 // 地形ごとに遠景と地面の構造を変える。平野・山間・丘陵・海岸を同じ山並みにしない。
 let terrainMarkup="";
 if(isMountainScene||terrain==="terrain-mountain"){
  terrainMarkup='<path d="M0 300 L95 230 L175 267 L290 130 L390 244 L520 92 L650 252 L760 150 L880 256 L1010 115 L1120 250 L1200 206 L1200 370 L0 370Z" fill="'+far+'"/><path d="M0 330 L150 270 L270 315 L410 206 L530 302 L670 194 L810 307 L960 222 L1080 294 L1200 240 L1200 380 L0 380Z" fill="'+mountain+'"/>';
  if(season==="冬"||isSnow)terrainMarkup+='<path d="M250 166 L290 130 L329 173 L305 162 L290 171 L276 159Z M475 132 L520 92 L560 140 L535 127 L520 137 L505 125Z M974 151 L1010 115 L1047 157 L1024 145 L1010 155 L995 143Z" fill="#edf1ef"/>';
 }else if(terrain==="terrain-plain"){
  terrainMarkup='<path d="M0 286 Q170 246 330 278 Q500 250 680 280 Q880 246 1040 275 Q1130 260 1200 278 L1200 365 L0 365Z" fill="'+far+'"/><path d="M0 326 Q230 298 450 327 Q690 300 900 328 Q1060 306 1200 324 L1200 382 L0 382Z" fill="'+mountain+'"/>';
 }else if(isIslandScene||isIsland){
  terrainMarkup='<path d="M0 286 Q110 238 215 274 Q315 303 430 266 Q555 218 680 269 Q820 304 930 263 Q1070 221 1200 276 L1200 360 L0 360Z" fill="'+far+'"/><path d="M0 324 Q120 291 240 321 Q365 342 490 309 Q625 275 750 318 Q875 346 1000 310 Q1110 282 1200 319 L1200 360 L0 360Z" fill="'+mountain+'"/>';
 }else if(terrain==="terrain-coast"||isCoast){
  terrainMarkup='<path d="M0 288 Q160 260 330 288 Q510 316 690 284 Q880 255 1040 286 Q1120 270 1200 286 L1200 360 L0 360Z" fill="'+far+'"/><path d="M0 324 Q180 303 360 326 Q560 346 760 319 Q980 294 1200 321 L1200 360 L0 360Z" fill="'+mountain+'"/>';
 }else{
  terrainMarkup='<path d="M0 296 Q115 225 250 282 Q390 214 530 278 Q665 226 805 284 Q940 214 1080 274 Q1140 252 1200 278 L1200 370 L0 370Z" fill="'+far+'"/><path d="M0 334 Q170 292 330 330 Q510 292 680 333 Q880 286 1040 330 Q1120 309 1200 329 L1200 380 L0 380Z" fill="'+mountain+'"/>';
 }
 // First-pass nationwide scenes intentionally omit unverified city/prefecture landmarks.
 const landmarkType=getHubLocalLandmarkType(station);
 const landmarkBackdrop=landmarkType==="bridge-bandai"
  ?'<path d="M0 286 Q180 267 360 286 T720 282 T1200 280 L1200 356 L0 356Z" fill="'+water+'" opacity=".78"/><path d="M0 304 Q200 290 400 306 T800 303 T1200 298" fill="none" stroke="#d9e5e0" stroke-width="3" opacity=".5"/>'
  :landmarkType==="shinano-river-hills"
   ?'<path d="M0 244 Q170 216 340 244 T680 238 T1020 230 T1200 242 L1200 330 L0 330Z" fill="'+far+'"/><path d="M0 300 Q220 280 440 302 T880 296 T1200 290 L1200 362 L0 362Z" fill="'+water+'" opacity=".82"/><path d="M0 322 Q220 306 440 325 T880 318 T1200 314" fill="none" stroke="#d9e5e0" stroke-width="3" opacity=".48"/>'
   :"";
 const landmarkLandscape=/mountain|fuji|cliffs|gorge|dunes|islands|sandbar|coast|volcano/.test(landmarkType);
 const landmarkBridge=/bridge/.test(landmarkType);
 const landmarkWide=/station|oldtown|canal|garden|moat|river|port/.test(landmarkType);
 const landmarkScale=landmarkLandscape?1.72:landmarkBridge?1.5:landmarkWide?1.34:1.2;
 const landmarkX=landmarkLandscape?690+mod(seed,90):landmarkBridge?640+mod(seed,100):isUrban?735+mod(seed,110):780+mod(seed,90);
 const landmarkY=landmarkLandscape?65:landmarkBridge?130:landmarkWide?155:142;
 const landmark=landmarkType?'<g transform="translate('+landmarkX+' '+landmarkY+') scale('+landmarkScale+' '+landmarkScale+')" opacity=".9">'+getHubLandmarkArtwork(landmarkType,silhouetteBack,"#c7d5d2")+'</g>':"";
 const label=localScene?.label||station?.name||"日本の旅先";
 const stars=isNight?Array.from({length:28},(_,i)=>{const x=mod(seed*13+i*97,1180),y=18+mod(seed*7+i*41,145);return '<circle cx="'+x+'" cy="'+y+'" r="'+(i%5===0?2:1.2)+'" fill="#f0f3ed" opacity=".72"/>';}).join(""):"";
 const sun=isNight?'<path d="M1040 64 Q1080 18 1123 61 Q1093 49 1076 84 Q1060 91 1040 64Z" fill="#e4e8e4"/>':'<circle cx="1030" cy="82" r="34" fill="#fff0c8" opacity=".92"/>';
 const cloudFill=(isRain||isCloudy||isSnow)?"#b5c2c5":"#f2f4ed";
 const cloudOpacity=isNight?".22":(isCloudy?".72":(isRain?".68":".42"));
 const clouds='<g fill="'+cloudFill+'" opacity="'+cloudOpacity+'"><path d="M70 118 Q76 88 111 91 Q128 52 170 70 Q198 47 226 83 Q267 76 274 118Z"/><path d="M480 94 Q490 62 524 69 Q544 28 586 51 Q614 39 637 76 Q676 67 686 105Z"/><path d="M850 126 Q861 91 899 96 Q923 55 963 78 Q997 58 1023 94 Q1063 90 1073 126Z"/></g>';
 const sea=isCoast?'<path d="M0 292 Q180 276 360 297 Q560 316 760 291 Q980 272 1200 294 L1200 420 L0 420Z" fill="'+water+'"/><path d="M0 335 Q180 320 360 338 T760 335 T1200 330 M0 374 Q190 360 380 378 T760 372 T1200 370" fill="none" stroke="#d6e2df" stroke-width="3" opacity=".48"/>':"";
 let groundMarkup="";
 if(isUrban){
  groundMarkup='<path d="M0 350 Q300 350 600 350 Q900 350 1200 350 L1200 420 L0 420Z" fill="'+(isNight?"#829093":"#b5bebd")+'"/><path d="M0 366 H1200 M0 405 H1200" stroke="#e0e3dc" stroke-width="4" opacity=".65"/><path d="M0 386 H1200" stroke="#8c9999" stroke-width="5" stroke-dasharray="28 18" opacity=".58"/>';
 }else if(terrain==="terrain-plain"&&!isCoastalTown){
  groundMarkup='<path d="M0 350 H1200 V420 H0Z" fill="'+field+'"/><path d="M0 370 L1200 395 M0 402 L1200 370 M220 350 L180 420 M560 352 L600 420 M920 352 L980 420" stroke="#d4d0b6" stroke-width="4" opacity=".58"/><path d="M0 388 Q300 366 600 390 T1200 382" fill="none" stroke="'+tree+'" stroke-width="3" opacity=".38"/>';
 }else if(terrain==="terrain-mountain"){
  groundMarkup='<path d="M0 350 H1200 V420 H0Z" fill="'+field+'"/><path d="M0 372 Q250 350 470 375 T950 370 T1200 360" fill="none" stroke="'+tree+'" stroke-width="5" opacity=".55"/>';
 }else if(isIsland){
  groundMarkup='<path d="M0 350 H1200 V420 H0Z" fill="#a9b39d"/><path d="M0 366 Q210 350 410 372 T820 365 T1200 370" fill="none" stroke="'+tree+'" stroke-width="6" opacity=".48"/>';
 }else if(isCoast){
  groundMarkup='<path d="M0 350 H1200 V420 H0Z" fill="'+(isPort?"#9ba9a8":"#b7b4a4")+'"/>';
 }else{
  groundMarkup='<path d="M0 350 H1200 V420 H0Z" fill="'+field+'"/><path d="M0 382 Q280 354 560 384 T1200 376" fill="none" stroke="'+tree+'" stroke-width="5" opacity=".42"/>';
 }
 const treeShapes='<g fill="'+tree+'"><path d="M0 354 Q18 306 38 354 Q54 316 75 354 Q94 300 116 354 L116 420 L0 420Z"/><path d="M1080 354 Q1100 312 1120 354 Q1140 304 1160 354 Q1180 322 1200 354 L1200 420 L1080 420Z"/></g>';
 // 拠点の背景ファミリーに応じて、樹林・田畑・街路・海岸の中景を追加。
 // 同じ形の反復を避け、拠点ID由来の配置で景色の個体差を保つ。
 const isRuralScene=/rural-station|mountain-valley|regional-town/.test(artFamily)||(!isUrban&&!isAirport&&!isPort&&!isCoast);
 const ruralVariant=isRuralScene?mod(seed,4):-1;
 const vegetation=Array.from({length:isRuralScene?9:(isCoast||isIsland?6:4)},(_,i)=>{
  const x=mod(seed*5+i*137,1160),baseY=342+mod(seed+i*17,23),r=15+mod(seed+i*29,17);
  const crown=isIsland&&i%3===0?"#718b78":tree;
  return '<g opacity="'+(.42+mod(seed+i*7,25)/100)+'"><path d="M'+x+' '+baseY+' l-2 45" stroke="#65766b" stroke-width="5"/><path d="M'+(x-r)+' '+(baseY-8)+' Q'+(x-r*.9)+' '+(baseY-r*1.8)+' '+x+' '+(baseY-r*1.15)+' Q'+(x+r*1.1)+' '+(baseY-r*1.9)+' '+(x+r)+' '+(baseY-5)+' Q'+(x+r*.8)+' '+(baseY+8)+' '+x+' '+(baseY+5)+' Q'+(x-r*.9)+' '+(baseY+9)+' '+(x-r)+' '+(baseY-8)+'Z" fill="'+crown+'"/></g>';
 }).join("");
 const ruralVariantMarkup=!isRuralScene?"":ruralVariant===0?'<path d="M0 366 Q260 350 520 369 T1040 366 T1200 360 M0 390 Q260 374 520 393 T1040 390 T1200 384" fill="none" stroke="'+water+'" stroke-width="5" opacity=".72"/>'
 :ruralVariant===1?'<g fill="'+tree+'" opacity=".8"><circle cx="170" cy="324" r="24"/><circle cx="330" cy="318" r="27"/><circle cx="500" cy="326" r="22"/><circle cx="680" cy="316" r="28"/><circle cx="860" cy="326" r="22"/><circle cx="1030" cy="318" r="26"/></g>'
 :ruralVariant===2?'<path d="M760 345 V295 L820 250 L880 295 V345Z" fill="'+silhouetteBack+'" stroke="'+outline+'" stroke-width="3"/>'
 :'<path d="M0 344 Q180 326 320 354 Q470 382 600 354 Q760 322 900 352 Q1040 380 1200 346 L1200 378 Q1040 410 900 378 Q760 348 600 380 Q470 408 320 380 Q180 352 0 378Z" fill="'+water+'" opacity=".86"/>'; const ruralDetails=isRuralScene?'<g fill="none" stroke="'+(season==="冬"?"#d9dfd9":"#d8cfad")+'" stroke-width="2.5" opacity=".5"><path d="M0 374 Q180 350 360 378 T720 376 T1200 366 M0 394 Q220 370 440 397 T880 393 T1200 384"/><path d="M175 350 L150 420 M405 350 L430 420 M760 350 L735 420 M1010 350 L1045 420"/></g><path d="M0 346 Q120 332 245 349 T500 350 T760 347 T1020 346 T1200 344" fill="none" stroke="'+tree+'" stroke-width="7" opacity=".32"/>':"";
 const urbanDetails=isUrban?'<g opacity=".3" fill="none" stroke="#dce3df" stroke-width="2"><path d="M0 358 H1200 M0 400 H1200"/><path d="M80 350 V420 M260 350 V420 M445 350 V420 M630 350 V420 M815 350 V420 M1000 350 V420"/></g>':"";
 const coastDetails=isCoast?'<g fill="none" stroke="#e0e9e5" stroke-width="2.5" opacity=".48"><path d="M0 310 Q150 298 300 314 T600 313 T900 308 T1200 312"/><path d="M0 328 Q170 316 340 331 T680 329 T1020 325 T1200 328"/><path d="M40 350 Q180 341 300 352 M760 347 Q900 338 1040 350"/></g>':"";

 const airport=isAirport?'<g><path d="M30 346 L440 346 L575 420 L0 420Z" fill="#879397"/><path d="M110 355 L365 355 L475 420 L58 420Z" fill="#aeb9ba"/><path d="M220 357 L242 357 L337 420 L310 420Z" fill="#f1eee0"/><path d="M80 316 Q145 281 255 316 L255 349 L80 349Z" fill="'+silhouetteBack+'" stroke="'+outline+'" stroke-width="3"/><path d="M98 316 Q165 288 236 316" fill="none" stroke="#d4e0dc" stroke-width="8"/><g transform="translate(720 168)" fill="#eef1ed" stroke="#596c72" stroke-width="2.5" stroke-linejoin="round"><path d="M0 28 L56 20 L83 0 L96 0 L87 19 L132 15 L150 22 L88 29 L80 50 L69 51 L72 30 L28 35 L15 45 L8 44 L12 32Z"/></g></g>':"";
 const stationForeground=isStation?'<g><path d="M0 352 L1200 352 L1200 420 L0 420Z" fill="#a9b2b0"/><path d="M0 365 H1200" stroke="#e5e3d8" stroke-width="6"/><path d="M0 382 H1200 M0 414 H1200" stroke="#59686d" stroke-width="9"/><path d="M0 382 H1200 M0 414 H1200" stroke="#d5dedb" stroke-width="3"/>'+Array.from({length:34},(_,n)=>'<path d="M'+(n*38)+' 375 l-4 14 M'+(n*38)+' 407 l-4 15" stroke="#778589" stroke-width="7"/>').join("")+'<path d="M0 352 H1200" stroke="#f0d99a" stroke-width="4"/><g transform="translate(450 304)"><path d="M0 31 Q8 5 28 5 H245 Q265 5 274 31 L274 65 H0Z" fill="'+silhouette+'" stroke="'+outline+'" stroke-width="3"/><path d="M20 16 H245 Q255 16 260 31 H12Z" fill="#d2dfdc"/><path d="M32 18 h35 v13 h-35z M76 18 h35 v13 h-35z M120 18 h35 v13 h-35z M164 18 h35 v13 h-35z M208 18 h30 v13 h-30z" fill="#71858b"/><path d="M0 52 H274" stroke="#e4e7df" stroke-width="4"/><circle cx="42" cy="66" r="8" fill="#45565c"/><circle cx="232" cy="66" r="8" fill="#45565c"/></g></g>':"";
 const portTownBuildings=isPort?[
  {x:42,w:112,h:72,roof:18,shade:0},
  {x:190,w:136,h:88,roof:22,shade:1},
  {x:365,w:104,h:64,roof:16,shade:0},
  {x:510,w:142,h:82,roof:20,shade:1},
  {x:690,w:92,h:58,roof:14,shade:0}
 ].map((building,index)=>{
  const baseY=318,topY=baseY-building.h,wall=building.shade?silhouette:silhouetteBack;
  const roofY=topY-building.roof;
  return '<g data-port-building="'+index+'" data-base-y="'+baseY+'"><ellipse cx="'+(building.x+building.w/2)+'" cy="'+(baseY+3)+'" rx="'+(building.w*.62)+'" ry="4" fill="#263a3a" opacity=".2"/><path d="M'+building.x+' '+baseY+' V'+topY+' H'+(building.x+building.w)+' V'+baseY+'Z" fill="'+wall+'" stroke="'+outline+'" stroke-width="2.5"/><path d="M'+(building.x-9)+' '+topY+' L'+(building.x+building.w/2)+' '+roofY+' L'+(building.x+building.w+9)+' '+topY+'Z" fill="'+silhouette+'" stroke="'+outline+'" stroke-width="2.5"/><path d="M'+(building.x+14)+' '+(topY+18)+' h14 v13 h-14z M'+(building.x+42)+' '+(topY+18)+' h14 v13 h-14z M'+(building.x+building.w-31)+' '+(topY+18)+' h14 v13 h-14z" fill="'+windowColor+'" opacity=".72"/><path d="M'+(building.x+building.w/2-9)+' '+(baseY-30)+' h18 v30 h-18z" fill="#65777b"/><path d="M'+(building.x-2)+' '+baseY+' H'+(building.x+building.w+2)+'" stroke="#d2d4c7" stroke-width="3"/></g>';
 }).join(""):"";
 const portForeground=isPort?'<g data-port-ground-contact="true"><path d="M0 350 Q210 333 410 350 T820 350 T1200 345 L1200 420 L0 420Z" fill="'+water+'"/><path d="M0 236 Q170 220 340 244 T700 240 T980 246 T1200 238 L1200 324 Q980 332 760 326 T360 330 T0 326Z" fill="'+(isNight?"#788b85":"#b5b9a9")+'" stroke="#7f928d" stroke-width="2"/><path d="M0 326 Q210 319 410 326 T820 326 T1200 322" fill="none" stroke="#d5d2c2" stroke-width="5"/>'+portTownBuildings+'<path d="M110 330 H760 V354 H110Z" fill="#899493"/><path d="M160 330 V392 M330 330 V392 M500 330 V392 M670 330 V392" stroke="#647276" stroke-width="9"/><g transform="translate(820 296)"><path d="M0 36 H150 L128 76 H28Z" fill="'+silhouette+'" stroke="'+outline+'" stroke-width="3"/><path d="M45 36 V5 H105 V36Z" fill="'+silhouetteBack+'"/><path d="M57 12 h12 v12 h-12z M78 12 h12 v12 h-12z" fill="#d1dfdc"/><path d="M20 80 Q78 92 140 80" fill="none" stroke="#e0e9e4" stroke-width="3"/><path d="M75 5 V-20 M75 -20 L104 -8 L75 -8Z" fill="#eef1e9"/></g></g>':"";
 const terminalDetails=isAirport?'<path d="M75 315 H255" stroke="#d9e2df" stroke-width="3" opacity=".85"/><path d="M120 325 h14 v10 h-14z M150 325 h14 v10 h-14z M180 325 h14 v10 h-14z" fill="#c8d8d8"/>':"";
 const weatherOverlay=(()=>{
  if(isRain){const count=isHeavyRain?92:48;return '<g stroke="#e2ebec" stroke-width="'+(isHeavyRain?2.3:1.6)+'" stroke-linecap="round" opacity="'+(isHeavyRain?".58":".42")+'">'+Array.from({length:count},(_,i)=>{const x=mod(seed*17+i*83,1210),y=mod(seed*11+i*47,420);return '<path d="M'+x+' '+y+' l-12 '+(isHeavyRain?31:23)+'"/>';}).join("")+'</g>';}
  if(isSnow){const count=isHeavySnow?70:38;return '<g fill="#fff" opacity=".8">'+Array.from({length:count},(_,i)=>'<circle cx="'+mod(seed*19+i*71,1200)+'" cy="'+mod(seed*13+i*53,420)+'" r="'+(isHeavySnow?2.5:1.8)+'"/>').join("")+'</g>';}
  if(isWind)return '<g fill="none" stroke="#f2f3ed" stroke-width="3" stroke-linecap="round" opacity=".42"><path d="M-20 160 Q180 125 360 158 T740 150 T1220 140 M-30 205 Q150 177 340 204 T720 198 T1230 184"/></g>';
  if(isCloudy)return '<rect width="1200" height="420" fill="#aab9bf" opacity=".1"/>';
  return "";
 })();
 const sceneName=label+"・"+(isAirport?"空港":isPort?"港":isStation?"駅":"周辺の風景");
 return '<div class="hub-scene-image hub-scene-new season-'+season+' '+time+'" data-background-group="'+group+'" data-terrain="'+terrain+'" data-art-family="'+escapeGameText(artFamily)+'" data-rural-variant="'+(ruralVariant>=0?String(ruralVariant):"")+'" data-hub-id="'+escapeGameText(String(station?.id||""))+'" data-landmark-type="'+escapeGameText(landmarkType)+'" role="img" aria-label="'+escapeGameText(sceneName)+'"><svg class="hub-landscape-svg" viewBox="0 0 1200 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="hub-sky-'+seed+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+skyTop+'"/><stop offset="1" stop-color="'+skyBottom+'"/></linearGradient></defs><rect width="1200" height="420" fill="url(#hub-sky-'+seed+')"/>'+stars+sun+clouds+terrainMarkup+landmarkBackdrop+sea+groundMarkup+buildings.join("")+houses.join("")+landmark+treeShapes+vegetation+ruralVariantMarkup+ruralDetails+urbanDetails+coastDetails+airport+terminalDetails+stationForeground+portForeground+weatherOverlay+'</svg>'+getHubTransportForegroundMarkup(station)+'</div>';
}
 
// SVGの図形をCanvasへラスタライズし、微細な紙・空気感のテクスチャを重ねる。
// 外部API・画像生成サービス・追加通信は使わず、拠点IDから決定的に描画する。
function rasterizeHubSceneCanvas(scene){
 if(!scene||scene.dataset.canvasReady==="1")return;
 const svg=scene.querySelector("svg.hub-landscape-svg");
 if(!svg)return;
 scene.dataset.canvasReady="1";
 const canvas=document.createElement("canvas");
 canvas.className="hub-landscape-canvas";
 canvas.width=1200;canvas.height=420;
 canvas.setAttribute("aria-hidden","true");
 scene.insertBefore(canvas,svg);
 const ctx=canvas.getContext("2d",{alpha:false});
 if(!ctx){scene.dataset.canvasReady="0";canvas.remove();scene.classList.add("hub-scene-canvas-fallback");return;}
 const source=new XMLSerializer().serializeToString(svg);
 const image=new Image();
 image.onload=()=>{
  ctx.drawImage(image,0,0,1200,420);
  const id=String(scene.dataset.hubId||"hub");
  let seed=0;for(let i=0;i<id.length;i++)seed=(seed*31+id.charCodeAt(i))>>>0;
  const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  // 低コントラストの大気レイヤーで、輪郭の硬さを抑える。
  const atmosphere=ctx.createLinearGradient(0,0,0,420);
  atmosphere.addColorStop(0,"rgba(255,248,232,.045)");
  atmosphere.addColorStop(.58,"rgba(255,255,255,0)");
  atmosphere.addColorStop(1,"rgba(34,48,48,.075)");
  ctx.fillStyle=atmosphere;ctx.fillRect(0,0,1200,420);
  // 拠点ごとに固定した控えめな粒状感。毎回同じ景色になる。
  ctx.save();ctx.globalAlpha=.12;
  for(let i=0;i<1150;i++){
   const x=random()*1200,y=random()*420,a=.12+random()*.22;
   ctx.fillStyle=random()>.5?"rgba(255,255,245,"+a+")":"rgba(35,48,45,"+a+")";
   const size=random()>.92?2:1;
   ctx.fillRect(x,y,size,size);
  }
  ctx.restore();
  scene.classList.add("hub-scene-canvas-ready");
 };
 image.onerror=()=>{canvas.remove();scene.dataset.canvasReady="0";scene.classList.add("hub-scene-canvas-fallback");};
 image.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(source);
}
function scanHubSceneCanvases(root){
 if(!root)return;
 if(root.matches?.(".hub-scene-new"))rasterizeHubSceneCanvas(root);
 root.querySelectorAll?.(".hub-scene-new").forEach(rasterizeHubSceneCanvas);
}
function installHubSceneCanvasRenderer(){
 if(!document.body||window.__tabisuruHubCanvasObserver)return;
 window.__tabisuruHubCanvasObserver=new MutationObserver(records=>{
  for(const record of records)for(const node of record.addedNodes)if(node.nodeType===1)scanHubSceneCanvases(node);
 });
 window.__tabisuruHubCanvasObserver.observe(document.body,{childList:true,subtree:true});
 scanHubSceneCanvases(document);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",installHubSceneCanvasRenderer,{once:true});
else installHubSceneCanvasRenderer();

function renderStationScreen(){
 const s=demoGame.station;
 if(recordCurrentEnvironmentEvents(s)){saveCurrentTrip();if(!tripInProgress)return;}
 const currentNode=getCurrentNode();
 // 拠点画面では全便の発車判定を行わず、停車サービスの有無だけを軽量に確認する。
 // 正確な運行状況・発車時刻は「公共交通機関に乗る」を開いた時点で計算する。
 const hasTransportToday=!!currentNode&&getTimetableServicesForNode(currentNode.id).length>0;
 const weatherNode=currentNode||s;
 const hubWeatherArea=getWeatherAreaForNode(weatherNode),hubWeather=getWeatherForRegion(hubWeatherArea.key,gameDateKey(),demoGame.minutes,weatherNode),hubWeatherTheme="weather-"+hubWeather.condition;
 const hasLocalDisruptions=getTransportDisruptionsForNode(currentNode).length>0;
  showSubScreen('<div class="station-hero station-hero-fixed '+getHubSceneryClass(s)+' '+getHubLandmarkClass(s)+' '+getHubLocalSceneClass(s)+' '+hubWeatherTheme+' '+getGameTimeOfDayClass()+' "><div class="station-scenery" aria-hidden="true">'+getHubSceneryMarkup(s,hubWeather.condition)+'</div><div class="station-overlay"><span class="game-eyebrow">CURRENT LOCATION · '+escapeGameText(s.prefecture)+'</span><section class="station-name-weather" aria-label="現在の拠点"><span class="station-name-weather-prefecture">'+escapeGameText(s.prefecture)+'</span><div class="station-name-weather-main"><span class="station-name-weather-place"><strong>'+escapeGameText(s.name)+'</strong><small>'+escapeGameText(s.city)+' · '+escapeGameText(s.type)+'</small></span><button class="station-name-weather-forecast" id="open-national-weather-name" type="button" aria-label="天気マップを表示"><span>'+weatherConditionIcon(hubWeather.condition)+' '+weatherConditionLabel(hubWeather.condition,state.language==="en")+'</span><strong>'+hubWeather.temperature+'°C</strong><small>'+escapeGameText(hubWeatherArea.area)+'</small><em>'+(state.language==="en"?"▶ View weather":"▶ 天気マップを見る")+'</em></button></div><div class="station-time">'+gameIcon("clock",16)+' '+gameDateLabel()+' '+gameTime()+'</div></section></div></div>'+renderFlagTargetsPanel()+renderScoreAttackPanel()+renderStatusBar()+renderThemeStampNotice()+renderPlannedRoutePanel()+
 '<div class="station-primary-actions"><button class="game-main-button" id="open-boarding" '+(hasTransportToday?'':'disabled')+'>'+gameIcon("train",19)+' '+'公共交通機関に乗る'+'</button><button class="game-outline-button" id="open-timetable">時刻表</button>'+(state.mode==="flag"?"":'<button class="game-outline-button" id="open-transfer-guide">乗換案内</button>')+'</div>'+
 '<div class="game-action-grid"><button class="game-action-card '+(hasLocalDisruptions?'game-action-card-alert':'')+'" id="open-national-disruptions">'+gameIcon("alert",20)+'<strong>全国の運行情報</strong><span>運休・遅延路線を確認</span></button><button class="game-action-card game-primary-card" id="go-town">'+gameIcon("building",25)+'<strong>街へ行く</strong><span>'+escapeGameText(s.city)+'を観光する</span></button><button class="game-action-card" id="open-map">'+gameIcon("map",25)+'<strong>全国マップ</strong><span>路線と都市のつながり</span></button><button class="game-action-card" id="open-stamp-rally">'+gameIcon("gift",25)+'<strong>スタンプラリー</strong><span>全国47都道府県のスタンプを集めよう</span></button><button class="game-action-card" id="open-mission">'+gameIcon("target",25)+'<strong>旅の記録</strong><span>これまでの旅を確認</span></button><button class="game-action-card" id="open-rest">'+gameIcon("heart",25)+'<strong>休憩する</strong><span>拠点で時間を過ごす</span></button><button class="game-action-card" id="open-pastime">'+gameIcon("palette",20)+'<strong>暇つぶし</strong><span>街並み散策で時間を過ごす</span></button><button class="game-action-card taxi-action-card" id="call-taxi">'+gameIcon("taxi",25)+'<strong>タクシーを呼ぶ</strong><span>50km圏内の拠点へ</span></button><button class="game-action-card" id="open-souvenir-collection">'+gameIcon("gift",25)+'<strong>お土産図鑑</strong><span>集めたお土産を確認</span></button><button class="game-action-card" id="open-passes">'+gameIcon("shopping",20)+'<strong>フリーパス</strong><span>乗り放題パスを購入・確認</span></button></div>');
 // 背景分類データは非同期取得のため、初回描画が先行した場合は取得完了後に再描画する。
 const expectedHubId=String(s?.id||"");
 Promise.all([loadHubCoverageIndex(),loadHubIllustrationManifest()]).then(()=>{
  if(!expectedHubId||!tripInProgress||String(demoGame.station?.id||"")!==expectedHubId)return;
  const scenery=document.querySelector(".station-hero .station-scenery");
  if(!scenery)return;
  const latestStation=demoGame.station;
  const latestNode=getCurrentNode();
  const latestWeatherNode=latestNode||latestStation;
  const latestWeatherArea=getWeatherAreaForNode(latestWeatherNode);
  const latestWeather=getWeatherForRegion(latestWeatherArea.key,gameDateKey(),demoGame.minutes,latestWeatherNode);
  scenery.innerHTML=getHubSceneryMarkup(latestStation,latestWeather.condition);
  scanHubSceneCanvases(scenery);
 }).catch(error=>console.warn("Hub background refresh skipped:",error));
 $("#stamp-notice-close")?.addEventListener("click",()=>{ $("#stamp-notice-overlay")?.remove(); if(demoGame.themeStampNotices?.length)renderStationScreen(); });
 $("#open-boarding").addEventListener("click",()=>runWithTravelLoading("transport","交通機関を準備しています",()=>Promise.all([transportNodesReady,transportServicesReady]).then(()=>renderBoardingScreen())));
 $("#open-stamp-rally").addEventListener("click",renderStampRally);
 $("#open-national-disruptions")?.addEventListener("click",()=>runWithTravelLoading("transport","運行情報を確認しています",()=>Promise.all([transportNodesReady,transportServicesReady]).then(renderNationalTransportDisruptions)));
 $("#open-passes").addEventListener("click",()=>Promise.all([transportNodesReady,transportServicesReady,passCatalogReady]).then(renderPassShop));
 $("#open-timetable").addEventListener("click",()=>runWithTravelLoading("timetable","時刻表を読み込んでいます",()=>Promise.all([transportNodesReady,transportServicesReady]).then(renderDetailedTimetable)));
 $("#open-transfer-guide")?.addEventListener("click",()=>Promise.all([transportNodesReady,transportServicesReady]).then(renderTransferGuide));
 $("#open-map").addEventListener("click",()=>runWithTravelLoading("map","全国マップを準備しています",()=>Promise.all([transportNodesReady,transportServicesReady]).then(renderTransportMapHome)));$("#open-national-weather-hero")?.addEventListener("click",()=>{weatherForecastOffset=0;renderNationalWeather();});$("#open-national-weather-name")?.addEventListener("click",()=>{weatherForecastOffset=0;renderNationalWeather();});
 $("#go-town").addEventListener("click",renderTownScreen);$("#open-mission").addEventListener("click",renderMissionPanel);
 $("#call-taxi").addEventListener("click",renderTaxiScreen);$("#open-rest").addEventListener("click",()=>renderRestScreen("station"));$("#open-pastime").addEventListener("click",()=>renderPastimeScreen("station"));
 $("#open-souvenir-collection").addEventListener("click",()=>renderSouvenirEncyclopedia(renderStationScreen));
 $("#planned-route-next")?.addEventListener("click",launchPlannedRouteLeg);
 $("#planned-route-cancel")?.addEventListener("click",()=>{demoGame.plannedRoute=null;saveCurrentTrip();renderStationScreen();});
 const retire=$("#score-retire");if(retire)retire.addEventListener("click",()=>{if(window.confirm("スコアアタックをリタイアしますか？\n現在のスコアと旅行記録は保存されます。"))finishScoreAttack("retired");});
 const flagRetire=$("#flag-retire");if(flagRetire)flagRetire.addEventListener("click",retireFlagChallenge);
}

function transferNodeLabel(node){
 return node.name+"（"+(node.prefecture||"")+(node.city?"・"+node.city:"")+"）";
}
// Stable min-heap: preserves the former stable Array.sort ordering for equal route labels.
function createTransferRouteQueue(){
 const heap=[];
 let sequence=0;
 const compare=(a,b)=>a.item.arrival-b.item.arrival||a.item.fare-b.item.fare||a.item.transfers-b.item.transfers||a.sequence-b.sequence;
 return {
  get length(){return heap.length;},
  push(item){
   const entry={item,sequence:sequence++};
   heap.push(entry);
   let index=heap.length-1;
   while(index>0){
    const parent=Math.floor((index-1)/2);
    if(compare(heap[parent],entry)<=0)break;
    heap[index]=heap[parent];index=parent;
   }
   heap[index]=entry;
  },
  pop(){
   if(!heap.length)return undefined;
   const first=heap[0],last=heap.pop();
   if(heap.length){
    let index=0;
    while(true){
     const left=index*2+1,right=left+1;
     if(left>=heap.length)break;
     let child=left;
     if(right<heap.length&&compare(heap[right],heap[left])<0)child=right;
     if(compare(last,heap[child])<=0)break;
     heap[index]=heap[child];index=child;
    }
    heap[index]=last;
   }
   return first.item;
  }
 };
}
function findTransferRoutes(originId,destinationId,allowedModes){
 const origin=transportNodes.find(node=>node.id===originId);
 if(!origin||origin.id===destinationId)return [];
 const allServices=getTimetableServices();
 const services=allServices.filter(service=>allowedModes.includes(serviceMode(service))&&serviceMode(service)!=="taxi");
 const queue=createTransferRouteQueue();
 const initial={nodeId:origin.id,arrival:demoGame.minutes,legs:[],fare:0,transfers:0,visited:[origin.id]};
 queue.push(initial);
 const labels=new Map([[origin.id,[initial]]]);
 const destinations=[];
 const dominates=(a,b)=>a.arrival<=b.arrival&&a.fare<=b.fare&&a.transfers<=b.transfers&&
  (a.arrival<b.arrival||a.fare<b.fare||a.transfers<b.transfers);
 while(queue.length){
  const current=queue.pop();
  // Skip candidates removed by a better label while they were waiting in the queue.
  if(!(labels.get(current.nodeId)||[]).includes(current))continue;
  if(current.nodeId===destinationId){
   const isDominated=destinations.some(item=>dominates(item,current)||(
    item.arrival===current.arrival&&item.fare===current.fare&&item.transfers===current.transfers
   ));
   if(!isDominated){
    const survivors=destinations.filter(item=>!dominates(current,item));
    survivors.push(current);
    destinations.splice(0,destinations.length,...survivors);
   }
   continue;
  }
  if(current.legs.length>=5)continue;
  const incomingLeg=current.legs[current.legs.length-1];
  const incomingService=incomingLeg?services.find(item=>item.id===incomingLeg.serviceId):null;
  const transferNode=transportNodes.find(node=>node.id===current.nodeId);
  services.forEach(service=>{
   const fromIndex=service.stops.indexOf(current.nodeId);
   if(fromIndex<0||fromIndex>=service.stops.length-1)return;
   const ready=current.arrival+(incomingLeg?getTransferBufferMinutes(transferNode,incomingService,service):0);
   const serviceDayEnd=getTransportServiceDisplayEnd(origin,allServices,service);
   const departure=getNextDeparture(service,fromIndex,ready,serviceDayEnd);
   if(!departure)return;
   // Respect the service's actual last reachable stop for this departure.
   const maxToIndex=getMaxServiceStopIndex(service,fromIndex,departure.scheduledDeparture);
   for(let toIndex=fromIndex+1;toIndex<=maxToIndex;toIndex++){
    const node=transportNodes.find(item=>item.id===service.stops[toIndex]);
    if(!node||current.visited.includes(node.id))continue;
    const estimate=travelEstimate(service,fromIndex,toIndex);
    const arrival=departure.departure+estimate.minutes;
    if(arrival>serviceDayEnd)break;
    const transfers=current.transfers+(current.legs.length?1:0);
    const leg={serviceId:service.id,fromId:current.nodeId,toId:node.id,fromIndex,toIndex,departure:departure.departure,waitMinutes:departure.waitMinutes,minutes:estimate.minutes,fare:estimate.fare,type:estimate.type||serviceMode(service)};
    const next={nodeId:node.id,arrival,legs:[...current.legs,leg],fare:current.fare+estimate.fare,transfers,visited:[...current.visited,node.id]};
    const nodeLabels=labels.get(node.id)||[];
    if(nodeLabels.some(item=>dominates(item,next)||(
     item.arrival===next.arrival&&item.fare===next.fare&&item.transfers===next.transfers
    )))continue;
    const survivors=nodeLabels.filter(item=>!dominates(next,item));
    if(survivors.length>=8){
     const pool=[...survivors,next];
     const minArrival=Math.min(...pool.map(item=>item.arrival)),maxArrival=Math.max(...pool.map(item=>item.arrival));
     const minFare=Math.min(...pool.map(item=>item.fare)),maxFare=Math.max(...pool.map(item=>item.fare));
     const minTransfers=Math.min(...pool.map(item=>item.transfers)),maxTransfers=Math.max(...pool.map(item=>item.transfers));
     const score=item=>(item.arrival-minArrival)/Math.max(1,maxArrival-minArrival)+(item.fare-minFare)/Math.max(1,maxFare-minFare)+(item.transfers-minTransfers)/Math.max(1,maxTransfers-minTransfers);
     const worst=pool.reduce((a,b)=>score(a)>=score(b)?a:b);
     if(worst===next)return;
     survivors.splice(survivors.indexOf(worst),1);
    }
    survivors.push(next);
    labels.set(node.id,survivors);
    queue.push(next);
   }
  });
 }
 const ranked=[...destinations].sort((a,b)=>a.arrival-b.arrival||a.fare-b.fare||a.transfers-b.transfers);
 if(ranked.length<=8)return ranked;
 const chosen=[];
 const add=route=>{if(route&&!chosen.includes(route)&&chosen.length<8)chosen.push(route);};
 [...ranked].sort((a,b)=>a.arrival-b.arrival).slice(0,3).forEach(add);
 [...ranked].sort((a,b)=>a.fare-b.fare||a.arrival-b.arrival).slice(0,3).forEach(add);
 [...ranked].sort((a,b)=>a.transfers-b.transfers||a.arrival-b.arrival).slice(0,2).forEach(add);
 ranked.forEach(add);
 return chosen;
}
function renderTransferGuide(options={}){
 if(state.mode==="flag"){renderStationScreen();return;}
 const current=getCurrentNode();
 const modeOptions=[["rail","在来線"],["shinkansen","新幹線"],["bus","バス"],["ferry","フェリー"],["flight","飛行機"]];
 const hubs=transportNodes.filter(node=>["station","destination","airport","port"].includes(node.type)).sort((a,b)=>(a.prefecture||"").localeCompare(b.prefecture||"","ja")||a.name.localeCompare(b.name,"ja"));
 const initialModes=Array.isArray(options.allowedModes)?options.allowedModes:modeOptions.map(([value])=>value);
 const modeFields=modeOptions.map(([value,label])=>'<label class="transfer-mode-option"><input type="checkbox" name="transfer-mode" value="'+value+'" '+(initialModes.includes(value)?"checked":"")+'><span>'+label+'</span></label>').join("");
 const field=(id,label,placeholder)=>'<div class="transfer-field transfer-search-field"><label for="'+id+'">'+label+'</label><input id="'+id+'" type="search" autocomplete="off" placeholder="'+placeholder+'"><div class="transfer-suggestions" id="'+id+'-suggestions" hidden></div><small class="transfer-selected" id="'+id+'-selected"></small></div>';
 renderGameFrame("乗換案内",'<div class="game-panel transfer-search-panel"><p class="muted">駅・港・空港・観光拠点を名前や都道府県から検索できます。</p>'+field("transfer-origin-search","出発地","出発地を検索（駅名・都道府県など）")+field("transfer-destination-search","目的地","目的地を検索（駅名・都道府県など）")+'<fieldset class="transfer-mode-filter"><legend>使用する交通機関</legend><div class="transfer-mode-options">'+modeFields+'</div></fieldset><button class="game-main-button" id="transfer-search" disabled>経路を検索</button><p class="muted transfer-note">検索結果はゲーム内の簡易ダイヤに基づく推定です。実際の運行時刻・運賃とは異なります。</p></div><div id="transfer-results"></div>',"拠点に戻る",renderStationScreen);
 let originId=options.originId||current?.id||"",destinationId=options.destinationId||"";
 const originInput=$("#transfer-origin-search"),destinationInput=$("#transfer-destination-search"),search=$("#transfer-search");
 const originSelected=$("#transfer-origin-search-selected"),destinationSelected=$("#transfer-destination-search-selected");
 const results=$("#transfer-results");
 const label=node=>transferNodeLabel(node);
 const updateButton=()=>{search.disabled=!originId||!destinationId||originId===destinationId;};
 const selectNode=(kind,node)=>{
  if(kind==="origin"){originId=node.id;originInput.value=label(node);originSelected.textContent="出発地："+label(node);$("#transfer-origin-search-suggestions").hidden=true;}
  else{destinationId=node.id;destinationInput.value=label(node);destinationSelected.textContent="目的地："+label(node);$("#transfer-destination-search-suggestions").hidden=true;}
  updateButton();
 };
 const initialOrigin=transportNodes.find(node=>node.id===originId)||current;
 const initialDestination=transportNodes.find(node=>node.id===destinationId);
 if(initialOrigin)selectNode("origin",initialOrigin);
 if(initialDestination)selectNode("destination",initialDestination);
 const bindSearch=(kind,input)=>{
  const box=$("#"+input.id+"-suggestions");
  input.addEventListener("input",()=>{
   if(kind==="origin")originId="";else destinationId="";
   $("#"+input.id+"-selected").textContent="";
   const q=input.value.trim().toLocaleLowerCase("ja");
   const matches=hubs.filter(node=>!q||(node.name+" "+(node.prefecture||"")+" "+(node.city||"")+" "+label(node)).toLocaleLowerCase("ja").includes(q)).slice(0,30);
   box.innerHTML=matches.map(node=>'<button type="button" class="transfer-suggestion" data-node-id="'+escapeGameText(node.id)+'"><strong>'+escapeGameText(node.name)+'</strong><small>'+escapeGameText((node.prefecture||"")+(node.city?"・"+node.city:"")+" · "+({station:"駅",port:"港",airport:"空港",destination:"観光拠点"}[node.type]||""))+'</small></button>').join("");
   box.hidden=!matches.length;
   box.querySelectorAll("[data-node-id]").forEach(button=>button.addEventListener("click",()=>{
    const node=hubs.find(item=>item.id===button.dataset.nodeId);if(node)selectNode(kind,node);
   }));
   updateButton();
  });
  input.addEventListener("focus",()=>{if(!input.value)input.dispatchEvent(new Event("input"));});
 };
 bindSearch("origin",originInput);bindSearch("destination",destinationInput);
 search.addEventListener("click",()=>{
  const origin=transportNodes.find(node=>node.id===originId),destination=transportNodes.find(node=>node.id===destinationId);
  if(!origin||!destination||origin.id===destination.id)return;
  const allowedModes=[...document.querySelectorAll('input[name="transfer-mode"]:checked')].map(input=>input.value);
  if(!allowedModes.length){results.innerHTML='<div class="game-panel transfer-unavailable"><p>交通機関を1種類以上選択してください。</p></div>';return;}
  search.disabled=true;search.textContent="検索中…";
  const routes=findTransferRoutes(origin.id,destination.id,allowedModes);
  search.disabled=false;search.textContent="経路を検索";
  if(!routes.length){
   results.innerHTML='<div class="game-panel transfer-unavailable"><h2>本日中に到達できる経路が見つかりません</h2><p>'+escapeGameText(origin.name)+'から'+escapeGameText(destination.name)+'へ、選択した交通機関で本日中に到達できる経路がありません。</p><p class="muted">交通機関の選択を増やすか、翌日になってから再検索してください。翌日の始発便は検索結果に含めていません。</p></div>';return;
  }
  let sortMode=options.sortMode||"fast";
  const routeRows=routes.map((route,index)=>{
   const totalMinutes=route.arrival-demoGame.minutes;
   const fastest=routes.reduce((best,item)=>Math.min(best,item.arrival),Infinity)===route.arrival;
   const cheapest=routes.reduce((best,item)=>Math.min(best,item.fare),Infinity)===route.fare;
   const labels=[fastest?"最速":"",cheapest?"最安":"",route.transfers===0?"乗換なし":""].filter(Boolean);
   return '<article class="transfer-route-card" data-route-card="'+index+'"><div class="transfer-route-card-head"><div><span class="transfer-route-number">経路 '+(index+1)+'</span><div class="transfer-route-tags">'+labels.map(x=>'<span>'+x+'</span>').join("")+'</div></div><strong>¥'+route.fare.toLocaleString("ja-JP")+'</strong></div><div class="transfer-route-stats"><div><small>到着予定</small><b>'+formatClock(route.arrival)+'</b></div><div><small>所要時間</small><b>'+Math.floor(totalMinutes/60)+'時間'+(totalMinutes%60)+'分</b></div><div><small>乗換</small><b>'+route.transfers+'回</b></div></div><p class="transfer-route-modes">'+route.legs.map(leg=>serviceModeLabel(leg.type)).filter((type,i,array)=>i===0||type!==array[i-1]).join(" → ")+'</p><button class="game-outline-button" data-transfer-detail="'+index+'">この経路の詳細を確認</button></article>';
  }).join("");
  results.innerHTML='<section class="transfer-results-section"><div class="transfer-results-heading"><h2>検索結果</h2><span>'+routes.length+'経路</span></div><label class="transfer-sort-field">並び替え<select id="transfer-sort"><option value="fast">速い順</option><option value="cheap">安い順</option><option value="few">乗換回数が少ない順</option></select></label><div class="transfer-route-list">'+routeRows+'</div><p class="muted transfer-note">表示順を切り替えて比較できます。経路は最大8件まで表示します。</p></section>';
  const list=$("#transfer-results .transfer-route-list"),sortSelect=$("#transfer-sort");
  const sortCards=()=>{
   [...routes.keys()].sort((a,b)=>{const x=routes[a],y=routes[b];if(sortMode==="cheap")return x.fare-y.fare||x.arrival-y.arrival||x.transfers-y.transfers;if(sortMode==="few")return x.transfers-y.transfers||x.arrival-y.arrival||x.fare-y.fare;return x.arrival-y.arrival||x.fare-y.fare||x.transfers-y.transfers;}).forEach(index=>list.appendChild(list.querySelector('[data-route-card="'+index+'"]')));
  };
  sortSelect.addEventListener("change",()=>{sortMode=sortSelect.value;sortCards();});
  sortSelect.value=sortMode;
  sortCards();
  results.querySelectorAll("[data-transfer-detail]").forEach(button=>button.addEventListener("click",()=>{
   const route=routes[Number(button.dataset.transferDetail)];if(!route)return;
   const legs=route.legs,arrival=route.arrival,totalMinutes=arrival-demoGame.minutes;
   const rows=legs.map((leg,index)=>{
    const service=getTimetableServices().find(item=>item.id===leg.serviceId),from=transportNodes.find(node=>node.id===leg.fromId),to=transportNodes.find(node=>node.id===leg.toId),line=transportRoutes.find(item=>item.id===service?.routeId);
    return '<div class="transfer-leg"><div class="transfer-leg-index">'+(index+1)+'</div><div class="transfer-leg-content"><strong>'+escapeGameText(from?.name||"")+' → '+escapeGameText(to?.name||"")+'</strong><span>'+formatClock(leg.departure)+' 発 → '+formatClock(leg.departure+leg.minutes)+' 着</span><small>'+escapeGameText(service?.name||serviceModeLabel(leg.type))+' · '+escapeGameText(line?.name||serviceModeLabel(leg.type))+'</small>'+(leg.waitMinutes>0?'<small>発車待ち '+leg.waitMinutes+'分</small>':"")+'</div><b>¥'+leg.fare.toLocaleString("ja-JP")+'</b></div>';
   }).join("");
   const detail='<div class="game-panel"><span class="mission-tag">ROUTE DETAILS</span><h2>'+escapeGameText(origin.name)+' → '+escapeGameText(destination.name)+'</h2><p>出発：'+gameDateLabel()+' '+gameTime()+'</p><p>到着予定：'+formatClock(arrival)+'</p><p>所要時間：約'+Math.floor(totalMinutes/60)+'時間'+(totalMinutes%60)+'分 ／ 乗換 '+route.transfers+'回</p><p>運賃合計：<strong>¥'+route.fare.toLocaleString("ja-JP")+'</strong></p><div class="transfer-legs">'+rows+'</div><p class="muted">乗車後も各区間ごとに通常の移動確認を行います。乗換時には次の便を再確認します。</p><button class="game-main-button" id="transfer-start" '+(demoGame.money<route.fare?'disabled':'')+'>この経路で移動を開始</button>'+(demoGame.money<route.fare?'<p class="muted">全区間の運賃合計に対して所持金が不足しています。</p>':"")+'</div>';
   renderGameFrame("乗換経路の確認",detail,"検索結果へ戻る",()=>renderTransferGuide({originId:origin.id,destinationId:destination.id,allowedModes,sortMode,autoSearch:true}));
   $("#transfer-start")?.addEventListener("click",()=>{
    // 出発地を変更していた場合は、経路の開始時点でその拠点を現在地にする。
    if(getCurrentNode()?.id!==origin.id){
     demoGame.station={id:origin.id,name:origin.name,prefecture:origin.prefecture,city:origin.city||origin.name,region:origin.region||"",type:origin.type==="station"?"駅":origin.type==="airport"?"空港":origin.type==="destination"?"観光拠点":"港",lines:origin.lines||[],walkAreas:origin.walkAreas||[],nearbyPlaces:origin.nearbyPlaces||[],spots:origin.spots||[]};
    }
    demoGame.plannedRoute={originId:origin.id,destinationId:destination.id,legs:legs.map(({serviceId,fromId,toId})=>({serviceId,fromId,toId})),currentLeg:0};
    saveCurrentTrip();launchPlannedRouteLeg();
   });
  }));
 });
 if(options.autoSearch&&originId&&destinationId)search.click();
}
function renderPlannedRoutePanel(){
 const plan=demoGame?.plannedRoute;
 if(!plan||!Array.isArray(plan.legs)||plan.currentLeg>=plan.legs.length)return "";
 const leg=plan.legs[plan.currentLeg],from=transportNodes.find(node=>node.id===leg.fromId),to=transportNodes.find(node=>node.id===leg.toId);
 return '<section class="game-panel planned-route-panel"><span class="mission-tag">PLANNED ROUTE</span><h2>目的地：'+escapeGameText(transportNodes.find(node=>node.id===plan.destinationId)?.name||"目的地")+'</h2><p>次の区間：'+escapeGameText(from?.name||"")+' → '+escapeGameText(to?.name||"")+'</p><p class="muted">区間 '+(plan.currentLeg+1)+' / '+plan.legs.length+'</p><button class="game-main-button" id="planned-route-next">次の交通機関を確認</button><button class="game-outline-button" id="planned-route-cancel">経路案内を終了</button></section>';
}
function launchPlannedRouteLeg(){
 const plan=demoGame?.plannedRoute;
 if(!plan||!plan.legs||plan.currentLeg>=plan.legs.length){demoGame.plannedRoute=null;renderStationScreen();return;}
 const leg=plan.legs[plan.currentLeg],service=getTimetableServices().find(item=>item.id===leg.serviceId);
 const fromIndex=service?.stops.indexOf(getCurrentNode()?.id)??-1,toIndex=service?.stops.indexOf(leg.toId)??-1;
 if(!service||fromIndex<0||toIndex<=fromIndex){renderGameFrame("乗換案内",'<div class="game-panel"><p>次の区間を現在地から利用できません。経路を再検索してください。</p></div>',"拠点に戻る",renderStationScreen);return;}
 if(["rail","shinkansen"].includes(serviceMode(service))&&isTrainServiceClosedToday(getCurrentNode(),getTimetableServices())){renderStationScreen();return;}
 const allServices=getTimetableServices(),serviceDayEnd=getTransportServiceDisplayEnd(getCurrentNode(),allServices,service);
 const previousLeg=plan.legs[plan.currentLeg-1];
 const previousService=previousLeg?getTimetableServices().find(item=>item.id===previousLeg.serviceId):null;
 const transferNode=getCurrentNode();
 const readyTime=demoGame.minutes+(previousLeg?getTransferBufferMinutes(transferNode,previousService,service):0);
 const departure=getNextDeparture(service,fromIndex,readyTime,serviceDayEnd);
 if(!departure){const endMessage=["rail","shinkansen"].includes(serviceMode(service))?"本日の電車は終了しました。":"本日の便は終了しました。";renderGameFrame("乗換案内",'<div class="game-panel"><p>'+endMessage+'</p></div>',"拠点に戻る",renderStationScreen);return;} const estimate=travelEstimate(service,fromIndex,toIndex);
 confirmJourney({service,destination:transportNodes.find(node=>node.id===leg.toId),fromIndex,toIndex,...estimate,departure:departure.departure,waitMinutes:departure.waitMinutes,interval:serviceIntervalMinutes(service,fromIndex)});
}

function renderTaxiScreen() {
 const current=getCurrentNode();
 const targets=transportNodes.filter(n=>n.id!==current?.id&&["station","destination","airport","port"].includes(n.type)&&Number.isFinite(n.lat)&&Number.isFinite(n.lon)&&current&&Number.isFinite(current.lat)&&Number.isFinite(current.lon)&&distanceKm(current,n)<=50)
  .map(node=>{const km=distanceKm(current,node),fare=Math.min(7500,Math.round((800+km*134)/100)*100),minutes=Math.max(5,Math.round(km/0.75+5));return {node,km,fare,minutes};}).sort((a,b)=>a.km-b.km);
 const cards=targets.map((x,i)=>'<article class="route-card taxi-destination-card"><div class="route-card-head"><div><span class="route-type">'+(x.node.type==="station"?"駅":x.node.type==="destination"?"観光拠点":x.node.type==="airport"?"空港":"港")+'</span><h2>'+escapeGameText(x.node.name)+'</h2><p>'+escapeGameText(x.node.prefecture)+' · '+escapeGameText(x.node.city)+'</p></div><div class="next-time"><strong>¥'+x.fare.toLocaleString("ja-JP")+'</strong><span>タクシー料金</span></div></div><div class="route-meta"><span>距離 約'+x.km.toFixed(1)+'km</span><span>所要 約'+x.minutes+'分</span></div><button class="game-main-button" data-taxi-target="'+i+'" '+(demoGame.money<x.fare?"disabled":"")+'>'+(demoGame.money<x.fare?"所持金不足":"ここまで乗車する")+'</button></article>').join("");
 renderGameFrame("タクシーを呼ぶ",'<div class="game-panel"><p>現在地：<strong>'+escapeGameText(current?.name||demoGame.station.name)+'</strong></p><p>半径50km以内の駅・観光拠点・空港・港まで、時間帯を問わず利用できます。</p><p class="muted">料金は距離に応じて変動し、最大7,500円です。配車待ち時間はありません。</p></div>'+(cards?'<div class="route-list">'+cards+'</div>':'<div class="game-panel"><p>50km圏内に利用できる拠点がありません。</p></div>'));
 document.querySelectorAll("[data-taxi-target]").forEach(button=>button.addEventListener("click",()=>{
  const item=targets[Number(button.dataset.taxiTarget)];if(!item||demoGame.money<item.fare)return;
  beginTravelAnimation({from:current.name,to:item.node.name,mode:"taxi",minutes:item.minutes,detail:"距離 約"+item.km.toFixed(1)+"km"},()=>{
    demoGame.money-=item.fare;
    if(state.mode==="flag")demoGame.flagTransportCost=(demoGame.flagTransportCost||0)+item.fare;
    advanceGame(item.minutes,{travelMinutes:item.minutes,distanceKm:item.km});
    const n=item.node;demoGame.station={id:n.id,name:n.name,prefecture:n.prefecture,city:n.city,region:n.region,type:n.type==="station"?"駅":n.type==="airport"?"空港":n.type==="destination"?"観光拠点":"港",lines:n.lines||[],walkAreas:n.walkAreas||[],nearbyPlaces:n.nearbyPlaces||[],spots:n.spots||[]};
    recordTravelLog("taxi",{fromNodeId:current.id,fromName:current.name,toNodeId:n.id,toName:n.name,mode:"taxi",fare:item.fare,distanceKm:item.km,rideMinutes:item.minutes,elapsedMinutes:item.minutes});
    checkStampRallyArrival(n.id);
    const clearedMissions=recordScoreStationVisit(n);
    demoGame.lastTaxi={from:current.name,to:n.name,km:item.km,fare:item.fare,minutes:item.minutes};saveCurrentTrip();
    if(clearedMissions.length)showScoreMissionClear(clearedMissions,renderStationScreen);else renderStationScreen();
  });
 }));
}

function renderPastimeScreen(origin="station") {
  const returnToTown=origin==="town";
  const options=Array.from({length:36},(_,index)=>(index+1)*5);
  const selectOptions=options.map(minutes=>'<option value="'+minutes+'"'+(minutes===30?' selected':'')+'>'+minutes+'分</option>').join("");
  const returnLabel=returnToTown?"街に戻る":"駅に戻る";
  const returnScreen=returnToTown?renderTownScreen:renderStationScreen;
  showSubScreen('<div class="game-topbar"><div><span class="game-eyebrow">FREE TIME</span><h1>暇つぶし</h1></div><div class="game-clock">'+gameDateLabel()+' '+gameTime()+'</div></div><div class="game-panel pastime-panel"><h2>街並み散策</h2><p>街並みを眺めたり、周辺をゆっくり歩いたりして時間を過ごします。</p><p class="muted">5分単位で時間を選べます。時間経過に応じて体力を消耗します。</p><p class="muted">観光地への訪問やスコア加算にはなりません。</p><label class="pastime-duration-label" for="pastime-duration">過ごす時間</label><select class="pastime-duration-select" id="pastime-duration">'+selectOptions+'</select><button class="game-main-button" id="pastime-start">暇つぶしを始める</button></div><button class="game-quiet-button" id="pastime-back">'+returnLabel+'</button>');
  $("#pastime-back").addEventListener("click",returnScreen);
  $("#pastime-start").addEventListener("click",()=>{
    const minutes=Number($("#pastime-duration")?.value);
    if(!Number.isInteger(minutes)||minutes<5||minutes>180||minutes%5!==0)return;
    advanceGame(minutes);
    if(demoGame.gameOver)return;
    demoGame.lastPastime={name:"街並み散策",minutes};
    saveCurrentTrip();
    renderGameFrame("暇つぶし完了",'<div class="game-panel pastime-result"><h2>街並み散策</h2><p>街並み散策で <strong>'+minutes+'分間</strong>過ごしました。</p><p>現在時刻：'+gameDateLabel()+' '+gameTime()+'</p>'+renderStatusBar()+'</div>',returnLabel,returnScreen);
  });
}

function renderRestScreen(origin="station") {
  const isTown=origin==="town";
  const placeLabel=isTown?"街の休憩スポット":"駅の休憩スペース";
  const freeHours=isTown?{open:8*60,close:21*60,label:"08:00〜21:00"}:{open:6*60,close:23*60,label:"06:00〜23:00"};
  const loungeHours={open:9*60,close:22*60,label:"09:00〜22:00"};
  const options=[
    {name:"ひと休み",place:placeLabel,time:30,recovery:8,cost:0,hours:freeHours,description:"短時間の休憩。体力を少し回復します。"},
    {name:"ゆっくり休む",place:placeLabel,time:60,recovery:16,cost:0,hours:freeHours,description:"1時間かけて体力を回復します。"},
    {name:"しっかり休む",place:placeLabel,time:120,recovery:28,cost:0,hours:freeHours,description:"長めに休み、体力を回復します。"},
    {name:"休憩ラウンジ",place:"有料休憩スペース",time:30,recovery:24,cost:1200,hours:loungeHours,description:"設備の整った場所で効率よく体力を回復します。"},
    {name:"ラウンジでゆっくり",place:"有料休憩スペース",time:60,recovery:42,cost:2000,hours:loungeHours,description:"落ち着いた空間で、より多くの体力を回復します。"}
  ];
  const cards=options.map((option,index)=>{
    const canPay=demoGame.money>=option.cost;
    const now=demoGame.minutes%1440;
    const canStart=now>=option.hours.open&&now+option.time<=option.hours.close;
    const status=canStart?"この休憩を選ぶ":now<option.hours.open?"営業開始前":"受付終了";
    return '<article class="route-card rest-option"><div class="route-card-head"><div><span class="route-type">'+escapeGameText(option.place)+'</span><h2>'+escapeGameText(option.name)+'</h2><p>'+escapeGameText(option.description)+'</p><small class="muted">営業時間 '+option.hours.label+'</small></div><div class="next-time"><strong>+'+option.recovery+'</strong><span>体力回復</span></div></div><div class="route-meta"><span>'+option.time+'分</span><span>'+(option.cost?'¥'+option.cost.toLocaleString("ja-JP"):"無料")+'</span></div><button class="game-main-button" data-rest="'+index+'" '+(canPay&&canStart?'':'disabled')+'>'+(canPay?status:'所持金不足')+'</button></article>';
  }).join("");
  renderGameFrame("休憩",'<div class="game-panel"><p>現在の体力：<strong>'+demoGame.stamina+'/'+getStaminaMax()+'</strong></p><p class="muted">休憩中も時間経過による疲労が発生します。営業時間内に終了する休憩を選択してください。</p></div><div class="route-list rest-list">'+cards+'</div>',isTown?"街に戻る":"駅に戻る",isTown?renderTownScreen:renderStationScreen);
  document.querySelectorAll("[data-rest]").forEach(button=>button.addEventListener("click",()=>{
    const option=options[Number(button.dataset.rest)];
    const now=demoGame.minutes%1440;
    if(!option||demoGame.money<option.cost||now<option.hours.open||now+option.time>option.hours.close)return;
    demoGame.money-=option.cost;
    if(option.cost>0)playGameEffect("settlement");
    advanceGame(option.time,{staminaRecoveryMinutes:option.time});
    if(demoGame.gameOver)return;
    const before=demoGame.stamina;
    demoGame.stamina=Math.min(Math.max(100,before),demoGame.stamina+option.recovery);
    const recovered=demoGame.stamina-before;
    demoGame.lastRest={place:option.place,name:option.name,minutes:option.time,recovered,cost:option.cost};
    saveCurrentTrip();
    renderRestResult(option,recovered,isTown);
  }));
}
function renderRestResult(option,recovered,returnToTown) {
  renderGameFrame("休憩完了",'<div class="game-panel sleep-result"><h2>'+escapeGameText(option.name)+'</h2><p>休憩時間：'+option.time+'分</p><p>料金：'+(option.cost?'¥'+option.cost.toLocaleString("ja-JP"):"無料")+'</p><p>体力回復：<strong>+'+recovered+'</strong></p>'+renderStatusBar()+'<p>現在時刻：'+gameDateLabel()+' '+gameTime()+'</p></div>',returnToTown?"街に戻る":"駅に戻る",returnToTown?renderTownScreen:renderStationScreen);
}

function renderMissionPanel() {
  const visitedCount=(demoGame.visitedPlaces||[]).length,elapsedDays=Math.floor(demoGame.minutes/1440)+1;
  const modeLabel=modeNames()[state.mode]||"旅行",log=Array.isArray(demoGame.travelLog)?demoGame.travelLog:[];
  const transportCount=log.filter(item=>item.type==="transport"||item.type==="taxi").length;
  const mealCount=log.filter(item=>item.type==="meal").length,lodgingCount=log.filter(item=>item.type==="lodging").length;
  const totalDistance=log.reduce((sum,item)=>sum+(Number(item.distanceKm)||0),0);
  let purpose='<p>目的地・旅行日数の制限はありません。好きな場所へ自由に旅を続けられます。</p>';
  if(state.mode==="score")purpose='<p>制限時間内に観光地・目的地・ミッションを達成してスコアを伸ばそう。</p><p>現在のスコア：<strong>'+(demoGame.score||0).toLocaleString("ja-JP")+' pt</strong></p>';
  if(state.mode==="flag"){
    const flagElapsed=Math.max(0,demoGame.minutes-(Number(demoGame.flagStartedAtMinutes)||6*60));
    purpose='<p>設定された目的地をすべて訪問しよう。訪問する順番は自由です。目的地一覧と達成状況は拠点画面で確認できます。</p><p class="muted">経過時間：'+Math.floor(flagElapsed/60)+'時間'+(flagElapsed%60)+'分 ／ 交通費：¥'+(demoGame.flagTransportCost||0).toLocaleString("ja-JP")+'</p>';
  }
  const lastVisit=demoGame.lastVisitedPlace?'<p>直近の観光：<strong>'+escapeGameText(demoGame.lastVisitedPlace)+'</strong></p>':'<p class="muted">観光地への訪問記録はまだありません。</p>';
  const recent=log.slice(-5).reverse().map(item=>{
    const title=item.type==="transport"||item.type==="taxi"?item.fromName+" → "+item.toName:item.type==="attraction"?item.placeName:item.type==="meal"?item.restaurant+"："+item.dish:item.type==="lodging"?item.placeName:item.title||item.detail||"イベント";
    const tag=({transport:"交通",taxi:"タクシー",attraction:"観光",meal:"食事",lodging:"宿泊",event:"イベント"})[item.type]||"記録";
    return '<div class="travel-log-row"><span>'+escapeGameText(tag)+'</span><div><strong>'+escapeGameText(title||"")+'</strong><small>'+escapeGameText(item.date||"")+' '+escapeGameText(item.time||"")+'</small></div></div>';
  }).join("");
  const logPanel='<section class="travel-log-summary"><h3>旅の記録</h3><div class="travel-log-stats"><div><strong>'+transportCount+'</strong><span>移動</span></div><div><strong>'+mealCount+'</strong><span>食事</span></div><div><strong>'+lodgingCount+'</strong><span>宿泊</span></div><div><strong>'+totalDistance.toFixed(1)+'km</strong><span>移動距離</span></div></div>'+(recent?'<div class="travel-log-recent">'+recent+'</div>':'<p class="muted">旅の記録はまだありません。</p>')+'</section>';
  renderGameFrame("旅の記録",'<div class="game-panel mission-panel"><span class="mission-tag">'+escapeGameText(modeLabel)+'</span><h2>'+gameIcon("target",22)+' 旅の進行状況</h2>'+purpose+'<div class="travel-status"><div><span>旅行日数</span><strong>'+elapsedDays+'日目</strong></div><div><span>訪問した観光地</span><strong>'+visitedCount+'か所</strong></div><div><span>現在地</span><strong>'+escapeGameText(demoGame.station.name)+'</strong></div></div>'+lastVisit+logPanel+'<button class="game-main-button" id="mission-map">全国マップを見る</button></div>');
  $("#mission-map").addEventListener("click",renderNationMap);
}
function formatClock(total) { const h=Math.floor(total/60)%24,m=total%60; return String(h).padStart(2,"0")+":"+String(m).padStart(2,"0"); }
function escapeGameText(value) {
  const text=state.language==="en"?translateUiValue(String(value??"")):String(value??"");
  return text.replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
function isYearRoundAttraction(place) {
  if(!place||typeof place!=="object")return false;
  if(place.eventSchedule||place.seasonalOpeningLabel)return false;
  if(/季節|イベント|スキー場/.test(String(place.category||"")))return false;
  if(/花火|紅葉|桜まつり|海水浴|スキー場|流氷|イルミネーション|雪まつり|祭り|花見/.test(String(place.name||"")))return false;
  if(Array.isArray(place.availableMonths)&&place.availableMonths.length!==12)return false;
  if(Array.isArray(place.availableSeasons)&&place.availableSeasons.length!==4)return false;
  return true;
}
function isTownVisibleAttraction(place){
 if(!place||place.category!=="観光地")return false;
 const name=String(place.name||"");
 const isSkiArea=/スキー場/.test(name)||String(place.category||"")==="スキー場"||place.facilityType==="ski-resort";
 const isOnsen=!isSkiArea&&/温泉/.test(name)&&!/温泉公園/.test(name);
 return !isOnsen;
}
function getFlagRegion(prefecture,fallback="") {
  return regions.find(region=>region.prefectures.includes(prefecture))?.name||fallback||"その他";
}

function isMissionDestinationEligiblePlace(place){
 if(!place)return false;
 const category=String(place.category||"").trim();
 const facilityType=String(place.facilityType||"").trim().toLowerCase();
 const id=String(place.id||"").toLowerCase();
 const name=String(place.name||"");
 const blockedCategories=["飲食店","宿泊施設","宝くじ売り場","競馬場","食文化体験","ご当地グルメ","市場・食文化"];
 const blockedFacilityTypes=["lottery-counter","racecourse-visit","lodging","hotel","restaurant","food-experience"];
 if(blockedCategories.includes(category)||blockedFacilityTypes.includes(facilityType))return false;
 if(/^(facility-)?(lottery|racecourse|lodging|hotel|restaurant)(-|$)/.test(id))return false;
 if(/宝くじ|競馬場|ホテル|旅館|民宿|飲食店|レストラン|食堂|居酒屋|カフェ/.test(name))return false;
 return true;
}

function generateFlagTargets(startNode,flagType,count) {
  if(flagType!=="single"&&flagType!=="continuous")return [];
  const wanted=flagType==="single"?1:Math.max(3,Math.min(10,Number(count)||3));
  const candidates=[];
  const nodesById=new Map(transportNodes.map(node=>[node.id,node]));
  Object.values(placeDataByNodeId||{}).forEach(record=>{
    const node=nodesById.get(record.nodeId);
    if(!node||node.id===startNode.id||!Number.isFinite(node.lat)||!Number.isFinite(node.lon))return;
    (record.attractions||[]).filter(place=>isTownVisibleAttraction(place)&&place.missionEligible&&isYearRoundAttraction(place)&&isMissionDestinationEligiblePlace(place)).forEach(place=>{
      candidates.push({id:"visit:"+record.nodeId+":"+place.id,name:place.name,prefecture:node.prefecture,nodeId:node.id,nodeName:node.name,region:getFlagRegion(node.prefecture,node.region),lat:node.lat,lon:node.lon});
    });
  });
  if(flagType==="single"){
    const distant=candidates.filter(item=>distanceKm(startNode,item)>=100);
    const pool=distant.length?distant:candidates.filter(item=>distanceKm(startNode,item)>=50);
    if(!pool.length)return [];
    return [pool[Math.floor(Math.random()*pool.length)]];
  }
  const remaining=candidates.filter(item=>distanceKm(startNode,item)>=30),chosen=[],usedRegions=new Set();
  while(chosen.length<wanted&&remaining.length){
    const eligible=remaining.filter(item=>!usedRegions.has(item.region));
    if(!eligible.length)break;
    const weighted=eligible.map(item=>{
      const distance=distanceKm(startNode,item);
      // 近距離を優先しつつ、遠方の目的地も一定確率で残す。
      const weight=1/Math.pow(1+distance/100,1.25);
      return {item,weight};
    });
    const total=weighted.reduce((sum,entry)=>sum+entry.weight,0);
    let draw=Math.random()*total,selected=weighted[weighted.length-1].item;
    for(const entry of weighted){draw-=entry.weight;if(draw<=0){selected=entry.item;break;}}
    chosen.push(selected);
    usedRegions.add(selected.region);
    for(let i=remaining.length-1;i>=0;i--){
      if(remaining[i].region===selected.region)remaining.splice(i,1);
    }
  }
  return chosen;
}
function showDestinationArrivalNotice(notice,returnAction=renderTownScreen){
 if(!notice)return;
 const isFlag=notice.mode==="flag";
 const title=isFlag?"フラッグ達成！":"目的地到着！";
 const progress=isFlag?'<p class="destination-arrival-progress">達成 '+notice.completed+' / '+notice.total+' か所</p>':'<p class="destination-arrival-progress">獲得スコア <strong>+'+Number(notice.points||0).toLocaleString("ja-JP")+' pt</strong></p>';
 const next=isFlag?(notice.nextName?'<p>次の目的地：<strong>'+escapeGameText(notice.nextName)+'</strong>'+(notice.nextNodeName?'（'+escapeGameText(notice.nextNodeName)+'）':'')+'</p>':''):'<p>次の目的地を探して旅を続けよう。</p>';
 const body='<div class="game-panel score-result-panel destination-arrival-panel"><span class="mission-tag">'+(isFlag?'FLAG DESTINATION':'SCORE DESTINATION')+'</span><h2>'+title+'</h2><div class="destination-arrival-stamp" aria-hidden="true">'+(isFlag?'⚑':'★')+'</div><h3>'+escapeGameText(notice.name)+'</h3><p>'+escapeGameText(notice.prefecture||"")+'</p>'+progress+next+'<button class="game-main-button" id="destination-arrival-continue" type="button">旅を続ける</button></div>';
 renderGameFrame("目的地達成",body,"旅を続ける",returnAction);
 $("#destination-arrival-continue")?.addEventListener("click",returnAction);
}
function completeFlagVisit(place) {
  const targets=demoGame.flagTargets||[];
  if(!targets.some(target=>target.id===place.id))return;
  const completed=new Set(demoGame.flagCompletedTargets||[]);
  if(completed.has(place.id))return;
  completed.add(place.id);
  demoGame.flagCompletedTargets=Array.from(completed);
  demoGame.flagTargetIndex=demoGame.flagCompletedTargets.length;
  if(targets.length>0&&targets.every(target=>completed.has(target.id))){
    demoGame.flagCompleted=true;
    demoGame.flagFinishedMinutes=demoGame.minutes;
    demoGame.flagElapsedMinutes=Math.max(0,demoGame.flagFinishedMinutes-(Number(demoGame.flagStartedAtMinutes)||6*60));
    const completedRecord=saveCompletedTravelRecord({
      mode:"flag",modeLabel:"フラッグモード",flagType:state.settings.flagType,
      flagTargets:targets.map(target=>({id:target.id,name:target.name,prefecture:target.prefecture,nodeName:target.nodeName})),
      completedTargets:(demoGame.flagCompletedTargets||[]).slice(),
      transportCost:Number(demoGame.flagTransportCost)||0,
      elapsedMinutes:demoGame.flagElapsedMinutes
    });
    playGameClearSound();
    setTimeout(()=>{
      const elapsed=completedRecord.elapsedMinutes||0;
      renderGameFrame("フラッグチャレンジ達成",'<div class="game-panel score-result-panel"><span class="mission-tag">CHALLENGE CLEAR</span><h2>すべての目的地を制覇！</h2><p>訪問した目的地：'+targets.length+'か所</p><p>所要時間：約'+Math.floor(elapsed/60)+'時間'+(elapsed%60)+'分</p><p>交通費：¥'+(demoGame.flagTransportCost||0).toLocaleString("ja-JP")+'</p><p>この旅行は終了しました。保存データから再開することはできません。</p><button class="game-main-button" id="flag-result-home" type="button">タイトル画面へ</button></div>',"タイトル画面へ",goHome);
      $("#flag-result-home")?.addEventListener("click",goHome);
    },0);
    return null;
  }
  const completedTarget=targets.find(target=>target.id===place.id);
  const nextTarget=targets.find(target=>!completed.has(target.id));
  playMissionClearSound();
  return {mode:"flag",name:completedTarget?.name||place.name,prefecture:completedTarget?.prefecture||"",completed:completed.size,total:targets.length,nextName:nextTarget?.name||"",nextNodeName:nextTarget?.nodeName||""};
}

function distanceKm(a,b) {
  if(!a||!b||![a.lat,a.lon,b.lat,b.lon].every(Number.isFinite))return 20;
  const rad=value=>value*Math.PI/180;
  const dLat=rad(b.lat-a.lat),dLon=rad(b.lon-a.lon);
  const x=Math.sin(dLat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dLon/2)**2;
  return 6371*2*Math.atan2(Math.sqrt(x),Math.sqrt(1-x));
}
function serviceMode(service) {
  if(service.mode)return service.mode;
  const route=getTransportRouteById(service.routeId);
  return route?.type||"rail";
}
function getTransferBufferMinutes(node,incomingService,outgoingService) {
  let minutes=5;
  const lineCount=(node?.lines||[]).length;
  if(lineCount>=4)minutes=8;
  else if(lineCount>=2)minutes=6;
  const incomingMode=incomingService?serviceMode(incomingService):null;
  const outgoingMode=outgoingService?serviceMode(outgoingService):null;
  if(incomingMode&&outgoingMode&&incomingMode!==outgoingMode)minutes=Math.max(minutes,10);
  if(incomingMode==="shinkansen"||outgoingMode==="shinkansen")minutes=Math.max(minutes,8);
  return minutes;
}
function serviceModeLabel(type) {
  return ({rail:"在来線",shinkansen:"新幹線",bus:"バス",ferry:"船",flight:"飛行機",taxi:"タクシー",walk:"徒歩"})[type]||"交通機関";
}
function serviceKindLabel(kind,service=null) {
  if(service?.displayName)return service.displayName;
  if(kind==="shinkansen")return "新幹線";
  return ({bus:"路線バス",ferry:"フェリー",flight:"航空便",lcc:"LCC",taxi:"タクシー",walk:"徒歩連絡",local:"普通",rapid:"快速","new-rapid":"新快速","rapid-airport":"快速エアポート","limited-express":"特急","sleeper-express":"寝台特急"})[kind]||"列車";
}
function serviceSpeedMultiplier(service) {
  const type=serviceMode(service),name=String(service.displayName||service.name||"");
  if(type==="walk")return 0.08;
  if(type==="flight")return 14;
  if(type==="taxi")return 0.75;
  const route=transportRoutes.find(item=>item.id===service.routeId);
  const routeFactor=Number(route?.speedFactor)||1;
  // 道路・海上交通は停留所間の直線距離をそのまま速度換算せず、平均速度を控えめに見積もる。
  // 路線ごとの speedFactor が設定されている場合は、その補正を維持する。
  if(type==="bus")return 0.65*routeFactor;
  if(type==="ferry")return 0.55*routeFactor;
  if(type==="shinkansen"){
    const tier=String(service.shinkansenType||"");
    if(tier==="fast")return 4.25;
    if(tier==="semi-fast")return 3.75;
    if(tier==="all-stop"||tier==="short-turn")return 3.25;
    if(/のぞみ|みずほ|かがやき|はやぶさ/.test(name))return 4.25;
    if(/ひかり|さくら|やまびこ|とき|こまち|つばさ|はくたか/.test(name))return 3.75;
    if(/こだま|つばめ|なすの|たにがわ|あさま|つるぎ/.test(name))return 3.25;
    return 3.6;
  }
  if(service.kind==="sleeper-express")return 1.2*routeFactor;
  if(service.kind==="limited-express")return 1.6*routeFactor;
  if(service.kind==="new-rapid")return 1.4*routeFactor;
  if(["rapid","rapid-airport"].includes(service.kind))return 1.25*routeFactor;
  return (route?.speedClass==="local"?0.8:1)*routeFactor;
}
function travelEstimate(service,fromIndex,toIndex) {
  let km=0,sharedKm=0;
  const coupledGroup=String(service?.coupledGroup||"");
  const sharedFrom=(service.stops||[]).indexOf(String(service?.coupledFromStop||""));
  const sharedTo=(service.stops||[]).indexOf(String(service?.coupledToStop||""));
  const sharedMin=Math.min(sharedFrom,sharedTo),sharedMax=Math.max(sharedFrom,sharedTo);
  for(let i=fromIndex;i<toIndex;i++){
    const a=transportNodes.find(node=>node.id===service.stops[i]);
    const b=transportNodes.find(node=>node.id===service.stops[i+1]);
    const routeFactor=serviceMode(service)==="flight"?1:1.12;
    const legKm=distanceKm(a,b)*routeFactor;
    km+=legKm;
    if(coupledGroup&&sharedFrom>=0&&sharedTo>=0&&i>=sharedMin&&i<sharedMax)sharedKm+=legKm;
  }
  const type=serviceMode(service);
  const multiplier=serviceSpeedMultiplier(service);
  let sharedMultiplier=multiplier;
  if(coupledGroup&&sharedKm>0){
    const peers=transportServices.filter(item=>String(item.coupledGroup||"")===coupledGroup&&serviceDirection(item)===serviceDirection(service)&&String(item.coupledFromStop||"")===String(service.coupledFromStop||"")&&String(item.coupledToStop||"")===String(service.coupledToStop||""));
    const anchor=[service,...peers].sort((a,b)=>String(a.id).localeCompare(String(b.id),"ja"))[0];
    sharedMultiplier=serviceSpeedMultiplier(anchor);
  }
  const distanceMinutes=(km-sharedKm)/multiplier+sharedKm/sharedMultiplier;
  const terminalMinutes=type==="flight"?25:type==="ferry"?30:0;
  const legMinutes=Array.isArray(service.travelMinutesByLeg)?service.travelMinutesByLeg.slice(fromIndex,toIndex).reduce((sum,value)=>sum+(Number(value)||0),0):null;
  const stopoverMinutes=Array.isArray(service.stopoverMinutes)?service.stopoverMinutes.slice(fromIndex+1,toIndex).reduce((sum,value)=>sum+(Number(value)||0),0):0;
  const explicitMinutes=legMinutes!==null?legMinutes+stopoverMinutes:Number(service.travelMinutes);
  const speedBaseline=type==="shinkansen"?3.6:type==="rail"?1:multiplier;
  const minutes=Number.isFinite(explicitMinutes)&&explicitMinutes>0
    ?Math.max(1,Math.round(explicitMinutes*speedBaseline/multiplier))
    :Math.max(type==="flight"?45:10,Math.round(distanceMinutes+(toIndex-fromIndex)*3+terminalMinutes));
  const round10=value=>Math.round(value/10)*10;
  const round100=value=>Math.round(value/100)*100;
  const route=transportRoutes.find(item=>item.id===service.routeId);
  const routeText=[service.routeId,route?.name||"",...(route?.lines||[])].join(" ");
  const isLocalRail=type==="rail"&&(route?.speedClass==="local"||/只見|飯山|大糸|木次|五能|釧網|山田|大湊|津軽|芸備|因美|姫新|吉備|飯田|越美北|美祢|小海|久留里|烏山|ローカル|支線/i.test(routeText));
  let baseFare=0,surcharge=0,fare=0;
  let fareItems=[];
  if(type==="walk"){
    fare=0;baseFare=0;fareItems=[{label:"徒歩連絡",amount:0}];
  }else if(type==="bus"){
    const fixedBusFare=Number(service.fixedFare);
    fare=Number.isFinite(fixedBusFare)&&fixedBusFare>0?round10(fixedBusFare):Math.max(200,round10(km*12));
    baseFare=fare;
    fareItems=[{label:"バス運賃",amount:fare}];
  }else if(type==="rail"){
    baseFare=Math.max(200,round10(km*(isLocalRail?24:21)*(Number(route?.fareMultiplier)||1)));
    if(service.kind==="sleeper-express"){
      surcharge=12000;
      fare=baseFare+surcharge;
      fareItems=[{label:"乗車運賃",amount:baseFare},{label:"寝台料金",amount:surcharge}];
    }else if(service.kind==="limited-express"){
      surcharge=round100(1000+km*10);
      fare=baseFare+surcharge;
      fareItems=[{label:"乗車運賃",amount:baseFare},{label:"特急料金",amount:surcharge}];
    }else{
      fare=baseFare;
      fareItems=[{label:"乗車運賃",amount:baseFare}];
    }
  }else if(type==="shinkansen"){
    baseFare=Math.max(300,round10(km*22));
    const expressName=String(service.displayName||service.name||"");
    const tier=String(service.shinkansenType||"");
    const surchargeMultiplier=tier==="fast"?1.3:tier==="semi-fast"?1.1:(tier==="all-stop"||tier==="short-turn")?0.9:
      /のぞみ|みずほ|かがやき|はやぶさ/.test(expressName)?1.3:/ひかり|さくら|やまびこ|とき|こまち|つばさ|はくたか/.test(expressName)?1.1:0.9;
    surcharge=round100((1000+km*10)*surchargeMultiplier);
    fare=baseFare+surcharge;
    fareItems=[{label:"乗車運賃",amount:baseFare},{label:"新幹線特急料金",amount:surcharge}];
  }else if(type==="ferry"){
    const routeStops=(route?.stops||service.stops).map(id=>transportNodes.find(node=>node.id===id)).filter(Boolean);
    let routeKm=0;
    for(let i=1;i<routeStops.length;i++)routeKm+=distanceKm(routeStops[i-1],routeStops[i]);
    const longDistance=routeKm>=250;
    fare=longDistance?round100(4000+km*22):round100(1500+km*22);
    baseFare=fare;
    fareItems=[{label:longDistance?"長距離フェリー運賃":"短距離フェリー運賃",amount:fare}];
  }else if(type==="taxi"){
    fare=round100(900+km*85);
    baseFare=fare;
    fareItems=[{label:"タクシー運賃",amount:fare}];
  }else if(type==="flight"){
    const standardFare=round100(6000+km*21);
    const multiplierFare=Number(service.fareMultiplier)||1;
    fare=Math.min(service.kind==="lcc"?20000:30000,Math.max(service.kind==="lcc"?9000:15000,round100(standardFare*multiplierFare)));
    baseFare=fare;
    fareItems=[{label:service.kind==="lcc"?"LCC航空運賃":"航空運賃",amount:fare}];
  }else{
    fare=Math.max(200,round10(km*21));
    baseFare=fare;
    fareItems=[{label:"運賃",amount:fare}];
  }
  const passAdjustment=getPassFareAdjustment(service,fromIndex,toIndex,baseFare,surcharge);
  fare=passAdjustment.fare;
  if(passAdjustment.discount>0)fareItems=[{label:passAdjustment.label+"（乗車運賃適用）",amount:-passAdjustment.discount},...fareItems];
  return {km,minutes,fare,type,multiplier,baseFare,surcharge,fareItems,passDiscount:passAdjustment.discount};
}
function routeSectionSchedule(service,fromIndex=0) {
  const direction=serviceDirection(service),schedule=transportServicesData?.routeSchedules?.[String(service.routeId||service.id)+"_"+direction];
  const sections=Array.isArray(schedule?.sections)?schedule.sections:[];
  const route=transportRoutes.find(item=>item.id===service.routeId),routeStops=route?.stops||[];
  const currentId=service.stops?.[Math.max(0,Math.min(fromIndex,(service.stops||[]).length-1))];
  const nextId=service.stops?.[Math.max(0,Math.min(fromIndex+1,(service.stops||[]).length-1))];
  const currentIndex=routeStops.indexOf(currentId),nextIndex=routeStops.indexOf(nextId);
  const forward=nextIndex>currentIndex;
  return sections.filter(section=>{
    const a=routeStops.indexOf(section.from),b=routeStops.indexOf(section.to);
    if(currentIndex<0||nextIndex<0||a<0||b<0)return false;
    const low=Math.min(a,b),high=Math.max(a,b);
    return forward?(currentIndex>=low&&currentIndex<high):(currentIndex>low&&currentIndex<=high);
  }).sort((x,y)=>Math.abs(routeStops.indexOf(x.to)-routeStops.indexOf(x.from))-Math.abs(routeStops.indexOf(y.to)-routeStops.indexOf(y.from)))[0]||null;
}
function getTokyoRadialIntervalMinutes(service,fromIndex=0){
 if(serviceMode(service)!=="rail"||["limited-express","sleeper-express"].includes(service.kind))return 0;
 const tokyo=transportNodes.find(node=>node.id==="tokyo-sta");
 if(!tokyo)return 0;
 const route=transportRoutes.find(item=>item.id===service.routeId);
 const corridorStops=[...(service.stops||[]),...(route?.stops||[])];
 const connectedToTokyo=corridorStops.some(id=>{
  const node=transportNodes.find(item=>item.id===id);
  return node&&distanceKm(tokyo,node)<=100;
 });
 if(!connectedToTokyo)return 0;
 const stationId=service.stops?.[Math.min(Math.max(0,Number(fromIndex)||0),Math.max(0,(service.stops||[]).length-1))];
 const station=transportNodes.find(node=>node.id===stationId);
 if(!station)return 0;
 const km=distanceKm(tokyo,station);
 if(km<=25)return 10;
 if(km<=60)return 15;
 if(km<=120)return 30;
 if(km<=250)return 45;
 if(km<=400)return 60;
 if(km<=600)return 90;
 return 120;
}
function serviceIntervalMinutes(service,fromIndex=0) {
  const type=serviceMode(service);
  const applyRadial=value=>type==="rail"?Math.max(value,getTokyoRadialIntervalMinutes(service,fromIndex)):value;
  const section=routeSectionSchedule(service,fromIndex);
  const sectionByKind=Number(section?.intervalsByKind?.[service.kind]);
  const sectionByType=Number(section?.intervalsByType?.[service.shinkansenType]);
  const sectionConfigured=Number.isFinite(sectionByKind)&&sectionByKind>0?sectionByKind:
    Number.isFinite(sectionByType)&&sectionByType>0?sectionByType:Number(section?.baseIntervalMinutes);
  if(Number.isFinite(sectionConfigured)&&sectionConfigured>0)return applyRadial(sectionConfigured);
  // Explicit service headways are authoritative; rural fallback is only for missing data.
  if(Number.isFinite(Number(service.intervalMinutes))&&Number(service.intervalMinutes)>0)return applyRadial(Number(service.intervalMinutes));
  const routeInfo=transportRoutes.find(route=>route.id===(service.routeId||service.id));
  const routeStopIds=routeInfo?.stops?.length?routeInfo.stops:(service.stops||[]);
  const urbanRoute=routeStopIds.some(id=>{
    const node=getTransportNodeById(id)||transportNodes.find(item=>item.id===id);
    return /東京都|千代田区|中央区|港区|新宿区|渋谷区|豊島区|台東区|墨田区|江東区|品川区|目黒区|大田区|世田谷区|中野区|杉並区|北区|荒川区|板橋区|練馬区|足立区|葛飾区|江戸川区|横浜市|川崎市|さいたま市|千葉市|大阪市|京都市|神戸市|名古屋市|福岡市/.test(String(node?.city||""))||(["東京都","大阪府"].includes(node?.prefecture)&&(node?.lines||[]).length>=2);
  });
  if(type==="rail"&&service.kind==="local"&&routeInfo?.speedClass==="local"&&!urbanRoute)return 180;
  const stops=(service.stops||[]).map(id=>transportNodes.find(node=>node.id===id)).filter(Boolean);
  const routeName=transportRoutes.find(route=>route.id===service.routeId)?.name||"";
  const stationLines=(service.stops||[]).map(id=>transportNodes.find(node=>node.id===id)?.lines||[]).flat().join(" ");
  const text=[service.id,service.routeId,service.name,routeName,stationLines].join(" ");
  const station=stops[Math.min(Math.max(0,Number(fromIndex)||0),Math.max(0,stops.length-1))]||stops[0];
  const city=String(station?.city||"");
  const prefecture=String(station?.prefecture||"");
  const lineCount=(station?.lines||[]).length;
  const urban=/東京都|千代田区|中央区|港区|新宿区|渋谷区|豊島区|台東区|墨田区|江東区|品川区|目黒区|大田区|世田谷区|中野区|杉並区|北区|荒川区|板橋区|練馬区|足立区|葛飾区|江戸川区|横浜市|川崎市|さいたま市|千葉市|大阪市|京都市|神戸市|名古屋市|福岡市/.test(city)||(["東京都","大阪府"].includes(prefecture)&&lineCount>=2);
  const regionalCore=/札幌市|仙台市|新潟市|金沢市|富山市|長野市|静岡市|浜松市|岐阜市|岡山市|広島市|高松市|松山市|北九州市|熊本市|鹿児島市/.test(city);
  const junction=lineCount>=3;
  const ultraSparseRail=/只見線|飯山線|tadami|iiyama/i.test(text);
  const sparseRail=/只見|飯山|大糸|木次|五能|釧網|秘境|tadami|iiyama|ooito|kisuki|gonou|senmo/i.test(text);
  const localRail=/磐越西線|磐越東線|飯山線|只見線|大糸線|木次線|五能線|釧網本線|山田線|大湊線|津軽線|芸備線|因美線|姫新線|吉備線|飯田線|越美北線|美祢線|小海線|久留里線|烏山線/.test(text);
  if(type==="flight")return service.kind==="lcc"?(urban?180:300):(urban?120:240);
  if(type==="taxi")return 5;
  if(type==="lcc")return urban?180:300;
  if(type==="ferry"){
    const totalKm=stops.slice(1).reduce((sum,node,index)=>sum+distanceKm(stops[index],node),0);
    if(totalKm>=700)return 1440;
    if(totalKm>=250)return 720;
    return 360;
  }
  if(type==="bus"){
    if(stops.some(node=>node.type==="airport"||node.type==="port"))return urban?30:60;
    if(stops.some(node=>node.type==="destination")||/秘境|観光地|観光.*バス|アクセスバス/.test(text)){
      const remote=/宗谷|知床|襟裳|十和田|高千穂|奥入瀬|屋久島|利尻|石見銀山|soya|shiretoko|erimo|towada|takachiho|iwami-ginzan/i.test(text);
      return remote?120:60;
    }
    return urban?20:regionalCore?40:75;
  }
  if(type==="shinkansen"){
    if(service.kind==="shinkansen-local")return urban?20:regionalCore?30:45;
    return urban?10:regionalCore?20:30;
  }
  if(service.kind==="sleeper-express")return 1440;
  if(service.kind==="limited-express")return urban?30:regionalCore?45:60;
  if(["new-rapid","rapid","rapid-airport"].includes(service.kind))return urban?10:regionalCore?20:30;
  if(ultraSparseRail){
    const ruralStop=/只見町|只見駅|十日町市|飯山市/.test(city);
    if(/只見線|tadami/i.test(text))return applyRadial(ruralStop?240:180);
    return applyRadial(ruralStop?180:120);
  }
  if(sparseRail)return applyRadial(150);
  if(localRail)return applyRadial(regionalCore||junction?60:90);
  if(urban)return applyRadial(8);
  if(regionalCore)return applyRadial(30);
  if(junction)return applyRadial(45);
  if(/本線|幹線|東海道|山陽|東北|上越|信越|常磐|鹿児島|日豊|予讃|函館|千歳|中央|総武/.test(text))return applyRadial(45);
  return applyRadial(75);
}
function serviceDirection(service) {
  if(service.direction==="out"||service.direction==="down")return "out";
  if(service.direction==="back"||service.direction==="up")return "back";
  const first=service.stops?.[0]||"";
  const last=service.stops?.[service.stops.length-1]||"";
  return first.localeCompare(last,"ja")<=0?"out":"back";
}
function getRouteDirectionLabel(routeId,direction){
 const route=transportRoutes.find(item=>item.id===routeId);
 const configured=route?.directionLabels?.[direction];
 return configured||(direction==="back"?"上り":"下り");
}
function getServiceDirectionLabel(service){return getRouteDirectionLabel(service?.routeId,serviceDirection(service));}
function getRouteScheduleGroup(service) {
  const key=String(service.routeId||service.id)+"_"+serviceDirection(service);
  return transportServicesData?.routeSchedules?.[key]||null;
}
function routeBaseIntervalMinutes(service,fromIndex=0) {
  const direction=serviceDirection(service),schedule=getRouteScheduleGroup(service);
  const section=routeSectionSchedule(service,fromIndex);
  const sectionBase=Number(section?.intervalsByKind?.[service.kind]??section?.intervalsByType?.[service.shinkansenType]??section?.baseIntervalMinutes);
  if(Number.isFinite(sectionBase)&&sectionBase>0)return sectionBase;
  const configured=Number(schedule?.baseIntervalMinutes);
  if(Number.isFinite(configured)&&configured>0)return configured;
  const peers=transportServices.filter(item=>(item.routeId||item.id)===(service.routeId||service.id)&&serviceDirection(item)===direction&&serviceMode(item)===serviceMode(service));
  const intervals=peers.map(item=>Number(item.intervalMinutes)).filter(value=>Number.isFinite(value)&&value>0);
  return intervals.length?Math.min(...intervals):serviceIntervalMinutes(service,0);
}
function serviceOriginIntervalMinutes(service) {
  const configured=Number(service?.intervalMinutes);
  return Number.isFinite(configured)&&configured>0?configured:serviceIntervalMinutes(service,0);
}
function servicePatternPeers(service) {
  return transportServices.filter(item=>(item.routeId||item.id)===(service.routeId||service.id)&&serviceDirection(item)===serviceDirection(service)&&serviceMode(item)===serviceMode(service)&&(item.stops||[])[0]===(service.stops||[])[0]&&!(item.startOffsetMinutes!==undefined&&item.startOffsetMinutes!==null&&item.startOffsetMinutes!==""));
}
function serviceStartOffset(service) {
  const coupledGroup=String(service?.coupledGroup||"");
  const couplingStop=String(service?.coupledFromStop||"");
  if(coupledGroup&&couplingStop){
    const couplingEnd=String(service?.coupledToStop||"");
    // Match only services sharing the exact coupled section. This covers split/merge
    // branches such as NEX and Sunrise as well as Shinkansen coupling.
    const peers=transportServices.filter(item=>item.id!==service.id&&String(item.coupledGroup||"")===coupledGroup&&serviceDirection(item)===serviceDirection(service)&&String(item.coupledFromStop||"")===couplingStop&&String(item.coupledToStop||"")===couplingEnd&&(item.stops||[]).includes(couplingStop));
    if(peers.length){
      const anchor=[service,...peers].sort((a,b)=>String(a.id).localeCompare(String(b.id),"ja"))[0];
      const anchorIndex=(anchor.stops||[]).indexOf(couplingStop),serviceIndex=(service.stops||[]).indexOf(couplingStop);
      if(anchorIndex>=0&&serviceIndex>=0){
        const anchorOffset=Number(anchor.startOffsetMinutes)||0;
        return anchorOffset+travelEstimate(anchor,0,anchorIndex).minutes-travelEstimate(service,0,serviceIndex).minutes;
      }
    }
  }
  if(service.startOffsetMinutes!==undefined&&service.startOffsetMinutes!==null&&service.startOffsetMinutes!=="")return Number(service.startOffsetMinutes)||0;
  const peers=servicePatternPeers(service).slice().sort((a,b)=>String(a.id).localeCompare(String(b.id),"ja")),interval=serviceOriginIntervalMinutes(service),base=routeBaseIntervalMinutes(service);
  if(interval>base)return Math.max(0,interval-base);
  const frequent=peers.filter(item=>serviceIntervalMinutes(item,0)<=base),index=frequent.findIndex(item=>item.id===service.id);
  return frequent.length>1?Math.round(base*Math.max(0,index)/frequent.length):0;
}
function isRouteDepartureSlotTakenByLongerService(service,fromIndex,departure) {
  const base=routeBaseIntervalMinutes(service,fromIndex),peers=transportServices.filter(item=>(item.routeId||item.id)===(service.routeId||service.id)&&serviceDirection(item)===serviceDirection(service)&&serviceMode(item)===serviceMode(service)&&(item.stops||[])[0]===(service.stops||[])[0]);
  return peers.some(other=>{
    const otherInterval=serviceIntervalMinutes(other,Math.max(0,(other.stops||[]).indexOf(service.stops?.[fromIndex])));
    if(other.id===service.id||otherInterval<=base||otherInterval<=serviceIntervalMinutes(service,fromIndex))return false;
    const stopId=service.stops?.[fromIndex],otherFromIndex=(other.stops||[]).indexOf(stopId);
    if(otherFromIndex<0)return false;
    const otherOffset=(other.startOffsetMinutes!==undefined&&other.startOffsetMinutes!==null&&other.startOffsetMinutes!==""?Number(other.startOffsetMinutes)||0:otherInterval-base)+travelEstimate(other,0,otherFromIndex).minutes;
    const first=Math.floor(departure/1440)*1440+serviceStartMinute(other)+otherOffset,delta=departure-first;
    return delta>=0&&Math.abs(delta/otherInterval-Math.round(delta/otherInterval))<0.0001;
  });
}
function serviceStartMinute(service) {
 const configured=Number(service?.startMinute);
 if(Number.isFinite(configured)&&configured>=0)return Math.min(1439,Math.floor(configured));
 const type=serviceMode(service);if(type==="shinkansen")return 360;if(type==="bus")return 330;return 300;
}
function isOvernightFerryService(service){
 return serviceMode(service)==="ferry"&&service.overnight===true;
}
function serviceEndMinute(service,fromIndex=0) {
 const configured=Number(service?.endMinute);
 if(Number.isFinite(configured)&&configured>=0)return Math.min(1499,Math.floor(configured));
 const mode=serviceMode(service);
 if(mode==="flight")return 22*60;
 if(mode==="shinkansen")return 1440;
 // Overnight services may arrive after midnight, but their daily departure
 // generation must not spill into a second calendar day.
 if(service.kind==="sleeper-express")return 1439;
 if(mode==="ferry")return isOvernightFerryService(service)?1439:25*60-1;
 if(mode==="bus"){
   const route=transportRoutes.find(item=>item.id===service.routeId);
   const stops=(service.stops||[]).map(id=>transportNodes.find(n=>n.id===id)).filter(Boolean);
   const city=String(stops[0]?.city||""),prefecture=String(stops[0]?.prefecture||"");
   const text=[service.id,service.routeId,service.name,route?.name].join(" ");
   const urban=/東京都|千代田区|中央区|港区|新宿区|渋谷区|豊島区|台東区|墨田区|江東区|品川区|目黒区|大田区|世田谷区|中野区|杉並区|北区|荒川区|板橋区|練馬区|足立区|葛飾区|江戸川区|横浜市|川崎市|さいたま市|千葉市|大阪市|京都市|神戸市|名古屋市|福岡市/.test(city);
   if(/空港|airport/i.test(text))return 22*60;
   if(/港|port/i.test(text))return 21*60+30;
   if(/宗谷|知床|襟裳|十和田|高千穂|祖谷|尾瀬|白川郷|上高地|戸隠|新穂高|熊野|奥入瀬|蔵王|草津|銀山|大内宿|石見銀山|屋久島|利尻/i.test(text))return 18*60;
   if(/高速バス|高速/.test(text))return 22*60;
   if(urban||(["東京都","大阪府"].includes(prefecture)))return 22*60+30;
   return 20*60+30;
  }
  if(mode==="walk"||mode==="taxi")return 24*60;
  const route=transportRoutes.find(item=>item.id===service.routeId);
 const stops=(service.stops||[]).map(id=>transportNodes.find(n=>n.id===id)).filter(Boolean);
 const station=stops[Math.min(Math.max(0,fromIndex),Math.max(0,stops.length-1))]||stops[0];
 const city=String(station?.city||""),prefecture=String(station?.prefecture||"");
 const lineCount=(station?.lines||[]).length;
 const text=[service.id,service.routeId,service.name,route?.name].join(" ");
 const urbanCity=/東京都|千代田区|中央区|港区|新宿区|渋谷区|豊島区|台東区|墨田区|江東区|品川区|目黒区|大田区|世田谷区|中野区|杉並区|北区|荒川区|板橋区|練馬区|足立区|葛飾区|江戸川区|横浜市|川崎市|さいたま市|千葉市|大阪市|京都市|神戸市|名古屋市|福岡市/.test(city);
 const majorCity=/札幌市|仙台市|新潟市|長岡市|金沢市|富山市|長野市|静岡市|浜松市|岐阜市|岡山市|広島市|高松市|松山市|北九州市|熊本市|鹿児島市/.test(city);
 const localRoute=route?.speedClass==="local"||/只見|飯山|大糸|木次|五能|釧網|山田線|大湊線|津軽線|芸備線|因美線|姫新線|吉備線|秘境|tadami|iiyama|ooito|kisuki|gonou|senmo/i.test(text);
 const sparseRoute=/只見|飯山|大糸|木次|五能|釧網|山田線|大湊線|津軽線|秘境|tadami|iiyama|ooito|kisuki|gonou|senmo/i.test(text);
 if(urbanCity||(["東京都","大阪府"].includes(prefecture)&&lineCount>=2))return 1440;
 if(localRoute){
  if(sparseRoute)return 1290; // 21:30
  if(majorCity||lineCount>=2)return 1350; // 22:30
  return 1290; // 21:30
 }
 if(majorCity)return 1380; // 23:00
 return 1410; // 23:30
}
function getServiceSuspensionStopLimit(service,fromIndex,maxIndex,departure){
 const dayOffset=Math.floor(departure/1440)-Math.floor(demoGame.minutes/1440);
 const dateKey=addDateDays(gameDateKey(),dayOffset),disruption=getServiceDisruption(service,dateKey);
 if(disruption?.status!=="suspended")return maxIndex;
 const stops=service.stops||[];
 let affectedSegments=Array.isArray(disruption.affectedSegmentKeys)?disruption.affectedSegmentKeys:[];
 // Rail suspensions must be section-scoped. Older or shared disruption records
 // may lack segment keys; select one physical section instead of stopping the
 // entire long-distance service.
 if(!affectedSegments.length&&serviceMode(service)==="rail"){
  const path=getRailPhysicalPathForService(service);
  let candidates=path.slice(1).flatMap((id,index)=>{
   const left=getTransportNodeById(path[index]),right=getTransportNodeById(id);
   const targetRegion=disruption.affectedRegionKey||"";
   const matchesRegion=targetRegion&&((left&&getWeatherAreaForNode(left).key===targetRegion)||(right&&getWeatherAreaForNode(right).key===targetRegion));
   return !targetRegion||matchesRegion?[[path[index],id].sort().join("|")]:[];
  });
  if(!candidates.length)candidates=path.slice(1).map((id,index)=>[path[index],id].sort().join("|"));
  candidates.sort(); // Direction-independent ordering keeps the same physical section for both directions.
  if(candidates.length){
   const routeKey=String(disruption.routeId||service.routeId||service.id||"");
   const chosen=stableGameHash(dateKey+"|"+routeKey+"|fallback-suspension-section")%candidates.length;
   affectedSegments=[candidates[chosen]];
  }
 }
 // Non-rail cancellations remain service-wide; rail suspensions without a
 // resolvable physical section must not halt unrelated sections.
 if(!affectedSegments.length)return serviceMode(service)==="rail"?maxIndex:fromIndex;
 const affectedIndexes=new Set(getAffectedServiceSegmentIndexes(service,affectedSegments));
 for(let index=Math.max(0,fromIndex);index<stops.length-1&&index<maxIndex;index++){
  if(affectedIndexes.has(index))return Math.min(maxIndex,index);
 }
 return maxIndex;
}
function getServiceRunOriginDeparture(service,fromIndex,stopDeparture){
 const elapsed=fromIndex>0?travelEstimate(service,0,fromIndex).minutes:0;
 const stopover=Number(service.stopoverMinutes?.[fromIndex])||0;
 return stopDeparture-elapsed-stopover;
}
function getMaxServiceStopIndex(service,fromIndex,departure) {
 let max=fromIndex;
 const type=serviceMode(service);
 // Sleeper trains and designated overnight ferries may cross midnight.
 if(service.kind==="sleeper-express"||(type==="ferry"&&isOvernightFerryService(service))){
  max=service.stops.length-1;
  return getServiceSuspensionStopLimit(service,fromIndex,max,departure);
 }
 const originDeparture=getServiceRunOriginDeparture(service,fromIndex,departure);
 const operatingDayStart=Math.floor(originDeparture/1440)*1440;
 const deadline=operatingDayStart+serviceEndMinute(service,fromIndex);
 if(departure>deadline)return fromIndex;
 for(let i=fromIndex+1;i<service.stops.length;i++){
  if(departure+travelEstimate(service,fromIndex,i).minutes>deadline)break;
  max=i;
 }
 return getServiceSuspensionStopLimit(service,fromIndex,max,departure);
}
// 全国共通ダイヤグラム：各サービスの始発便を列車・便単位で生成し、全停車駅が同じ運行インスタンスを参照する。
const transportTimetableDayCache = new Map();
function validateTransportTimetableData() {
 const issues=[];
 const nodeIds=new Set(transportNodes.map(node=>node.id));
 const routeIds=new Set(transportRoutes.map(route=>route.id));
 const serviceIds=new Set();
 for(const service of transportServices){
  if(!service.id||serviceIds.has(service.id))issues.push("重複または未設定の運行ID: "+(service.id||"(empty)"));
  serviceIds.add(service.id);
  if(!routeIds.has(service.routeId))issues.push("路線未登録: "+service.id+" / "+service.routeId);
  if(!Array.isArray(service.stops)||service.stops.length<2)issues.push("停車駅不足: "+service.id);
  else for(const nodeId of service.stops)if(!nodeIds.has(nodeId))issues.push("駅未登録: "+service.id+" / "+nodeId);
  if(service.intervalMinutes!==undefined&&(!Number.isFinite(Number(service.intervalMinutes))||Number(service.intervalMinutes)<=0))issues.push("運転間隔不正: "+service.id);
  if(Array.isArray(service.departureTimes))for(const time of service.departureTimes)if(!/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(String(time)))issues.push("発車時刻形式不正: "+service.id+" / "+time);
 }
 if(issues.length)console.warn("ダイヤグラム基本データ検証で問題を検出しました",issues);
 return {serviceCount:transportServices.length,stationCount:transportNodes.length,routeCount:transportRoutes.length,issues};
}
function getTransportServiceRunsForDay(service,dayStart) {
 const cacheKey=String(service.id)+"|"+dayStart;
 if(transportTimetableDayCache.has(cacheKey))return transportTimetableDayCache.get(cacheKey);
 if(!service||!Array.isArray(service.stops)||service.stops.length<2){
  transportTimetableDayCache.set(cacheKey,[]);return [];
 }
 const operatingDays=Array.isArray(service.operatingDays)?service.operatingDays:[0,1,2,3,4,5,6];
 const dayOffset=Math.floor(dayStart/1440)-Math.floor(demoGame.minutes/1440);
 const weekday=new Date(currentGameDate().getTime()+dayOffset*86400000).getUTCDay();
 if(!operatingDays.includes(weekday)){transportTimetableDayCache.set(cacheKey,[]);return [];}
 const interval=serviceOriginIntervalMinutes(service),offset=serviceStartOffset(service);
 const endMinute=serviceEndMinute(service,0),last=Math.min(dayStart+endMinute,dayStart+2879);
 const explicit=Array.isArray(service.departureTimes)&&service.departureTimes.length>0;
 const starts=[];
 if(explicit){
  for(const clock of service.departureTimes){
   const parts=String(clock).split(":").map(Number);
   if(parts.length!==2||!parts.every(Number.isFinite))continue;
   const minute=parts[0]*60+parts[1];
   if(minute<0||minute>1440||minute>endMinute)continue;
   const departure=dayStart+minute+offset;
   const windows=Array.isArray(service.operatingTimeWindows)?service.operatingTimeWindows:[];
   const inWindow=!windows.length||windows.some(window=>departure-dayStart>=Number(window.start)&&departure-dayStart<=Number(window.end));
   if(departure<=last&&inWindow)starts.push(departure);
  }
 }else if(Number.isFinite(interval)&&interval>0&&last>=dayStart){
  const first=dayStart+serviceStartMinute(service)+offset;
  for(let departure=first;departure<=last;departure+=interval){
   const windows=Array.isArray(service.operatingTimeWindows)?service.operatingTimeWindows:[];
   if(!windows.length||windows.some(window=>departure-dayStart>=Number(window.start)&&departure-dayStart<=Number(window.end)))starts.push(departure);
  }
 }
 const uniqueStarts=[...new Set(starts)].sort((a,b)=>a-b);
 let runs=uniqueStarts.map(originDeparture=>({
  id:String(service.id)+"@"+originDeparture,
  service,
  originDeparture,
  stops:service.stops.map((nodeId,stopIndex)=>{
   const arrival=originDeparture+travelEstimate(service,0,stopIndex).minutes;
   const departure=arrival+(Number(service.stopoverMinutes?.[stopIndex])||0);
   return {nodeId,stopIndex,arrival,departure};
  })
 }));
 // Keep the base timetable independent from transient disruptions. Filtering here
 // permanently cached an empty run list when the first lookup happened during a
 // suspension, so services never reappeared after recovery. Apply disruption and
 // section limits dynamically in getNextDeparture/getMaxServiceStopIndex instead.
 transportTimetableDayCache.set(cacheKey,runs);
 return runs;
}
const localRouteDepartureSlotCache = new Map();
function isRuralLocalRailService(service){
 if(serviceMode(service)!=="rail"||service.kind!=="local")return false;
 const route=transportRoutes.find(item=>item.id===(service.routeId||service.id));
 if(route?.speedClass!=="local")return false;
 const stops=route.stops?.length?route.stops:(service.stops||[]);
 return !stops.some(id=>{
  const node=getTransportNodeById(id);
  return /東京都|千代田区|中央区|港区|新宿区|渋谷区|豊島区|台東区|墨田区|江東区|品川区|目黒区|大田区|世田谷区|中野区|杉並区|北区|荒川区|板橋区|練馬区|足立区|葛飾区|江戸川区|横浜市|川崎市|さいたま市|千葉市|大阪市|京都市|神戸市|名古屋市|福岡市/.test(String(node?.city||""))||(["東京都","大阪府"].includes(node?.prefecture)&&(node?.lines||[]).length>=2);
 });
}
function isLocalRouteDepartureAllowed(service,fromIndex,scheduledDeparture,actualDeparture){
 const routeId=service.routeId||service.id,direction=serviceDirection(service),stopId=service.stops?.[fromIndex];
 if(!stopId)return true;
 const dayStart=Math.floor(scheduledDeparture/1440)*1440;
 const dayOffset=Math.floor(dayStart/1440)-Math.floor(demoGame.minutes/1440);
 const dateKey=addDateDays(gameDateKey(),dayOffset),seed=ensureDisruptionSeed();
 const key=[dateKey,seed,routeId,direction,stopId,dayStart].join("|");
 let accepted=localRouteDepartureSlotCache.get(key);
 if(!accepted){
  const peers=transportServices.filter(item=>isRuralLocalRailService(item)&&(item.routeId||item.id)===routeId&&serviceDirection(item)===direction&&(item.stops||[]).includes(stopId));
  const intervals=peers.map(item=>serviceIntervalMinutes(item,Math.max(0,item.stops.indexOf(stopId)))).filter(value=>Number.isFinite(value)&&value>0);
  const minimumGap=Math.max(30,Math.min(240,intervals.length?Math.min(...intervals):180));
  const candidates=[];
  peers.forEach(peer=>{
   const index=peer.stops.indexOf(stopId);
   if(index<0||index>=peer.stops.length-1)return;
   const disruption=getServiceDisruption(peer,dateKey);
   getTransportServiceRunsForDay(peer,dayStart).forEach(run=>{
    const stop=run.stops[index];
    if(!stop||getMaxServiceStopIndex(peer,index,stop.departure)<=index)return;
    const delay=getRunDelayMinutes(disruption,index,peer,run.id,dateKey);
    candidates.push({serviceId:peer.id,scheduled:stop.departure,actual:stop.departure+delay});
   });
  });
  candidates.sort((a,b)=>a.actual-b.actual||String(a.serviceId).localeCompare(String(b.serviceId),"ja"));
  accepted=new Set();
  let lastAccepted=-Infinity;
  candidates.forEach(candidate=>{
   if(candidate.actual-lastAccepted<minimumGap)return;
   accepted.add(candidate.serviceId+"@"+candidate.scheduled);
   lastAccepted=candidate.actual;
  });
  localRouteDepartureSlotCache.set(key,accepted);
  if(localRouteDepartureSlotCache.size>3000)localRouteDepartureSlotCache.delete(localRouteDepartureSlotCache.keys().next().value);
 }
 return accepted.has(service.id+"@"+scheduledDeparture)&&Number.isFinite(actualDeparture);
}
const transportTimetableEventDayCache = new Map();
function getNextDeparture(service,fromIndex,nowMinutes,dayEnd=null) {
 const dayStart=Math.floor(nowMinutes/1440)*1440;
 const firstDay=serviceMode(service)==="rail"&&nowMinutes-dayStart<60?-1:0;
 for(let day=firstDay;day<=8;day++){
  const base=dayStart+day*1440;
  if(dayEnd!==null&&base>=dayEnd)break;
  const dateOffset=Math.floor(base/1440)-Math.floor(demoGame.minutes/1440);
  const dateKey=addDateDays(gameDateKey(),dateOffset),disruption=getServiceDisruption(service,dateKey);
  const runs=getTransportServiceRunsForDay(service,base);
  for(const run of runs){
   const stop=run.stops[fromIndex];if(!stop)continue;
   let runDisruption=disruption;
   // 一時的な運転見合わせは、再開見込み時刻より前の便だけを運休扱いにする。
   // 再開時刻以降の便は、再開直後の段階的な遅延を適用して検索対象に戻す。
   if(disruption?.status==="suspended"&&disruption.temporary&&Number.isFinite(Number(disruption.recoveryAt))){
    const scheduledMinute=stop.departure-base;
    if(scheduledMinute<Number(disruption.recoveryAt))continue;
    const afterResume=scheduledMinute-Number(disruption.recoveryAt);
    runDisruption=afterResume>=180?null:{...disruption,status:"delayed",delayMinutes:Math.max(5,25-Math.floor(afterResume/15)*2),recovered:true};
   }else if(disruption?.status==="suspended"&&!Array.isArray(disruption.affectedSegmentKeys)){
    continue;
   }
   const delayMinutes=getRunDelayMinutes(runDisruption,fromIndex,service,run.id,dateKey);
   const departure=stop.departure+delayMinutes;
   if(departure<nowMinutes||(dayEnd!==null&&departure>=dayEnd))continue;
   if(!isRuralLocalRailService(service)&&isRouteDepartureSlotTakenByLongerService(service,fromIndex,stop.departure))continue;
   if(getMaxServiceStopIndex(service,fromIndex,stop.departure)<=fromIndex)continue;
   if(isRuralLocalRailService(service)&&!isLocalRouteDepartureAllowed(service,fromIndex,stop.departure,departure))continue;
   return {departure,scheduledDeparture:stop.departure,delayMinutes,disruption:runDisruption,waitMinutes:departure-nowMinutes,interval:serviceIntervalMinutes(service,fromIndex),operatingDays:Array.isArray(service.operatingDays)?service.operatingDays:[0,1,2,3,4,5,6],runId:run.id};
  }
 }
 return null;
}
let trainServiceDisplayEndCache=null;
function getTrainServiceDisplayEnd(current,services){
 const now=demoGame.minutes,dayStart=Math.floor(now/1440)*1440,todayEnd=dayStart+1440;
 if(!current)return todayEnd;
 const dateKey=gameDateKey(),seed=demoGame.disruptionSeed;
 const cached=trainServiceDisplayEndCache;
 if(cached&&cached.nodeId===current.id&&cached.now===now&&cached.dateKey===dateKey&&cached.seed===seed&&cached.services===services)return cached.value;
 // 鉄道の表示範囲は当日の24:00まで。翌日分の始発・深夜便を混在させない。
 trainServiceDisplayEndCache={nodeId:current.id,now,dateKey,seed,services,value:todayEnd};
 return todayEnd;
}
function getTransportServiceDisplayEnd(current,services,service){
 const mode=serviceMode(service);
 if(mode==="rail"||mode==="shinkansen")return getTrainServiceDisplayEnd(current,services);
 return Math.floor(demoGame.minutes/1440)*1440+1500;
}
function hasTrainDepartureToday(current,services,matcher=()=>true){
 if(!current)return false;
 const dayEnd=getTrainServiceDisplayEnd(current,services);
 return services.some(service=>{
  if(!["rail","shinkansen"].includes(serviceMode(service))||!matcher(service))return false;
  const from=service.stops?.indexOf(current.id)??-1;
  return from>=0&&from<service.stops.length-1&&!!getNextDeparture(service,from,demoGame.minutes,dayEnd);
 });
}

let trainServiceClosedTodayCache=null;
function isTrainServiceClosedToday(current,services){
 if(!current)return false;
 const now=demoGame.minutes,dayStart=Math.floor(now/1440)*1440,todayEnd=dayStart+1440;
 const dateKey=gameDateKey(),seed=demoGame.disruptionSeed;
 const cached=trainServiceClosedTodayCache;
 if(cached&&cached.nodeId===current.id&&cached.now===now&&cached.dateKey===dateKey&&cached.seed===seed&&cached.services===services)return cached.value;
 const trains=services.filter(service=>["rail","shinkansen"].includes(serviceMode(service))&&service.stops?.includes(current.id));
 let value=false;
 if(trains.length){
  let firstToday=Infinity,nextToday=Infinity;
  trains.forEach(service=>{
   const from=service.stops.indexOf(current.id);
   if(from<0||from>=service.stops.length-1)return;
   const first=getNextDeparture(service,from,dayStart,todayEnd);
   if(first)firstToday=Math.min(firstToday,first.departure);
   const today=getNextDeparture(service,from,now,todayEnd);
   if(today)nextToday=Math.min(nextToday,today.departure);
  });
  // 始発前は終了扱いにせず、当日の最終便を過ぎた後だけ終了とする。
  value=nextToday===Infinity&&(firstToday===Infinity||now>=firstToday);
 }
 trainServiceClosedTodayCache={nodeId:current.id,now,dateKey,seed,services,value};
 return value;
}
function getCurrentNode() {
  return getTransportNodeById(demoGame.station?.id)
    ||transportNodes.find(node=>node.name===demoGame.station?.name&&node.prefecture===demoGame.station?.prefecture);
}

function gameDateKey(date=currentGameDate()){return date.toISOString().slice(0,10);}
function addDateDays(key,days){const d=new Date(key+"T00:00:00Z");d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);}
function isPassActive(p,key=gameDateKey()){return p.type==="jr"?key>=p.validFrom&&key<=p.validUntil:p.type==="prefecture"&&key===p.validDate;}
function isJrPassEligibleService(service){
 // JRパスは普通・快速系のみ。特急・寝台特急・新幹線は対象外。
 return ["local","rapid","new-rapid","rapid-airport"].includes(String(service?.kind||""));
}
function getJrPassCoverageRatio(service,company,contextNodes,fromIndex,toIndex){
 if(!isJrPassEligibleService(service))return 0;
 const route=getTransportRouteById(service.routeId);
 if(route?.operatorType!=="jr")return 0;
 const index=fromIndex>=0&&toIndex>=0?Math.min(fromIndex,toIndex):-1;
 const coverage=index>=0?(route.jrCompanySegments?.[index]??route.jrCompany):route.jrCompany;
 if(Array.isArray(coverage))return coverage.includes(company)?1/coverage.length:0;
 return coverage===company?1:0;
}
function getPassFareAdjustment(service,fromIndex,toIndex,baseFare,surcharge=0){
 const type=serviceMode(service),serviceStops=service.stops||[];
 if(baseFare<=0||toIndex<=fromIndex)return {fare:baseFare+surcharge,discount:0,label:""};
 let total=0,covered=0,label="";
 const passes=(demoGame.passes||[]).filter(pass=>isPassActive(pass));
 const route=transportRoutes.find(item=>item.id===service.routeId);
 const routeStopIds=route?.stops?.length?route.stops:serviceStops;
 const routeNodes=routeStopIds.map(id=>transportNodes.find(node=>node.id===id)).filter(Boolean);
 for(let i=fromIndex;i<toIndex;i++){
  const a=transportNodes.find(node=>node.id===serviceStops[i]);
  const b=transportNodes.find(node=>node.id===serviceStops[i+1]);
  if(!a||!b)continue;
  const serviceLegKm=distanceKm(a,b);
  if(!Number.isFinite(serviceLegKm)||serviceLegKm<=0)continue;
  let segmentNodes=[a,b],routeFrom=routeNodes.findIndex(node=>node.id===a.id),routeTo=routeNodes.findIndex(node=>node.id===b.id);
  if(routeFrom>=0&&routeTo>=0&&routeFrom!==routeTo){
   const path=routeNodes.slice(Math.min(routeFrom,routeTo),Math.max(routeFrom,routeTo)+1);
   if(path.length>=2&&path.every(node=>Number.isFinite(node.lat)&&Number.isFinite(node.lon)))segmentNodes=path;
  }
  const segmentDistances=[];
  for(let j=1;j<segmentNodes.length;j++)segmentDistances.push(distanceKm(segmentNodes[j-1],segmentNodes[j]));
  const pathKm=segmentDistances.reduce((sum,value)=>sum+value,0);
  if(pathKm<=0){segmentNodes=[a,b];segmentDistances.splice(0,segmentDistances.length,distanceKm(a,b));}
  const usablePathKm=segmentDistances.reduce((sum,value)=>sum+value,0);
  for(let j=1;j<segmentNodes.length;j++){
   const segmentA=segmentNodes[j-1],segmentB=segmentNodes[j];
   const weight=serviceLegKm*(segmentDistances[j-1]/usablePathKm);
   total+=weight;
   const prefecturePass=passes.find(pass=>pass.type==="prefecture"&&type!=="flight"&&type!=="taxi"&&segmentA.prefecture===pass.prefecture&&segmentB.prefecture===pass.prefecture);
   if(prefecturePass){
    covered+=weight;
    label=prefecturePassLabel(prefecturePass.prefecture);
    continue;
   }
   if(["rail","shinkansen"].includes(type)&&route?.operatorType==="jr"){
    const coverageNodes=routeFrom>=0&&routeTo>=0?routeNodes:serviceStops.map(id=>transportNodes.find(node=>node.id===id)).filter(Boolean);
    const coverageStart=routeFrom>=0&&routeTo>=0?Math.min(routeFrom,routeTo)+j-1:-1;
    const jrPasses=passes.filter(pass=>pass.type==="jr");
    const jrCoverage=jrPasses.map(pass=>({company:pass.company,ratio:getJrPassCoverageRatio(service,pass.company,coverageNodes,coverageStart,coverageStart>=0?coverageStart+1:-1)})).filter(item=>item.ratio>0);
    const coverageRatio=Math.min(1,jrCoverage.reduce((sum,item)=>sum+item.ratio,0));
    if(coverageRatio>0){
     covered+=weight*coverageRatio;
     label=jrCoverage.map(item=>item.company).join("・")+" JRパス";
    }
   }
  }
 }
 const discount=total>0?Math.min(baseFare,Math.round(baseFare*Math.min(1,covered/total))):0;
 return {fare:baseFare-discount+surcharge,discount,label};
}
function prefecturePassLabel(pref){return pref+"ワンデーパス";}
function getPassPurchaseOptions(){
 const n=getCurrentNode();if(!n)return {jr:[],prefecture:[]};
 // 販売駅はデータに明記した駅だけに限定し、他社エリアや県内の任意駅での誤販売を防ぐ。
 const jr=passCatalog.jrPasses.filter(p=>Array.isArray(p.purchaseNodeIds)&&p.purchaseNodeIds.includes(n.id));
 const prefecture=passCatalog.prefecturePasses.filter(p=>p.purchaseNodeId===n.id);
 return {jr,prefecture};
}
function renderPassShop(){
 const n=getCurrentNode(),opts=getPassPurchaseOptions(),owned=demoGame.passes||[];
 const jr=opts.jr.map(p=>{
  const dayOptions=[1,3,5].filter(days=>Number.isFinite(Number(p.prices?.[days]))&&Number(p.prices[days])>0);
  const selectedDays=dayOptions.includes(1)?1:dayOptions[0];
  const options=dayOptions.map(days=>'<label class="pass-duration-option '+(days===selectedDays?'is-selected':'')+'"><input type="radio" name="jr-pass-days-'+escapeGameText(p.company)+'" value="'+days+'" '+(days===selectedDays?'checked':'')+'><span class="pass-duration-days">'+days+'<small>日間</small></span><span class="pass-duration-price">¥'+Number(p.prices[days]).toLocaleString("ja-JP")+'</span></label>').join("");
  const selectedPrice=Number(p.prices?.[selectedDays]||0);
  const canPay=demoGame.money>=selectedPrice;
  return '<article class="route-card pass-card"><span class="route-type">JR PASS</span><h2>'+escapeGameText(p.company)+'パス</h2><p>対象エリア内のJR普通・快速列車が対象。特急・寝台特急・新幹線および私鉄は対象外。</p><div class="pass-duration-heading"><strong>利用日数を選択</strong><small>購入日から連続して利用</small></div><div class="pass-duration-options">'+options+'</div><div class="pass-purchase-summary"><span>選択中の料金</span><strong data-pass-price>¥'+selectedPrice.toLocaleString("ja-JP")+'</strong></div><button class="game-main-button pass-buy-button" data-buy-jr-pass="'+escapeGameText(p.company)+'" '+(canPay?'':'disabled')+'>'+(canPay?'購入する':'所持金が足りません')+'</button></article>';
 }).join("");
 const pref=opts.prefecture.map(p=>'<article class="route-card"><span class="route-type">PREFECTURE PASS</span><h2>'+p.prefecture+'ワンデーパス</h2><p>県内の飛行機・タクシー以外の公共交通機関が対象。</p><strong>¥'+Number(p.price).toLocaleString("ja-JP")+'</strong><button class="game-main-button" data-buy-pref-pass="'+p.prefecture+'">購入する</button></article>').join("");
 const active=owned.filter(p=>isPassActive(p)).map(p=>'<p>'+escapeGameText(p.name)+'：'+(p.type==="jr"?p.validFrom+"〜"+p.validUntil:p.validDate)+'<br>購入駅：'+escapeGameText(p.purchaseStationName||"購入駅の記録なし")+'</p>').join("");
 const body='<div class="game-panel pass-shop-intro"><p>現在地：'+escapeGameText(n?.name||"")+'</p><p class="muted">購入したパスは、この旅行中のみ有効です。</p></div>'+(active?'<div class="game-panel"><h2>有効なパス</h2>'+active+'</div>':'')+(jr?'<h2>JRパス</h2><div class="route-list">'+jr+'</div>':'')+(pref?'<h2>都道府県ワンデーパス</h2><div class="route-list">'+pref+'</div>':'')+(!jr&&!pref?'<div class="game-panel"><p>この駅ではフリーパスを購入できません。</p></div>':"");
 renderGameFrame("フリーパス",body,"駅に戻る",renderStationScreen);
 document.querySelectorAll(".pass-card").forEach(card=>{
  const update=()=>{
   const p=passCatalog.jrPasses.find(item=>item.company===card.querySelector("[data-buy-jr-pass]")?.dataset.buyJrPass);
   const days=Number(card.querySelector('input[type="radio"]:checked')?.value||1),price=Number(p?.prices?.[days]||0),canPay=price>0&&demoGame.money>=price;
   card.querySelectorAll(".pass-duration-option").forEach(option=>option.classList.toggle("is-selected",option.querySelector("input")?.checked));
   const priceLabel=card.querySelector("[data-pass-price]");if(priceLabel)priceLabel.textContent="¥"+price.toLocaleString("ja-JP");
   const buy=card.querySelector("[data-buy-jr-pass]");if(buy){buy.disabled=!canPay;buy.textContent=canPay?"購入する":"所持金が足りません";}
  };
  card.querySelectorAll('input[type="radio"]').forEach(input=>input.addEventListener("change",update));
  update();
 });
 document.querySelectorAll("[data-buy-jr-pass]").forEach(b=>b.addEventListener("click",()=>{
  const p=passCatalog.jrPasses.find(x=>x.company===b.dataset.buyJrPass),days=Number(b.closest(".route-card")?.querySelector('input[type="radio"]:checked')?.value||1),price=Number(p?.prices?.[days]);
  if(!p||!price||demoGame.money<price)return;
  const start=gameDateKey(),purchaseNode=getCurrentNode();demoGame.money-=price;demoGame.passes=demoGame.passes||[];
  demoGame.passes.push({id:"jr-"+p.company+"-"+Date.now(),type:"jr",company:p.company,name:p.company+" "+days+"日間パス",validFrom:start,validUntil:addDateDays(start,days-1),days,price,purchaseStationId:purchaseNode?.id||null,purchaseStationName:purchaseNode?.name||"不明"});
  playGameEffect("settlement");saveCurrentTrip();renderPassShop();
 }));
 document.querySelectorAll("[data-buy-pref-pass]").forEach(b=>b.addEventListener("click",()=>{const p=passCatalog.prefecturePasses.find(x=>x.prefecture===b.dataset.buyPrefPass),date=gameDateKey();if(!p||demoGame.money<p.price)return;const purchaseNode=getCurrentNode();demoGame.money-=p.price;demoGame.passes=demoGame.passes||[];demoGame.passes.push({id:"pref-"+p.prefecture+"-"+date+"-"+Date.now(),type:"prefecture",prefecture:p.prefecture,name:prefecturePassLabel(p.prefecture),validDate:date,price:p.price,purchaseStationId:purchaseNode?.id||null,purchaseStationName:purchaseNode?.name||"不明"});playGameEffect("settlement");saveCurrentTrip();renderPassShop();}));
}

function isTimetableHub(node) {
  if(!node)return false;
  const capital=PREFECTURAL_CAPITALS[node.prefecture];
  const capitalName=capital?capital.replace(/[市区町村]$/,""):"";
  const stationName=String(node.name||"").replace(/駅$/,"");
  const isCapital=!!capital&&String(node.city||"").includes(capital)&&stationName.includes(capitalName);
  return isCapital||(node.lines||[]).length>=2;
}
function splitLongLocalService(service) {
  const route=transportRoutes.find(item=>item.id===service.routeId);
  const routeId=String(service.routeId||"");
  // Keep named through services intact, notably the Shonan-Shinjuku and Ueno-Tokyo Lines.
  if(["ueno-tokyo-line","shonan-shinjuku-line"].includes(routeId)||service.throughService===true||service.coupledGroup)return [service];
  if((route?.type||"rail")!=="rail"||![ "local","rapid","new-rapid","rapid-airport" ].includes(service.kind))return [service];
  const nodes=(service.stops||[]).map(id=>transportNodes.find(node=>node.id===id));
  if(nodes.length<4||nodes.some(node=>!node))return [service];
  const distances=[0];
  for(let i=1;i<nodes.length;i++)distances[i]=distances[i-1]+distanceKm(nodes[i-1],nodes[i]);
  const maxDirectKm=100,targetSegmentKm=80,minHubKm=60,maxHubKm=100;
  if(distances[distances.length-1]<=maxDirectKm)return [service];
  const segments=[];
  let start=0,part=1;
  while(start<nodes.length-1){
    const remaining=distances[nodes.length-1]-distances[start];
    if(remaining<=maxDirectKm)break;
    const candidates=[];
    for(let i=start+2;i<nodes.length-1;i++){
      const km=distances[i]-distances[start];
      if(km>=minHubKm&&km<=maxHubKm&&isTimetableHub(nodes[i]))candidates.push(i);
      if(km>maxHubKm)break;
    }
    let cut;
    if(candidates.length)cut=candidates.reduce((best,index)=>Math.abs((distances[index]-distances[start])-targetSegmentKm)<Math.abs((distances[best]-distances[start])-targetSegmentKm)?index:best,candidates[0]);
    else{
      for(let i=start+2;i<nodes.length-1;i++){if(distances[i]-distances[start]>=targetSegmentKm){cut=i;break;}}
      if(cut===undefined)break;
    }
    const elapsed=Math.round((distances[cut]-distances[0])*1.12/serviceSpeedMultiplier(service)+(cut)*3);
    const segmentStops=service.stops.slice(start,cut+1);
    const fromName=nodes[start].name.replace(/駅$/,""),toName=nodes[cut].name.replace(/駅$/,"");
    segments.push({...service,id:service.id+"-section-"+part,scheduleId:service.scheduleId||service.id,startOffsetMinutes:(Number(service.startOffsetMinutes)||0)+elapsed,stops:segmentStops,name:fromName+"駅発・"+toName+"駅行（"+serviceKindLabel(service.kind,service)+"）"});
    start=cut;part++;
  }
  if(start<nodes.length-1){
    const segmentStops=service.stops.slice(start),fromName=nodes[start].name.replace(/駅$/,""),toName=nodes[nodes.length-1].name.replace(/駅$/,"");
    const elapsed=Math.round((distances[start]-distances[0])*1.12/serviceSpeedMultiplier(service)+(start)*3);
    segments.push({...service,id:service.id+"-section-"+part,scheduleId:service.scheduleId||service.id,startOffsetMinutes:(Number(service.startOffsetMinutes)||0)+elapsed,stops:segmentStops,name:fromName+"駅発・"+toName+"駅行（"+serviceKindLabel(service.kind,service)+"）"});
  }
  if(segments.length<=1)return [service];
  const shortWindows=[{start:300,end:420},{start:1260,end:1499}];
  const shortTurns=[];
  segments.forEach((segment,segmentIndex)=>{
    const segmentNodes=(segment.stops||[]).map(id=>transportNodes.find(node=>node.id===id));
    if(segmentNodes.length<3||segmentNodes.some(node=>!node))return;
    const distances=[0];
    for(let i=1;i<segmentNodes.length;i++)distances[i]=distances[i-1]+distanceKm(segmentNodes[i-1],segmentNodes[i]);
    const total=distances[distances.length-1];
    if(total<60)return;
    const candidates=[];
    for(let i=1;i<segmentNodes.length-1;i++)if(distances[i]>=25&&total-distances[i]>=25)candidates.push(i);
    if(!candidates.length)return;
    const cut=candidates.reduce((best,index)=>Math.abs(distances[index]-total/2)<Math.abs(distances[best]-total/2)?index:best,candidates[0]);
    [[0,cut,"a"],[cut,segmentNodes.length-1,"b"]].forEach(([from,to,suffix])=>{
      const stops=segment.stops.slice(from,to+1);
      if(stops.length<2)return;
      const fromName=segmentNodes[from].name.replace(/駅$/,""),toName=segmentNodes[to].name.replace(/駅$/,"");
      shortTurns.push({...segment,id:segment.id+"-short-"+suffix,startOffsetMinutes:0,operatingTimeWindows:shortWindows,stops,name:fromName+"駅発・"+toName+"駅行（早朝・深夜区間）"});
    });
  });
  return [...segments,...shortTurns];
}

function stableGameHash(value){
 let hash=2166136261;
 const text=String(value);
 for(let i=0;i<text.length;i++){hash^=text.charCodeAt(i);hash=Math.imul(hash,16777619);}
 return hash>>>0;
}
function getWeatherAreaForNode(node){
 if(!node)return {prefecture:"",area:"全域",key:"全国",label:"全国"};
 const prefecture=node.prefecture||"全国",city=String(node.city||""),name=String(node.name||""),lat=Number(node.lat),lon=Number(node.lon);
 let area="全域";
 if(prefecture==="北海道")area=lat&&lat<42.7?"道南":lat&&lat>=44.5?"道北":lon&&lon>=143?"道東":"道央";
 else if(prefecture==="新潟県")area=/佐渡/.test(city+name)?"佐渡":/上越市|妙高市|糸魚川市/.test(city)?"上越":/長岡市|三条市|柏崎市|小千谷市|魚沼市|南魚沼市|十日町市|見附市|燕市|加茂市|湯沢町|津南町|刈羽村|出雲崎町/.test(city)?"中越":"下越";
 else if(prefecture==="沖縄県")area=lon&&lon<125?"八重山":lon&&lon<126?"宮古":lat&&lat>=26.5?"本島北部":"本島中南部";
 else if(prefecture==="東京都")area=lat&&lat<30?"小笠原":lat&&lat<35?"伊豆諸島":/区/.test(city)?"23区":"多摩";
 else if(prefecture==="鹿児島県")area=lat&&lat<29?"奄美":lat&&lat<31.2?"種子島・屋久島":lon&&lon>130.55?"大隅":"薩摩";
 else if(prefecture==="長野県")area=/長野市|飯山市|中野市|須坂市|千曲市|山ノ内町|野沢温泉村|木島平村|信濃町|飯綱町/.test(city)?"北信":/上田市|小諸市|佐久市|東御市|軽井沢町|御代田町|立科町/.test(city)?"東信":/松本市|安曇野市|大町市|塩尻市|白馬村|小谷村|池田町/.test(city)?"中信":"南信";
 else if(prefecture==="福島県")area=/会津若松市|喜多方市|会津|南会津町/.test(city)?"会津":/いわき市|相馬市|南相馬市|双葉郡|相馬郡/.test(city)?"浜通り":"中通り";
 else if(prefecture==="静岡県")area=/下田市|伊東市|熱海市|伊豆市|伊豆の国市|東伊豆町|河津町|南伊豆町|松崎町|西伊豆町/.test(city)?"伊豆":/浜松市|磐田市|掛川市|袋井市|湖西市|菊川市|御前崎市/.test(city)?"西部":/静岡市|焼津市|藤枝市|島田市|牧之原市|川根本町/.test(city)?"中部":"東部";
 else if(prefecture==="兵庫県")area=/豊岡市|養父市|朝来市|香美町|新温泉町/.test(city)?"但馬":/姫路市|明石市|加古川市|高砂市|播磨町|稲美町|赤穂市|相生市|たつの市/.test(city)?"播磨":/丹波市|丹波篠山市/.test(city)?"丹波":/淡路市|洲本市|南あわじ市/.test(city)?"淡路":"摂津";
 const key=prefecture+"::"+area;
 return {prefecture,area,key,label:prefecture+"・"+area};
}
const WEATHER_CLIMATE_LABELS={"北海道":"北海道の気候","日本海側":"日本海側の気候","太平洋側":"太平洋側の気候","中央高地":"中央高地の気候","瀬戸内":"瀬戸内の気候","南西諸島":"南西諸島の気候"};
function getJapaneseClimateZone(prefecture,area=""){
 if(prefecture==="北海道")return "北海道";
 if(prefecture==="沖縄県"||/奄美|八重山|宮古|小笠原|伊豆諸島/.test(area))return "南西諸島";
 if(/新潟県|富山県|石川県|福井県|鳥取県|島根県|秋田県|山形県|青森県/.test(prefecture))return "日本海側";
 if(/長野県|山梨県|岐阜県|群馬県/.test(prefecture))return "中央高地";
 if(/岡山県|香川県|広島県|愛媛県/.test(prefecture))return "瀬戸内";
 return "太平洋側";
}
function getWeatherLatitudeOffset(prefecture){
 const bands=[[["北海道"],-7],[["青森県","岩手県","秋田県"],-5],[["宮城県","山形県","福島県"],-4],[["新潟県","富山県","石川県","福井県","長野県"],-3],[["茨城県","栃木県","群馬県","埼玉県","東京都","千葉県","神奈川県","山梨県"],-1],[["岐阜県","静岡県","愛知県","三重県"],0],[["滋賀県","京都府","大阪府","兵庫県","奈良県","和歌山県"],1],[["鳥取県","島根県","岡山県","広島県","山口県"],2],[["徳島県","香川県","愛媛県","高知県"],3],[["福岡県","佐賀県","長崎県","熊本県","大分県"],4],[["宮崎県","鹿児島県"],5],[["沖縄県"],7]];
 return bands.find(([names])=>names.includes(prefecture))?.[1]??0;
}
function getWeatherCoordinates(region,node=null){
 if(node&&Number.isFinite(Number(node.lat))&&Number.isFinite(Number(node.lon)))return {lat:Number(node.lat),lon:Number(node.lon)};
 const key=String(region||"全国"),matches=transportNodes.filter(item=>getWeatherAreaForNode(item).key===key&&Number.isFinite(Number(item.lat))&&Number.isFinite(Number(item.lon)));
 if(matches.length)return {lat:matches.reduce((sum,item)=>sum+Number(item.lat),0)/matches.length,lon:matches.reduce((sum,item)=>sum+Number(item.lon),0)/matches.length};
 const prefecture=key.split("::")[0],fallback=transportNodes.filter(item=>item.prefecture===prefecture&&Number.isFinite(Number(item.lat))&&Number.isFinite(Number(item.lon)));
 if(fallback.length)return {lat:fallback.reduce((sum,item)=>sum+Number(item.lat),0)/fallback.length,lon:fallback.reduce((sum,item)=>sum+Number(item.lon),0)/fallback.length};
 return {lat:36,lon:138};
}
function getWeatherFieldValue(seed,dateKey,lat,lon){
 // Smooth, deterministic weather fronts: neighboring locations interpolate the
 // same coarse atmospheric field instead of rolling independently by prefecture.
 const latStep=2.4,lonStep=3.6,y=lat/latStep,x=lon/lonStep,y0=Math.floor(y),x0=Math.floor(x);
 const smooth=value=>{const t=Math.max(0,Math.min(1,value));return t*t*(3-2*t);};
 const fy=smooth(y-y0),fx=smooth(x-x0);
 const sample=(gx,gy)=>stableGameHash(seed+"|"+dateKey+"|weather-front|"+gx+"|"+gy)%10000;
 const top=sample(x0,y0)*(1-fx)+sample(x0+1,y0)*fx;
 const bottom=sample(x0,y0+1)*(1-fx)+sample(x0+1,y0+1)*fx;
 return Math.round(top*(1-fy)+bottom*fy);
}
function getWeatherForRegion(region,dateKey=gameDateKey(),minute=demoGame.minutes,node=null){
 const date=new Date(dateKey+"T00:00:00Z"),month=date.getUTCMonth()+1,key=String(region||"全国");
 // Older saved trips receive a stable seed once; new trips get a fresh seed at creation.
 if(!Number.isFinite(Number(demoGame.weatherSeed))){demoGame.weatherSeed=Math.floor(Math.random()*0x100000000)>>>0;if(tripInProgress)saveCurrentTrip();}
 const coordinates=getWeatherCoordinates(key,node);
 const roll=getWeatherFieldValue(String(demoGame.weatherSeed),dateKey,coordinates.lat,coordinates.lon);
 const north=/北海道|青森県|岩手県|秋田県|山形県|新潟県|富山県|石川県|福井県|長野県|東北|北陸/.test(key);
 const farNorth=/北海道/.test(key),tohoku=/東北|青森県|岩手県|秋田県|山形県/.test(key);
 const hokuriku=/新潟県|富山県|石川県|福井県|北陸/.test(key);
 const south=/九州|沖縄県|沖縄|鹿児島県|宮崎県|熊本県|長崎県|佐賀県|大分県|福岡県/.test(key);
 const tropical=/沖縄県|沖縄|鹿児島県::奄美|鹿児島県::種子島/.test(key);
 let condition="sunny",cursor=roll;
 if(month===12||month<=2){
  const snowChance=farNorth?5800:tohoku?4600:hokuriku?4200:north?3000:800;
  if(cursor<snowChance){condition=cursor<Math.floor(snowChance*.22)?"heavySnow":"snow";}
  else if((cursor-=snowChance)<3000)condition="cloudy";
  else if(cursor<4700)condition="rain";
  else if(cursor<5200)condition="strongWind";
 }else if(month>=6&&month<=8){
  const heavyChance=tropical?1900:south?1450:900;
  if(cursor<heavyChance)condition="heavyRain";
  else if((cursor-=heavyChance)<(tropical?3600:south?3200:2300))condition="rain";
  else if(cursor<(tropical?6900:6100))condition="cloudy";
  else if(cursor>9500)condition="strongWind";
 }else if(month>=9&&month<=11){
  const heavyChance=month===9?(south?1350:750):450;
  if(cursor<heavyChance)condition="heavyRain";
  else if((cursor-=heavyChance)<(south?2800:1900))condition="rain";
  else if(cursor<(south?5700:4900))condition="cloudy";
  else if(cursor>9650)condition="strongWind";
 }else{
  const rainChance=month>=4&&month<=5?(south?2700:1700):1200;
  if(cursor<rainChance)condition=cursor<Math.floor(rainChance*.18)?"heavyRain":"rain";
  else if((cursor-=rainChance)<3000)condition="cloudy";
  else if(cursor>9700)condition="strongWind";
 }
 const base=month>=6&&month<=8?27:month>=3&&month<=5?16:month>=9&&month<=11?18:4,area=key.split("::")[1]||"";
 const prefecture=key.split("::")[0],climate=getJapaneseClimateZone(prefecture,area);
 let offset=getWeatherLatitudeOffset(prefecture);
 if(climate==="日本海側"&&(month<=2||month===12))offset-=1;
 if(climate==="太平洋側"&&(month<=2||month===12))offset+=1;
 if(climate==="中央高地")offset-=1;
 if(climate==="南西諸島")offset=month===12||month<=2?14:month>=6&&month<=8?1:month>=3&&month<=5?6:4;
 if(area==="道東"||area==="道北")offset--;if(["佐渡","伊豆諸島","奄美","八重山","小笠原"].includes(area))offset++;
 // A weather area has one shared forecast value across the hub card, map callouts and lists.
 const hour=Math.floor((Number(minute)||0)/60)%24,diurnal=hour>=11&&hour<=15?2:hour>=6&&hour<=9?0:hour>=17&&hour<=20?-1:-3;
 const weatherOffset=condition==="rain"||condition==="heavyRain"?-2:condition==="snow"||condition==="heavySnow"?-4:condition==="cloudy"?-1:0;
 const warning=["heavyRain","heavySnow","strongWind"].includes(condition);
 let temperature=Math.round(base+offset+diurnal+weatherOffset);
 if(prefecture==="沖縄県")temperature=Math.max(roll<100?19:20,temperature);
 return {region:key,dateKey,condition,temperature,climate,climateLabel:WEATHER_CLIMATE_LABELS[climate]||climate,warning,warningLabel:condition==="strongWind"?"強風警報":condition==="heavyRain"?"大雨警報":condition==="heavySnow"?"大雪警報":""};
}
function weatherConditionLabel(condition,english=false){
 const labels=english?{sunny:"Sunny",cloudy:"Cloudy",rain:"Rain",heavyRain:"Heavy rain",snow:"Snow",heavySnow:"Heavy snow",strongWind:"Strong wind"}:{sunny:"晴れ",cloudy:"くもり",rain:"雨",heavyRain:"大雨",snow:"雪",heavySnow:"大雪",strongWind:"強風"};
 return labels[condition]||labels.sunny;
}
function weatherConditionIcon(condition){
 const paths={sunny:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.5 1.5m11.2 11.2 1.5 1.5M2 12h2m16 0h2M4.9 19.1l1.5-1.5M17.6 6.4l1.5-1.5"/>',cloudy:'<path d="M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9a4.5 4.5 0 0 0 1 9Z"/>',rain:'<path d="M7 14h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 5a4.5 4.5 0 0 0 1 9Z"/><path d="m8 17-1 3m6-3-1 3m6-3-1 3"/>',heavyRain:'<path d="M7 12h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 3a4.5 4.5 0 0 0 1 9Z"/><path d="m5 15-1 4m6-4-1 4m6-4-1 4m6-4-1 4"/>',snow:'<path d="M7 12h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 3a4.5 4.5 0 0 0 1 9Z"/><path d="M8 16v5m-2-3h4m-3-2 2 4m7-4v5m-2-3h4m-3-2 2 4"/>',heavySnow:'<path d="M7 11h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 2a4.5 4.5 0 0 0 1 9Z"/><path d="M5 14v7m-3-3h6m-5-2 4 4m5-6v7m-3-3h6m-5-2 4 4m5-6v7m-3-3h6m-5-2 4 4"/>',strongWind:'<path d="M3 8h12a3 3 0 1 0-3-3M2 12h17a3 3 0 1 1-3 3M4 16h8a2 2 0 1 1-2 2"/>'};
 return '<svg class="weather-condition-svg" viewBox="0 0 24 24" role="img" aria-label="'+weatherConditionLabel(condition)+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(paths[condition]||paths.sunny)+'</svg>';
}
const WEATHER_REGION_PREFECTURES=[
 {name:"北海道",prefectures:["北海道"],cities:[["札幌市","札幌"],["旭川市","旭川"],["函館市","函館"],["釧路市","釧路"]]},
 {name:"東北",prefectures:["青森県","岩手県","宮城県","秋田県","山形県","福島県"],cities:[["仙台市","仙台"],["青森市","青森"],["盛岡市","盛岡"]]},
 {name:"関東甲信",prefectures:["茨城県","栃木県","群馬県","埼玉県","千葉県","東京都","神奈川県","山梨県","長野県"],cities:[["東京都","東京"],["横浜市","横浜"],["長野市","長野"],["甲府市","甲府"]]},
 {name:"北陸",prefectures:["新潟県","富山県","石川県","福井県"],cities:[["新潟市","新潟"],["金沢市","金沢"],["富山市","富山"],["福井市","福井"]]},
 {name:"東海",prefectures:["岐阜県","静岡県","愛知県"],cities:[["名古屋市","名古屋"],["静岡市","静岡"],["岐阜市","岐阜"]]},
 {name:"近畿",prefectures:["三重県","滋賀県","京都府","大阪府","兵庫県","奈良県","和歌山県"],cities:[["大阪市","大阪"],["京都市","京都"],["神戸市","神戸"]]},
 {name:"中国・四国",prefectures:["鳥取県","島根県","岡山県","広島県","山口県","徳島県","香川県","愛媛県","高知県"],cities:[["広島市","広島"],["松山市","松山"],["高松市","高松"],["高知市","高知"]]},
 {name:"九州",prefectures:["福岡県","佐賀県","長崎県","熊本県","大分県","宮崎県","鹿児島県"],cities:[["福岡市","福岡"],["熊本市","熊本"],["鹿児島市","鹿児島"]]},
 {name:"沖縄",prefectures:["沖縄県"],cities:[["那覇市","那覇"],["宮古島市","宮古島"],["石垣市","石垣"]]}
];
const WEATHER_PREFECTURE_CAPITALS={"北海道":"札幌市","青森県":"青森市","岩手県":"盛岡市","宮城県":"仙台市","秋田県":"秋田市","山形県":"山形市","福島県":"福島市","茨城県":"水戸市","栃木県":"宇都宮市","群馬県":"前橋市","埼玉県":"さいたま市","千葉県":"千葉市","東京都":"東京都","神奈川県":"横浜市","新潟県":"新潟市","富山県":"富山市","石川県":"金沢市","福井県":"福井市","山梨県":"甲府市","長野県":"長野市","岐阜県":"岐阜市","静岡県":"静岡市","愛知県":"名古屋市","三重県":"津市","滋賀県":"大津市","京都府":"京都市","大阪府":"大阪市","兵庫県":"神戸市","奈良県":"奈良市","和歌山県":"和歌山市","鳥取県":"鳥取市","島根県":"松江市","岡山県":"岡山市","広島県":"広島市","山口県":"山口市","徳島県":"徳島市","香川県":"高松市","愛媛県":"松山市","高知県":"高知市","福岡県":"福岡市","佐賀県":"佐賀市","長崎県":"長崎市","熊本県":"熊本市","大分県":"大分市","宮崎県":"宮崎市","鹿児島県":"鹿児島市","沖縄県":"那覇市"};
const WEATHER_PREFECTURE_HUB_NAMES={
 "新潟県":["新潟市","長岡市","湯沢町","上越市","佐渡市"]
};
function getWeatherHubsForPrefecture(prefecture){
 if(prefecture==="東京都"){
  const mainlandNode=transportNodes.find(node=>node.id==="tokyo-sta"&&Number.isFinite(Number(node.lon))&&Number.isFinite(Number(node.lat)));
  return mainlandNode?[{name:"東京（本州）",city:"東京（本州）",node:mainlandNode,area:{prefecture:"東京都",area:"本州・23区",key:"東京都::23区",label:"東京都・本州（23区）"}}]:[];
 }
 const configured=WEATHER_PREFECTURE_HUB_NAMES[prefecture];
 const findHub=name=>transportNodes.find(node=>node.prefecture===prefecture&&String(node.city||"").includes(name)&&Number.isFinite(Number(node.lon))&&Number.isFinite(Number(node.lat)))
  ||transportNodes.find(node=>node.prefecture===prefecture&&String(node.name||"").includes(name)&&Number.isFinite(Number(node.lon))&&Number.isFinite(Number(node.lat)));
 if(configured){
  return configured.map(name=>{const node=findHub(name);return node?{name,city:name,node,area:getWeatherAreaForNode(node)}:null;}).filter(Boolean);
 }
 const capital=WEATHER_PREFECTURE_CAPITALS[prefecture]||prefecture,capitalNode=findHub(capital);
 const hubs=[];
 if(capitalNode)hubs.push({name:capital.replace(/[市区町村]$/,""),city:capital,node:capitalNode,area:getWeatherAreaForNode(capitalNode)});
 const areas=new Set(hubs.map(item=>item.area.key));
 const candidates=transportNodes.filter(node=>node.prefecture===prefecture&&node.city&&Number.isFinite(Number(node.lon))&&Number.isFinite(Number(node.lat)));
 candidates.forEach(node=>{
  const area=getWeatherAreaForNode(node);if(areas.has(area.key))return;
  const city=String(node.city||node.name).replace(/[市区町村]$/,"");
  if(hubs.some(item=>item.city===city))return;
  hubs.push({name:city,city,node,area});areas.add(area.key);
 });
 return hubs.slice(0,6);
}
const WEATHER_EN_REGION={"北海道":"Hokkaido","東北":"Tohoku","関東甲信":"Kanto & Koshin","北陸":"Hokuriku","東海":"Tokai","近畿":"Kinki","中国・四国":"Chugoku & Shikoku","九州":"Kyushu","沖縄":"Okinawa"};
const WEATHER_EN_PREFECTURE={"北海道":"Hokkaido","青森県":"Aomori","岩手県":"Iwate","宮城県":"Miyagi","秋田県":"Akita","山形県":"Yamagata","福島県":"Fukushima","茨城県":"Ibaraki","栃木県":"Tochigi","群馬県":"Gunma","埼玉県":"Saitama","千葉県":"Chiba","東京都":"Tokyo","神奈川県":"Kanagawa","新潟県":"Niigata","富山県":"Toyama","石川県":"Ishikawa","福井県":"Fukui","山梨県":"Yamanashi","長野県":"Nagano","岐阜県":"Gifu","静岡県":"Shizuoka","愛知県":"Aichi","三重県":"Mie","滋賀県":"Shiga","京都府":"Kyoto","大阪府":"Osaka","兵庫県":"Hyogo","奈良県":"Nara","和歌山県":"Wakayama","鳥取県":"Tottori","島根県":"Shimane","岡山県":"Okayama","広島県":"Hiroshima","山口県":"Yamaguchi","徳島県":"Tokushima","香川県":"Kagawa","愛媛県":"Ehime","高知県":"Kochi","福岡県":"Fukuoka","佐賀県":"Saga","長崎県":"Nagasaki","熊本県":"Kumamoto","大分県":"Oita","宮崎県":"Miyazaki","鹿児島県":"Kagoshima","沖縄県":"Okinawa"};
const WEATHER_EN_AREA={"全域":"All areas","道央":"Central Hokkaido","道南":"Southern Hokkaido","道北":"Northern Hokkaido","道東":"Eastern Hokkaido","上越":"Joetsu","中越":"Chuetsu","下越":"Kaetsu","佐渡":"Sado","本島北部":"Northern Okinawa","本島中南部":"Central & Southern Okinawa","宮古":"Miyako","八重山":"Yaeyama","23区":"Tokyo 23 wards","多摩":"Tama","伊豆諸島":"Izu Islands","小笠原":"Ogasawara","薩摩":"Satsuma","大隅":"Osumi","種子島・屋久島":"Tanegashima & Yakushima","奄美":"Amami","北信":"Hokushin","東信":"Toshin","中信":"Chushin","南信":"Nanshin","会津":"Aizu","中通り":"Nakadori","浜通り":"Hamadori","伊豆":"Izu","東部":"Eastern Shizuoka","中部":"Central Shizuoka","西部":"Western Shizuoka","但馬":"Tajima","播磨":"Harima","丹波":"Tanba","摂津":"Settsu","淡路":"Awaji"};
function getWeatherAreaForPrefecture(prefecture,city){
 const node=transportNodes.find(item=>item.prefecture===prefecture&&(!city||String(item.city||"").includes(city)||String(item.name||"").includes(city)));
 return node?getWeatherAreaForNode(node):{prefecture,area:"全域",key:prefecture+"::全域",label:prefecture+"・全域"};
}

function renderWeatherIslandCard(english=false,forecastDateKey=gameDateKey()){
 const areas=["伊豆諸島","小笠原"];
 return '<section class="weather-islands-panel"><strong>'+(english?"Tokyo Islands":"東京都・島嶼部")+'</strong><div class="weather-islands-grid">'+areas.map(area=>{const weather=getWeatherForRegion("東京都::"+area,forecastDateKey);return '<article class="weather-island-card"><span>'+area+'</span>'+weatherSummaryMarkup(weather,english)+'</article>';}).join("")+'</div></section>';
}
function placeWeatherPrefectureCards(map,wrapper,prefectures,selectedRegion="",mode="prefecture",forecastDateKey=addDateDays(gameDateKey(),weatherForecastOffset)){
 if(!map||!wrapper)return;
 wrapper.querySelector(".weather-prefecture-cards")?.remove();
 const layer=document.createElement("div");layer.className="weather-prefecture-cards";wrapper.appendChild(layer);
 const lines=document.createElementNS("http://www.w3.org/2000/svg","svg");lines.setAttribute("class","weather-callout-lines");lines.setAttribute("aria-hidden","true");layer.appendChild(lines);
 const entries=[],findNode=(pref,city)=>transportNodes.find(n=>n.prefecture===pref&&Number.isFinite(Number(n.lon))&&Number.isFinite(Number(n.lat))&&(String(n.city||"").includes(city)||String(n.name||"").includes(city)));
 if(mode==="national"){
  WEATHER_REGION_PREFECTURES.forEach(region=>{const [city,label]=region.cities[0]||[],pref=region.prefectures.find(p=>findNode(p,city))||region.prefectures[0],node=findNode(pref,city)||transportNodes.find(n=>n.prefecture===pref&&Number.isFinite(Number(n.lon))&&Number.isFinite(Number(n.lat))),point=node&&transportMapPoint(map,node,true);if(!point)return;const area=getWeatherAreaForNode(node);entries.push({label:region.name,city:label||city||pref,weather:getWeatherForRegion(area.key,forecastDateKey,demoGame.minutes,node),point,region:region.name});});
 }else if(mode==="prefecture"){
  const pref=(prefectures||[])[0];if(!pref)return;
  getWeatherHubsForPrefecture(pref).forEach(hub=>{const point=transportMapPoint(map,hub.node,true);if(!point)return;entries.push({label:hub.name,city:hub.name,weather:getWeatherForRegion(hub.area.key,forecastDateKey,demoGame.minutes,hub.node),point});});
 }else{
  (prefectures||[...new Set(transportNodes.map(n=>n.prefecture))]).forEach(pref=>{const capital=WEATHER_PREFECTURE_CAPITALS[pref]||pref,node=pref==="東京都"?transportNodes.find(n=>n.id==="tokyo-sta"):findNode(pref,capital)||transportNodes.find(n=>n.prefecture===pref&&Number.isFinite(Number(n.lon))&&Number.isFinite(Number(n.lat))),point=node&&transportMapPoint(map,node,true);if(!point)return;const area=pref==="東京都"?{key:"東京都::23区"}:getWeatherAreaForNode(node);entries.push({label:pref==="東京都"?"東京（本州）":pref.replace(/[都道府県]$/,""),city:pref==="東京都"?"東京（本州）":capital.replace(/市|区$/,""),weather:getWeatherForRegion(area.key,forecastDateKey),point,pref});});
 }
 entries.forEach(entry=>{
  const card=document.createElement(mode==="prefecture"?"div":"button");if(mode!=="prefecture"){card.type="button";card.addEventListener("click",e=>{e.stopPropagation();if(entry.region)renderNationalWeather("region",entry.region);else renderNationalWeather("prefecture",selectedRegion,entry.pref);});}
  card.className="weather-city-chip weather-"+entry.weather.condition;
  card.hidden=true;
  card.innerHTML='<strong>'+escapeGameText(entry.city)+'</strong><span class="weather-callout-condition">'+weatherConditionIcon(entry.weather.condition)+' '+escapeGameText(weatherConditionLabel(entry.weather.condition,state.language==="en"))+(entry.weather.warning?' <b class="weather-callout-alert">⚠</b>':'')+'</span><span class="weather-callout-temperature">'+entry.weather.temperature+'℃</span>';
  layer.appendChild(card);entry.card=card;entry.line=document.createElementNS("http://www.w3.org/2000/svg","line");entry.line.setAttribute("class","weather-callout-line");lines.appendChild(entry.line);entry.dot=document.createElementNS("http://www.w3.org/2000/svg","circle");entry.dot.setAttribute("r","4");entry.dot.setAttribute("class","weather-callout-dot"+(entry.weather.warning?" is-warning":""));lines.appendChild(entry.dot);
 });
 const update=()=>{
  const rect=map.getBoundingClientRect(),wr=wrapper.getBoundingClientRect(),matrix=map.getScreenCTM();if(!rect.width||!rect.height||!matrix)return;
  const placed=[],bounds={width:wrapper.clientWidth,height:wrapper.clientHeight},view=map.viewBox.baseVal;
  const candidates=[];
  for(let radius=34;radius<=Math.max(bounds.width,bounds.height);radius+=28){
   for(let angle=0;angle<Math.PI*2;angle+=Math.PI/8)candidates.push([Math.cos(angle)*radius,Math.sin(angle)*radius]);
  }
  const screenPoint=map.createSVGPoint();
  entries.map(e=>{screenPoint.x=e.point.x;screenPoint.y=e.point.y;const client=screenPoint.matrixTransform(matrix);return {...e,ax:client.x-wr.left,ay:client.y-wr.top,clientX:client.x,clientY:client.y};}).forEach(e=>{
   const w=e.card.offsetWidth||100,h=e.card.offsetHeight||66;
   const margin=7;
   const insideView=e.point.x>=view.x&&e.point.x<=view.x+view.width&&e.point.y>=view.y&&e.point.y<=view.y+view.height;
   const insideMap=insideView&&e.clientX>=rect.left+margin&&e.clientY>=rect.top+margin&&e.clientX<=rect.right-margin&&e.clientY<=rect.bottom-margin;
   const insideWrapper=e.ax>=margin&&e.ay>=margin&&e.ax<=bounds.width-margin&&e.ay<=bounds.height-margin;
   if(!insideMap||!insideWrapper){e.card.hidden=true;e.line.style.display="none";e.dot.style.display="none";return;}
   e.card.hidden=false;e.line.style.display="";e.dot.style.display="";
   let chosen=null,best=Infinity;
   const scorePosition=(x,y)=>{
    if(x<w/2+5||x>bounds.width-w/2-5||y<h/2+5||y>bounds.height-h/2-5)return;
    const box={left:x-w/2,right:x+w/2,top:y-h/2,bottom:y+h/2};
    let overlapArea=0;
    placed.forEach(o=>{
     const ox=Math.max(0,Math.min(box.right,o.right+8)-Math.max(box.left,o.left-8));
     const oy=Math.max(0,Math.min(box.bottom,o.bottom+8)-Math.max(box.top,o.top-8));
     overlapArea+=ox*oy;
    });
    const distance=Math.hypot(x-e.ax,y-e.ay),score=distance+overlapArea*3;
    if(score<best){chosen={x,y,box};best=score;}
   };
   candidates.forEach(([dx,dy])=>scorePosition(e.ax+dx,e.ay+dy));
   // If radial placement is crowded, search the full overlay and use the
   // least-overlapping position instead of hiding a major-city card.
   if(!chosen||best>Math.hypot(bounds.width,bounds.height)*0.72){
    const stepX=Math.max(48,Math.floor(w/2+12)),stepY=Math.max(42,Math.floor(h/2+10));
    for(let y=h/2+6;y<=bounds.height-h/2-6;y+=stepY){
     for(let x=w/2+6;x<=bounds.width-w/2-6;x+=stepX)scorePosition(x,y);
    }
   }
   if(!chosen){e.card.hidden=true;e.line.style.display="none";e.dot.style.display="none";return;}
   e.card.hidden=false;e.card.style.left=chosen.x+"px";e.card.style.top=chosen.y+"px";placed.push(chosen.box);
   const endX=Math.max(chosen.box.left,Math.min(chosen.box.right,e.ax)),endY=Math.max(chosen.box.top,Math.min(chosen.box.bottom,e.ay));
   e.line.setAttribute("x1",e.ax);e.line.setAttribute("y1",e.ay);e.line.setAttribute("x2",endX);e.line.setAttribute("y2",endY);e.line.setAttribute("class","weather-callout-line"+(e.weather.warning?" is-warning":""));e.line.setAttribute("data-city",e.city||e.label||"");e.dot.setAttribute("cx",e.ax);e.dot.setAttribute("cy",e.ay);
  });
  lines.setAttribute("viewBox","0 0 "+bounds.width+" "+bounds.height);lines.setAttribute("width",bounds.width);lines.setAttribute("height",bounds.height);
 };
 const hideCallouts=()=>entries.forEach(e=>{e.card.style.display="none";e.line.style.display="none";e.dot.style.display="none";});
 let updateFrame=null;
 // Reposition callouts on the next animation frame while zooming or panning.
 // Do not hide every card during movement: update() decides visibility from
 // each anchor's actual screen position, so off-screen hubs disappear and
 // return immediately when they re-enter the map viewport.
 const scheduleUpdate=()=>{if(updateFrame!==null)return;updateFrame=requestAnimationFrame(()=>{updateFrame=null;update();});};
 update();map.addEventListener("mapviewchange",scheduleUpdate);if("ResizeObserver"in window){const observer=new ResizeObserver(scheduleUpdate);observer.observe(wrapper);observer.observe(map);}
}
function weatherSummaryMarkup(weather,english=false){
 return '<span class="weather-map-icon">'+weatherConditionIcon(weather.condition)+'</span><strong class="weather-map-temperature">'+weather.temperature+'°C</strong><small>'+weatherConditionLabel(weather.condition,english)+'</small>'+(weather.warning?'<b class="weather-warning-badge">'+(english?"WARNING":weather.warningLabel)+'</b>':"");
}
let weatherForecastOffset=0,weatherRenderToken=0;
async function renderNationalWeather(level="national",selectedRegion="",selectedPrefecture=""){
 const renderToken=++weatherRenderToken;
 await transportNodesReady;
 if(renderToken!==weatherRenderToken)return;
 const english=state.language==="en",regionName=WEATHER_REGION_PREFECTURES.find(item=>item.name===selectedRegion),forecastOffset=weatherForecastOffset===1?1:0,forecastDateKey=addDateDays(gameDateKey(),forecastOffset);
 const title=english?"Weather Map":"全国の天気";
 const forecastDate=new Date(forecastDateKey+"T00:00:00Z"),forecastDateLabel=english?(forecastDate.getUTCMonth()+1)+"/"+forecastDate.getUTCDate():((forecastDate.getUTCMonth()+1)+"月"+forecastDate.getUTCDate()+"日");
 const dateLine='<div class="weather-map-date"><div class="weather-map-day-tabs" role="group" aria-label="'+(english?"Forecast day":"予報日")+'"><button type="button" class="'+(weatherForecastOffset===0?"is-active":"")+'" data-weather-day="0" aria-pressed="'+(weatherForecastOffset===0)+'">'+(english?"Today":"今日")+'</button><button type="button" class="'+(weatherForecastOffset===1?"is-active":"")+'" data-weather-day="1" aria-pressed="'+(weatherForecastOffset===1)+'">'+(english?"Tomorrow":"明日")+'</button></div><span>'+(english?"Forecast · ":"予報日 · ")+forecastDateLabel+'</span></div>';
 let body='<div class="national-weather-intro weather-map-intro"><span class="game-eyebrow">TABISURU 47 · WEATHER MAP</span><p>'+(english?"Explore weather from Japan-wide regions down to prefectural local areas.":"全国から地方、都道府県、県内の地域へ。地図感覚で天気を確認できます。")+'</p>'+dateLine+'</div>';
 let pageTitle=english?"National Weather":"全国の天気",backAction=renderStationScreen,backLabel=english?"Back to Hub":"拠点に戻る";
 if(level==="national"){
  body+='<div class="prefecture-map-wrap weather-prefecture-map-wrap weather-national-map-wrap"><div class="prefecture-map prefecture-map--national" id="weather-japan-map"></div><div class="weather-map-zoom-controls" aria-label="地図の拡大縮小"><button type="button" data-map-zoom="in" aria-label="拡大">＋</button><button type="button" data-map-zoom="out" aria-label="縮小">－</button><button type="button" data-map-zoom="reset" aria-label="全体表示">全体</button></div></div>';
  body+=renderWeatherIslandCard(english,forecastDateKey);
  body+='<div class="weather-map-grid">';
  WEATHER_REGION_PREFECTURES.forEach(region=>{
   const samples=region.cities.map(([city,label])=>{const pref=region.prefectures.find(p=>transportNodes.some(n=>n.prefecture===p&&(String(n.city||"").includes(city)||String(n.name||"").includes(city))))||region.prefectures[0];const area=getWeatherAreaForPrefecture(pref,city);return {city:label,weather:getWeatherForRegion(area.key,forecastDateKey,demoGame.minutes,transportNodes.find(n=>n.prefecture===pref&&(String(n.city||"").includes(city)||String(n.name||"").includes(city))))};});
   const main=samples[0]?.weather||getWeatherForRegion(region.prefectures[0]+"::全域",forecastDateKey);
   const climateLabel=english?main.climate.replace("日本海側","Sea of Japan").replace("太平洋側","Pacific").replace("中央高地","Central Highlands").replace("瀬戸内","Setouchi").replace("北海道","Hokkaido").replace("南西諸島","Southwestern Islands"):main.climateLabel;
   body+='<button type="button" class="weather-map-region weather-'+main.condition+'" data-weather-region="'+escapeGameText(region.name)+'"><span class="weather-map-region-title">'+escapeGameText(english?(WEATHER_EN_REGION[region.name]||region.name):region.name)+'</span><span class="weather-climate-tag">'+escapeGameText(climateLabel)+'</span>'+weatherSummaryMarkup(main,english)+'<span class="weather-map-city-list">'+samples.map(item=>escapeGameText(item.city)+' '+weatherConditionIcon(item.weather.condition)+' '+item.weather.temperature+'°').join('　')+'</span><span class="weather-map-open">'+(english?"View prefectures":"都道府県を見る")+' ›</span></button>';
  });
  body+='</div>';
  body+='<p class="national-weather-note">'+(english?"Select a region to view prefectural capitals, then select a prefecture to view local areas.":"地方ブロックを押すと各都道府県の県庁所在地、都道府県を押すと県内の地域別天気を表示します。")+'</p>';
 }else if(level==="region"&&regionName){
  body+='<div class="prefecture-map-wrap weather-prefecture-map-wrap"><div class="prefecture-map prefecture-map--national" id="weather-japan-map"></div></div>';
  if(selectedRegion==="関東甲信")body+=renderWeatherIslandCard(english,forecastDateKey);
  pageTitle=(english?WEATHER_EN_REGION[selectedRegion]:selectedRegion)+" · "+(english?"Weather":"天気");
  backAction=()=>renderNationalWeather("national");backLabel=english?"All Japan":"全国";
  body+='<div class="weather-map-prefecture-grid">';
  regionName.prefectures.forEach(pref=>{
   const capital=WEATHER_PREFECTURE_CAPITALS[pref],area=pref==="東京都"?{prefecture:"東京都",area:"本州・23区",key:"東京都::23区",label:"東京都・本州（23区）"}:getWeatherAreaForPrefecture(pref,capital),weather=getWeatherForRegion(area.key,forecastDateKey,demoGame.minutes,transportNodes.find(n=>n.prefecture===pref&&(String(n.city||"").includes(capital)||String(n.name||"").includes(capital))));
   const climateLabel=english?weather.climate.replace("日本海側","Sea of Japan").replace("太平洋側","Pacific").replace("中央高地","Central Highlands").replace("瀬戸内","Setouchi").replace("北海道","Hokkaido").replace("南西諸島","Southwestern Islands"):weather.climateLabel;
   body+='<button type="button" class="weather-map-prefecture weather-'+weather.condition+'" data-weather-prefecture="'+escapeGameText(pref)+'"><span class="weather-map-pref-name">'+escapeGameText(english?(WEATHER_EN_PREFECTURE[pref]||pref):pref)+'</span><small>'+escapeGameText(pref==="東京都"?(english?"Tokyo (Honshu)":"東京（本州）"):capital.replace(/市|区$/,"")+(english?"":"（県庁所在地）"))+'</small><span class="weather-climate-tag">'+escapeGameText(climateLabel)+'</span>'+weatherSummaryMarkup(weather,english)+'<span class="weather-map-open">'+(english?"View local areas":"県内の地域を見る")+' ›</span></button>';
  });
  body+='</div>';
 }else if(level==="prefecture"&&selectedPrefecture){
  body+='<div class="prefecture-map-wrap weather-prefecture-map-wrap weather-prefecture-map-wrap--detail"><div class="prefecture-map prefecture-map--detail" id="weather-prefecture-map"></div></div>';
  const capital=WEATHER_PREFECTURE_CAPITALS[selectedPrefecture],hubs=getWeatherHubsForPrefecture(selectedPrefecture);
  pageTitle=(english?(WEATHER_EN_PREFECTURE[selectedPrefecture]||selectedPrefecture):selectedPrefecture)+" · "+(english?"Local Weather":"地域別の天気");
  backAction=()=>renderNationalWeather("region",selectedRegion);backLabel=english?"Back to Region":"地方一覧";
  body+='<div class="weather-map-capital"><span>'+(selectedPrefecture==="東京都"?(english?"Mainland Tokyo":"本州側・都心部"):(english?"Prefectural capital":"県庁所在地"))+'</span><strong>'+escapeGameText(selectedPrefecture==="東京都"?(english?"Tokyo (Honshu)":"東京（本州・23区）"):capital)+'</strong></div><div class="weather-map-local-grid">';
  hubs.forEach(hub=>{const weather=getWeatherForRegion(hub.area.key,forecastDateKey,demoGame.minutes,hub.node),climateLabel=english?weather.climate.replace("日本海側","Sea of Japan").replace("太平洋側","Pacific").replace("中央高地","Central Highlands").replace("瀬戸内","Setouchi").replace("北海道","Hokkaido").replace("南西諸島","Southwestern Islands"):weather.climateLabel;body+='<article class="weather-map-local weather-'+weather.condition+'"><span>'+escapeGameText(hub.name)+'</span><small class="weather-map-local-cities">'+escapeGameText(hub.area.area)+'</small><span class="weather-climate-tag">'+escapeGameText(climateLabel)+'</span>'+weatherSummaryMarkup(weather,english)+'</article>';});
  body+='</div>';
  if(selectedPrefecture==="東京都")body+=renderWeatherIslandCard(english,forecastDateKey);
  if(!hubs.length)body+='<p class="national-weather-note">'+(english?"No regional hubs are registered for this prefecture yet.":"この都道府県には地域別の主要拠点がまだ登録されていません。")+'</p>';
 }
 body+='<p class="national-weather-note">'+(english?"※ Simulated in-game weather, not real-time observations or forecasts.":"※ 天気・気温はゲーム内のシミュレーションです。現実の観測値・予報ではありません。交通機関の遅延・運休判定にも各停車地の地域別天気を使用します。")+'</p>';
 renderGameFrame(pageTitle,body,backLabel,backAction);
 subContent.querySelectorAll("[data-weather-day]").forEach(button=>button.addEventListener("click",()=>{const nextOffset=Number(button.dataset.weatherDay)||0;if(nextOffset===weatherForecastOffset)return;weatherForecastOffset=nextOffset;renderNationalWeather(level,selectedRegion,selectedPrefecture);}));
 subContent.querySelectorAll("[data-weather-region]").forEach(button=>button.addEventListener("click",()=>renderNationalWeather("region",button.dataset.weatherRegion)));
 subContent.querySelectorAll("[data-weather-prefecture]").forEach(button=>button.addEventListener("click",()=>renderNationalWeather("prefecture",selectedRegion,button.dataset.weatherPrefecture)));
 if(level==="national"){
  loadPrefectureSvg("weather-japan-map",null,pref=>{if(renderToken!==weatherRenderToken)return;const region=WEATHER_REGION_PREFECTURES.find(item=>item.prefectures.includes(pref));if(region)renderNationalWeather("region",region.name);},{zoom:true,zoomOptions:{bounded:true,minScale:.38,maxScale:9,panMargin:.06},onMapReady:map=>{if(renderToken===weatherRenderToken)placeWeatherPrefectureCards(map,subContent.querySelector(".weather-national-map-wrap"),null,"","national",forecastDateKey)}});
 }else if(level==="region"&&regionName){
  loadPrefectureSvg("weather-japan-map",null,pref=>{if(renderToken!==weatherRenderToken)return;if(regionName.prefectures.includes(pref))renderNationalWeather("prefecture",selectedRegion,pref);},{zoom:false,prefectures:regionName.prefectures,onMapReady:map=>{if(renderToken===weatherRenderToken)placeWeatherPrefectureCards(map,subContent.querySelector(".weather-prefecture-map-wrap"),regionName.prefectures,selectedRegion,"region",forecastDateKey)}});
 }else if(level==="prefecture"&&selectedPrefecture){
  loadPrefectureSvg("weather-prefecture-map",selectedPrefecture,null,{zoom:false,onMapReady:map=>{if(renderToken===weatherRenderToken)placeWeatherPrefectureCards(map,subContent.querySelector(".weather-prefecture-map-wrap--detail"),[selectedPrefecture],selectedRegion,"prefecture",forecastDateKey)}});
 }
}
let transportRouteLookupCache=null,transportNodeLookupCache=null;
const transportDisruptionCache=new Map();
function getTransportRouteById(id){
 if(!transportRouteLookupCache||transportRouteLookupCache.size!==transportRoutes.length)transportRouteLookupCache=new Map(transportRoutes.map(route=>[route.id,route]));
 return transportRouteLookupCache.get(id)||null;
}
function getTransportNodeById(id){
 if(!transportNodeLookupCache||transportNodeLookupCache.size!==transportNodes.length)transportNodeLookupCache=new Map(transportNodes.map(node=>[node.id,node]));
 return transportNodeLookupCache.get(id)||null;
}

const dailyWeatherAffectedRoutesCache=new Map();
function ensureDisruptionSeed(){
 if(!Number.isFinite(Number(demoGame.disruptionSeed))){demoGame.disruptionSeed=Math.floor(Math.random()*0x100000000)>>>0;if(tripInProgress)saveCurrentTrip();}
 return String(demoGame.disruptionSeed);
}
function getDailyWeatherAffectedRoutes(dateKey){
 const disruptionSeed=ensureDisruptionSeed();
 if(dailyWeatherAffectedRoutesCache.has(dateKey))return dailyWeatherAffectedRoutesCache.get(dateKey);
 // Select one weather region per day. A regional event must never fan out across
 // unrelated weather regions simply because many routes are registered nationally.
 const routeMap=new Map();
 getTimetableServices().forEach(service=>{
  if(serviceMode(service)!=="rail")return;
  const key=service.routeId||service.id;if(!key)return;
  const stops=getTransportRouteById(service.routeId)?.stops||service.stops||[];
  if(!routeMap.has(key))routeMap.set(key,{key,mode:"rail",stops:new Set(),service});
  stops.forEach(id=>routeMap.get(key).stops.add(id));
 });
 const candidates=[...routeMap.values()].map(item=>{
  const regions=[...new Set([...item.stops].map(id=>{const n=getTransportNodeById(id);return n?getWeatherAreaForNode(n).key:null;}).filter(Boolean))];
  const warned=regions.filter(region=>getWeatherForRegion(region,dateKey,0).warning);
  return {...item,regions,warned};
 }).filter(item=>item.warned.length);
 const activeRegions=[...new Set(candidates.flatMap(item=>item.warned))].sort();
 if(!activeRegions.length){
  const empty={selected:new Set(),major:false,count:0,region:null,scope:"none"};
  dailyWeatherAffectedRoutesCache.set(dateKey,empty);
  return empty;
 }
 const major=stableGameHash(disruptionSeed+"|"+dateKey+"|major-weather-disaster")%100<12;
 const region=activeRegions[stableGameHash(disruptionSeed+"|"+dateKey+"|regional-weather-area")%activeRegions.length];
 const regionalCandidates=candidates.filter(item=>item.warned.includes(region)).sort((a,b)=>
  stableGameHash(disruptionSeed+"|"+dateKey+"|"+region+"|"+a.key+"|route-order")-
  stableGameHash(disruptionSeed+"|"+dateKey+"|"+region+"|"+b.key+"|route-order"));
 const count=Math.min(regionalCandidates.length,major?3+stableGameHash(disruptionSeed+"|"+dateKey+"|"+region+"|major-count")%4:1+stableGameHash(disruptionSeed+"|"+dateKey+"|"+region+"|weather-count")%2);
 const selected=new Set(regionalCandidates.slice(0,count).map(item=>item.key));
 const result={selected,major,count,region,scope:major?"regional":"local"};
 dailyWeatherAffectedRoutesCache.set(dateKey,result);
 if(dailyWeatherAffectedRoutesCache.size>90)dailyWeatherAffectedRoutesCache.delete(dailyWeatherAffectedRoutesCache.keys().next().value);
 return result;
}
const railPhysicalPathCache=new Map();
function getRailPhysicalPathForService(service){
 if(!service||serviceMode(service)!=="rail")return service?.stops||[];
 const cacheKey=String(service.id||"")+"|"+String(service.routeId||"");
 if(railPhysicalPathCache.has(cacheKey))return railPhysicalPathCache.get(cacheKey);
 const serviceStops=Array.isArray(service.stops)?service.stops:[];
 if(serviceStops.length<2)return serviceStops;
 const ownRoute=getTransportRouteById(service.routeId);
 const basePath=Array.isArray(ownRoute?.stops)&&ownRoute.stops.length>1?ownRoute.stops:serviceStops;
 const containsInOrder=(path,sequence)=>{
  let cursor=0;
  for(const id of sequence){const found=path.indexOf(id,cursor);if(found<0)return false;cursor=found+1;}
  return true;
 };
 const orientedBase=containsInOrder(basePath,serviceStops)?basePath:
  containsInOrder(basePath.slice().reverse(),serviceStops)?basePath.slice().reverse():basePath;
 const candidates=[];
 const routePaths=transportRoutes.filter(route=>route.type==="rail"&&Array.isArray(route.stops)&&route.stops.length>=orientedBase.length);
 for(const route of routePaths){
  for(const path of [route.stops,route.stops.slice().reverse()]){
   let cursor=0,indices=[],matched=true;
   for(const id of orientedBase){const found=path.indexOf(id,cursor);if(found<0){matched=false;break;}indices.push(found);cursor=found+1;}
   if(!matched)continue;
   const corridor=path.slice(indices[0],indices.at(-1)+1);
   candidates.push({path:corridor,routeMatch:route.id===service.routeId});
  }
 }
 candidates.sort((a,b)=>b.path.length-a.path.length||Number(b.routeMatch)-Number(a.routeMatch));
 let result=candidates[0]?.path||orientedBase;
 if(!containsInOrder(result,serviceStops))result=result.slice().reverse();
 if(!containsInOrder(result,serviceStops))result=serviceStops;
 railPhysicalPathCache.set(cacheKey,result);
 if(railPhysicalPathCache.size>2500)railPhysicalPathCache.delete(railPhysicalPathCache.keys().next().value);
 return result;
}
function getAffectedServiceSegmentIndexes(service,affectedSegments){
 const stops=service?.stops||[],path=getRailPhysicalPathForService(service),indexes=[];
 if(stops.length<2||!affectedSegments?.length)return indexes;
 const affected=new Set(affectedSegments);
 // 上下線で物理経路の向きが逆でも、同じ線路区間を正しく停車駅間へ投影する。
 const pathIndexes=stops.map(id=>path.indexOf(id));
 if(pathIndexes.some(index=>index<0))return indexes;
 for(let i=0;i<stops.length-1;i++){
  const start=pathIndexes[i],end=pathIndexes[i+1],step=start<=end?1:-1;
  for(let p=start;p!==end;p+=step){
   const next=p+step;
   if(next<0||next>=path.length)break;
   if(affected.has([path[p],path[next]].sort().join("|"))){indexes.push(i);break;}
  }
 }
 return indexes;
}
let railDisruptionSharingIndex=null;
function getRailDisruptionSharingIndex(){
 if(railDisruptionSharingIndex)return railDisruptionSharingIndex;
 const serviceByRoute=new Map(),routeById=new Map(transportRoutes.map(route=>[route.id,route])),routeOrder=[],routeSegments=new Map(),routesBySegment=new Map();
 getTimetableServices().forEach(service=>{
  if(serviceMode(service)!=="rail")return;
  const id=service.routeId||service.id;
  if(!serviceByRoute.has(id)){serviceByRoute.set(id,service);routeOrder.push(id);}
 });
 routeOrder.forEach(id=>{
  const service=serviceByRoute.get(id),route=routeById.get(id);
  const stops=getRailPhysicalPathForService(service);
  const segments=new Set(stops.slice(1).map((nodeId,index)=>[stops[index],nodeId].sort().join("|")));
  routeSegments.set(id,segments);
  segments.forEach(segment=>{
   if(!routesBySegment.has(segment))routesBySegment.set(segment,[]);
   routesBySegment.get(segment).push(id);
  });
 });
 railDisruptionSharingIndex={serviceByRoute,routeById,routeOrder,routeSegments,routesBySegment};
 return railDisruptionSharingIndex;
}
const transportRunDelayCache=new Map();
const transportMaximumDelayCache=new Map();
function getRailManagementAreaKey(node){
 if(!node)return "不明";
 return getWeatherAreaForNode(node).key||"全国";
}
function getServiceManagementSections(stops){
 const sections=[];
 (stops||[]).forEach(id=>{
  const node=getTransportNodeById(id),area=getRailManagementAreaKey(node);
  let section=sections[sections.length-1];
  if(!section||section.area!==area){section={area,stops:[]};sections.push(section);}
  section.stops.push(id);
 });
 return sections;
}
function getServiceDisruption(service,dateKey=gameDateKey(),visited=new Set()){
 if(!service)return null;
 const disruptionSeed=ensureDisruptionSeed();
 const mode=serviceMode(service),routeKey=service.routeId||service.id;
 const physicalPath=mode==="rail"?getRailPhysicalPathForService(service):[];
 const forwardPathKey=physicalPath.join(">");
 const reversePathKey=physicalPath.slice().reverse().join(">");
 const physicalPathKey=forwardPathKey&&reversePathKey?(forwardPathKey<reversePathKey?forwardPathKey:reversePathKey):routeKey;
 const visitKey=mode==="rail"?"rail:"+physicalPathKey:routeKey;
 const cacheKey=dateKey+"|"+visitKey;
 if(transportDisruptionCache.has(cacheKey))return resolveTransportDisruptionState(transportDisruptionCache.get(cacheKey),dateKey);
 if(visited.has(visitKey)||visited.has(routeKey))return null;
 visited.add(visitKey);visited.add(routeKey);
 const routeInfo=getTransportRouteById(service.routeId);
 const stops=mode==="rail"?physicalPath:(Array.isArray(routeInfo?.stops)&&routeInfo.stops.length>1?routeInfo.stops:(Array.isArray(service.stops)&&service.stops.length?service.stops:[]));
 const managementSections=getServiceManagementSections(stops);
 const daily=getDailyWeatherAffectedRoutes(dateKey);
 const regionalSection=managementSections.find(section=>section.area===daily.region);
 const managementSection=regionalSection||(managementSections.length?managementSections[stableGameHash(disruptionSeed+"|"+dateKey+"|"+routeKey+"|management-area")%managementSections.length]:null);
 const sectionStops=managementSection?.stops?.length>1?managementSection.stops:stops;
 const sectionSegments=new Set(sectionStops.slice(1).map((id,index)=>[sectionStops[index],id].sort().join("|")));
 const regions=[...new Set(sectionStops.map(id=>{const node=getTransportNodeById(id);return node?getWeatherAreaForNode(node).key:null;}).filter(Boolean))];
 const warnedRegions=regions.filter(key=>getWeatherForRegion(key,dateKey,0).warning);
 const weather=warnedRegions.length?getWeatherForRegion(warnedRegions[0],dateKey,0):getWeatherForRegion(regions[0]||"全国",dateKey,0);
 const region=weather.region||warnedRegions[0]||regions[0]||"全国";
 const isLocal=mode==="rail"&&(routeInfo?.speedClass==="local"||/ローカル線|支線/.test(service.name+" "+routeKey));
 const weatherAffected=warnedRegions.includes(daily.region)&&daily.selected.has(routeKey);
 let result=null;
 if(mode==="shinkansen"){
  const technical=stableGameHash(disruptionSeed+"|"+dateKey+"|"+routeKey+"|technical")%100;
  if(technical<4)result={status:"delayed",delayMinutes:10+(stableGameHash(disruptionSeed+"|"+dateKey+"|"+routeKey+"|delay")%4)*10,region,weather:weather.condition,cause:technical===0?"設備点検":"車両点検",routeId:routeKey};
 }else if(mode==="ferry"||mode==="flight"){
  // Marine and aviation disruption is determined only by weather along this service's own route.
  if(warnedRegions.length){
   const severity=weather.condition;
   const roll=stableGameHash(disruptionSeed+"|"+dateKey+"|"+routeKey+"|"+mode+"-weather-impact")%100;
   const suspensionChance=mode==="flight"?(severity==="strongWind"?48:severity==="heavyRain"?24:8):(severity==="strongWind"?58:severity==="heavyRain"?38:12);
   if(roll<suspensionChance)result={status:"suspended",delayMinutes:0,region,weather:severity,cause:weather.warningLabel||"悪天候",routeId:routeKey};
   else if(roll<Math.min(96,suspensionChance+42))result={status:"delayed",delayMinutes:15+(stableGameHash(disruptionSeed+"|"+dateKey+"|"+routeKey+"|"+mode+"-delay")%5)*15,region,weather:severity,cause:weather.warningLabel||"悪天候",routeId:routeKey};
  }
  if(!result){const roll=stableGameHash(disruptionSeed+"|"+dateKey+"|"+routeKey+"|"+mode+"-incident")%100;if(roll<2.2)result={status:"suspended",delayMinutes:0,region,weather:weather.condition,cause:mode==="flight"?"機材点検":"船舶点検",routeId:routeKey,temporary:true,recoveryAt:540+(stableGameHash(disruptionSeed+"|"+dateKey+"|"+routeKey+"|"+mode+"-recovery")%600)};else if(roll<6.5)result={status:"delayed",delayMinutes:15+(stableGameHash(disruptionSeed+"|"+dateKey+"|"+routeKey+"|"+mode+"-incident-delay")%4)*15,region,weather:weather.condition,cause:mode==="flight"?"機材繰り":"港内混雑",routeId:routeKey};}
 }else if(weatherAffected){
  // Two explicit scopes: one local section, or a regional weather event.
  const roll=stableGameHash(disruptionSeed+"|"+dateKey+"|"+routeKey+"|impact-type")%100;
  const regionalEvent=!isLocal&&(daily.scope==="regional"||roll>=70);
  const targetRegion=warnedRegions.slice().sort((a,b)=>String(a).localeCompare(String(b),"ja"))[stableGameHash(disruptionSeed+"|"+dateKey+"|"+routeKey+"|weather-region")%warnedRegions.length];
  const regionalSegments=sectionStops.slice(1).flatMap((id,index)=>{
   const left=getTransportNodeById(sectionStops[index]),right=getTransportNodeById(id);
   const leftArea=left?getWeatherAreaForNode(left).key:"",rightArea=right?getWeatherAreaForNode(right).key:"";
   return leftArea===targetRegion&&rightArea===targetRegion?[[sectionStops[index],id].sort().join("|")]:[];
  });
  const localCandidates=sectionStops.slice(1).flatMap((id,index)=>{
   const left=getTransportNodeById(sectionStops[index]),right=getTransportNodeById(id);
   const leftArea=left?getWeatherAreaForNode(left).key:"",rightArea=right?getWeatherAreaForNode(right).key:"";
   return leftArea===targetRegion||rightArea===targetRegion?[[sectionStops[index],id].sort().join("|")]:[];
  });
  const ordered=localCandidates.slice().sort((a,b)=>stableGameHash(disruptionSeed+"|"+dateKey+"|"+routeKey+"|local-weather-segment|"+a)-stableGameHash(disruptionSeed+"|"+dateKey+"|"+routeKey+"|local-weather-segment|"+b));
  const affectedSegmentKeys=regionalEvent?regionalSegments:(ordered.length?[ordered[0]]:[]);
  if(affectedSegmentKeys.length){
   const suspended=stableGameHash(disruptionSeed+"|"+dateKey+"|"+routeKey+"|weather-status")%100<(regionalEvent?35:25);
   const weatherRecoveryAt=360+240+(stableGameHash(disruptionSeed+"|"+dateKey+"|"+routeKey+"|weather-recovery")%241);
   result={status:suspended?"suspended":"delayed",delayMinutes:suspended?0:10+(stableGameHash(disruptionSeed+"|"+dateKey+"|"+routeKey+"|delay")%5)*10,region:targetRegion,weather:weather.condition,cause:weather.warningLabel,routeId:routeKey,affectedSegmentKeys,disruptionScope:regionalEvent?"regional":"local",affectedRegionKey:targetRegion,...(suspended?{temporary:true,recoveryAt:weatherRecoveryAt}:{})};
  }
 }else if(mode==="rail"){
  // Conventional rail incidents: railway-only causes belong exclusively to rail services.
  const roll=stableGameHash(disruptionSeed+"|"+dateKey+"|"+routeKey+"|incident")%100;
  if(roll<2.2){
   // 脱線は極めてまれな重大事象として扱う。
   const causeRoll=stableGameHash(disruptionSeed+"|"+dateKey+"|"+routeKey+"|cause")%100;
   const cause=causeRoll<2?"脱線":causeRoll<37?"車両故障":causeRoll<72?"信号故障":"人身事故";
   const recoveryRange=["車両故障","信号故障"].includes(cause)?60:120;
   const recoverySpan=["車両故障","信号故障"].includes(cause)?120:240;
   result={status:"suspended",delayMinutes:0,region,weather:weather.condition,cause,routeId:routeKey,temporary:true,recoveryAt:360+recoveryRange+(stableGameHash(disruptionSeed+"|"+dateKey+"|"+routeKey+"|recovery")%(recoverySpan+1))};
  }else if(roll<6.5){
   const cause=["車両点検","人身事故","信号確認"][stableGameHash(disruptionSeed+"|"+dateKey+"|"+routeKey+"|cause")%3];
   // 人身事故は長時間の運転見合わせ・確認を伴う場合があるため、まれに90分超の大幅遅延を発生させる。
   const delayMinutes=cause==="人身事故"?105+(stableGameHash(disruptionSeed+"|"+dateKey+"|"+routeKey+"|major-delay")%6)*5:10+(stableGameHash(disruptionSeed+"|"+dateKey+"|"+routeKey+"|delay")%4)*10;
   result={status:"delayed",delayMinutes,region,weather:weather.condition,cause,routeId:routeKey};
  }
 }else if(mode==="bus"){
  // Bus services are affected by road traffic and road conditions, never railway incidents.
  const roll=stableGameHash(disruptionSeed+"|"+dateKey+"|"+routeKey+"|bus-incident")%100;
  if(roll<1.2){
   const cause=["交通事故による道路規制","道路の通行止め"][stableGameHash(disruptionSeed+"|"+dateKey+"|"+routeKey+"|bus-cause")%2];
   result={status:"suspended",delayMinutes:0,region,weather:weather.condition,cause,routeId:routeKey,temporary:true,recoveryAt:540+(stableGameHash(disruptionSeed+"|"+dateKey+"|"+routeKey+"|bus-recovery")%600)};
  }else if(roll<9){
   const cause=["道路渋滞","交通事故","車両故障","道路工事"][stableGameHash(disruptionSeed+"|"+dateKey+"|"+routeKey+"|bus-cause")%4];
   result={status:"delayed",delayMinutes:10+(stableGameHash(disruptionSeed+"|"+dateKey+"|"+routeKey+"|bus-delay")%5)*10,region,weather:weather.condition,cause,routeId:routeKey};
  }
 }else{
  // Safe generic fallback for any future non-rail transport mode.
  const roll=stableGameHash(disruptionSeed+"|"+dateKey+"|"+routeKey+"|other-incident")%100;
  if(roll<2){
   result={status:"delayed",delayMinutes:10+(stableGameHash(disruptionSeed+"|"+dateKey+"|"+routeKey+"|other-delay")%4)*10,region,weather:weather.condition,cause:"運行設備の点検",routeId:routeKey};
  }
 }
 if(mode==="rail"&&stops.length>1&&result&&!Array.isArray(result.affectedSegmentKeys)){
  let candidates=[];
  for(let i=0;i<stops.length-1;i++){
   const segment=[stops[i],stops[i+1]].sort().join("|");
   if(!sectionSegments.has(segment))continue;
   const left=getTransportNodeById(stops[i]),right=getTransportNodeById(stops[i+1]);
   if(warnedRegions.includes(left?getWeatherAreaForNode(left).key:"")||warnedRegions.includes(right?getWeatherAreaForNode(right).key:""))candidates.push(i);
  }
  if(!candidates.length)candidates=stops.slice(1).map((_,index)=>index).filter(index=>sectionSegments.has([stops[index],stops[index+1]].sort().join("|")));
  if(candidates.length){
   const chosen=candidates[stableGameHash(disruptionSeed+"|"+dateKey+"|"+routeKey+"|incident-segment")%candidates.length];
   result={...result,affectedSegmentKeys:[[stops[chosen],stops[chosen+1]].sort().join("|")]};
  }
 }
 // Cache the route-local event before resolving shared-track effects. This lets
 // overlapping express/local services read the same source event regardless of query order.
 transportDisruptionCache.set(cacheKey,result);
 // Share weather-related suspension/delay across services that traverse the
 // same physical rail section, even when their timetable route IDs differ.
 if(mode==="rail"&&stops.length>1){
  const serviceSegments=new Set(stops.slice(1).map((id,index)=>[stops[index],id].sort().join("|")));
  let shared=null;
  const sharingIndex=getRailDisruptionSharingIndex();
  const overlappingRoutes=new Set();
  serviceSegments.forEach(segment=>(sharingIndex.routesBySegment.get(segment)||[]).forEach(id=>overlappingRoutes.add(id)));
  // Preserve the original candidate order: selected weather routes first, then timetable route order.
  const candidateRouteIds=[...daily.selected,...sharingIndex.routeOrder].filter((id,index,list)=>id!==routeKey&&overlappingRoutes.has(id)&&list.indexOf(id)===index);
  const routeOrderIndex=new Map(sharingIndex.routeOrder.map((id,index)=>[id,index]));
  const isExpressService=item=>["limited-express","sleeper-express"].includes(item?.kind);
  candidateRouteIds.sort((a,b)=>{
   const aService=sharingIndex.serviceByRoute.get(a),bService=sharingIndex.serviceByRoute.get(b);
   const aCross=isExpressService(service)!==isExpressService(aService)?1:0;
   const bCross=isExpressService(service)!==isExpressService(bService)?1:0;
   return bCross-aCross||(routeOrderIndex.get(a)??9999)-(routeOrderIndex.get(b)??9999);
  });
  for(const affectedRouteId of candidateRouteIds.slice(0,4)){
   if(visited.size>=4)break;
   const affectedService=sharingIndex.serviceByRoute.get(affectedRouteId);
   if(!affectedService)continue;
   const affectedPath=getRailPhysicalPathForService(affectedService);
   const affectedForward=affectedPath.join(">"),affectedReverse=affectedPath.slice().reverse().join(">");
   const affectedVisitKey="rail:"+(affectedForward<affectedReverse?affectedForward:affectedReverse);
   const affectedCacheKey=dateKey+"|"+affectedVisitKey;
   const sourceAlreadyResolved=transportDisruptionCache.has(affectedCacheKey);
   if((visited.has(affectedVisitKey)||visited.has(affectedRouteId))&&!sourceAlreadyResolved)continue;
   // Reuse an existing incident only on identical physical track sections.
   // This prevents a route-wide or multi-route cascade from being invented.
   const nextVisited=new Set(visited);nextVisited.add(visitKey);nextVisited.add(routeKey);
   const sourceDisruption=getServiceDisruption(affectedService,dateKey,nextVisited);
   if(!sourceDisruption)continue;
   const sourceSegments=Array.isArray(sourceDisruption.affectedSegmentKeys)?sourceDisruption.affectedSegmentKeys:[];
   const sharedSegments=sourceSegments.filter(segment=>serviceSegments.has(segment));
   if(!sharedSegments.length)continue;
   shared={...sourceDisruption,routeId:routeKey,affectedSegmentKeys:sharedSegments,sharedPhysicalSection:true};
   if(shared.status==="suspended")break;
  }
  if(shared)result=shared;
 }
 if(mode==="shinkansen"&&result&&!Array.isArray(result.affectedSegmentKeys)){
  const candidates=sectionStops.slice(1).map((id,index)=>[sectionStops[index],id].sort().join("|"));
  if(candidates.length){
   const selected=candidates[stableGameHash(disruptionSeed+"|"+dateKey+"|"+routeKey+"|shinkansen-section")%candidates.length];
   result={...result,affectedSegmentKeys:[selected],managementArea:managementSection?.area||""};
  }
 }
 
 transportDisruptionCache.set(cacheKey,result);
 if(transportDisruptionCache.size>5000)transportDisruptionCache.delete(transportDisruptionCache.keys().next().value);
 return resolveTransportDisruptionState(result,dateKey);
}
function resolveTransportDisruptionState(disruption,dateKey){
 if(!disruption?.temporary)return disruption;
 const dayOffset=Math.round((new Date(dateKey+"T00:00:00Z")-new Date(gameDateKey()+"T00:00:00Z"))/86400000);
 const minute=dayOffset===0?demoGame.minutes%1440:dayOffset>0?0:1440;
 if(minute<disruption.recoveryAt)return disruption;
 const elapsed=minute-disruption.recoveryAt;
 if(elapsed>=180)return null;
 return {...disruption,status:"delayed",delayMinutes:Math.max(5,25-Math.floor(elapsed/15)*2),recovered:true};
}
function getRunDelayMinutes(disruption,stopIndex,service=null,runId="",dateKey=gameDateKey()){
 const initial=Math.max(0,Number(disruption?.delayMinutes)||0);
 if(!initial)return 0;
 const serviceKey=service?.id||service?.routeId||disruption?.routeId||"service";
 const segmentKey=Array.isArray(disruption?.affectedSegmentKeys)?disruption.affectedSegmentKeys.join(","):"";
 const cacheKey=dateKey+"|"+serviceKey+"|"+String(runId||"default")+"|"+Number(stopIndex||0)+"|"+initial+"|"+segmentKey;
 if(transportRunDelayCache.has(cacheKey))return transportRunDelayCache.get(cacheKey);
 const remember=value=>{
  transportRunDelayCache.set(cacheKey,value);
  if(transportRunDelayCache.size>100000)transportRunDelayCache.delete(transportRunDelayCache.keys().next().value);
  return value;
 };
 const variation=stableGameHash(ensureDisruptionSeed()+"|"+dateKey+"|"+serviceKey+"|"+String(runId||"default")+"|train-delay")%21-10;
 const trainDelay=Math.max(5,Math.min(150,Math.round((initial+variation)/5)*5));
 const affected=Array.isArray(disruption?.affectedSegmentKeys)?disruption.affectedSegmentKeys:[];
 if(affected.length&&Array.isArray(service?.stops)){
  const indexes=getAffectedServiceSegmentIndexes(service,affected);
  if(!indexes.length)return remember(0);
  const index=Number(stopIndex)||0;
  const nearest=Math.min(...indexes.map(value=>Math.abs(index-value)));
  if(nearest>2)return remember(0);
  const segmentIndex=indexes.reduce((best,value)=>Math.abs(value-index)<Math.abs(best-index)?value:best,indexes[0]);
  const offset=index-segmentIndex;
  const factor=offset<0?Math.max(.2,1+offset*.35):offset===0?.65:Math.max(0,1-(offset-1)*.35);
  return remember(factor>0?Math.max(5,Math.round(trainDelay*factor/5)*5):0);
 }
 return remember(Math.max(5,trainDelay-Math.max(0,Number(stopIndex)||0)*2));
}
function getMaximumServiceDelayMinutes(disruption,service,dateKey=gameDateKey()){
 if(!disruption||disruption.status!=="delayed")return 0;
 const serviceKey=service?.id||service?.routeId||disruption.routeId||"service";
 const cacheKey=dateKey+"|"+serviceKey+"|"+Number(disruption.delayMinutes||0)+"|"+(disruption.affectedSegmentKeys||[]).join(",");
 if(transportMaximumDelayCache.has(cacheKey))return transportMaximumDelayCache.get(cacheKey);
 const dayOffset=Math.round((new Date(dateKey+"T00:00:00Z")-new Date(gameDateKey()+"T00:00:00Z"))/86400000);
 const dayStart=(Math.floor(demoGame.minutes/1440)+dayOffset)*1440;
 const runs=getTransportServiceRunsForDay(service,dayStart);
 // 区間限定の遅延は、影響区間の次駅まで進んだ時点の遅延を最大値として表示する。
 const affected=Array.isArray(disruption.affectedSegmentKeys)?disruption.affectedSegmentKeys:[];
 const affectedStopIndexes=affected.length&&Array.isArray(service?.stops)
  ?service.stops.slice(1).flatMap((id,index)=>affected.includes([service.stops[index],id].sort().join("|"))?[index+1]:[])
  :[0];
 const getRunMaximum=run=>affectedStopIndexes.reduce((value,index)=>Math.max(value,getRunDelayMinutes(disruption,index,service,run?.id||"",dateKey)),0);
 const maximum=runs.reduce((value,run)=>Math.max(value,getRunMaximum(run)),getRunMaximum(null));
 transportMaximumDelayCache.set(cacheKey,maximum);
 if(transportMaximumDelayCache.size>5000)transportMaximumDelayCache.delete(transportMaximumDelayCache.keys().next().value);
 return maximum;
}
function getDisruptionStatusLabel(disruption,english=false,service=null,dateKey=gameDateKey()){
 if(!disruption)return "";
 if(disruption.status==="suspended"){
  if(Number.isFinite(Number(disruption.recoveryAt)))return english?"Service suspended · Expected to resume "+formatClock(disruption.recoveryAt):"運転見合わせ（運転再開見込み "+formatClock(disruption.recoveryAt)+"）";
  return english?"Suspended":"運休";
 }
 const maximum=getMaximumServiceDelayMinutes(disruption,service||disruption.service,dateKey)||Number(disruption.delayMinutes)||0;
 if(maximum>90)return english?"Major delay · max "+maximum+" min":"大幅遅延（最大"+maximum+"分）";
 return english?"Delayed · max "+maximum+" min":"最大"+maximum+"分遅延";
}
let transportDisruptionsForNodeCache=null;
function getTransportDisruptionsForNode(node=getCurrentNode()){
 if(!node)return [];
 const services=getTimetableServicesForNode(node.id),now=demoGame.minutes,dateKey=gameDateKey(),seed=demoGame.disruptionSeed;
 const cached=transportDisruptionsForNodeCache;
 if(cached&&cached.nodeId===node.id&&cached.now===now&&cached.dateKey===dateKey&&cached.seed===seed&&cached.services===services)return cached.value.slice();
 const unique=new Map();
 services.forEach(service=>{
  const key=service.routeId||service.id,disruption=getServiceDisruption(service);if(!disruption)return;
  const affected=Array.isArray(disruption.affectedSegmentKeys)?disruption.affectedSegmentKeys:[];
  if(affected.length){
   const routeStops=getRailPhysicalPathForService(service);
   const index=routeStops.indexOf(node.id);
   const nearby=affected.some(segment=>{
    const parts=segment.split("|"),a=routeStops.indexOf(parts[0]),b=routeStops.indexOf(parts[1]);
    // 表示対象は影響区間の両端駅だけ。隣接区間の駅へ運休情報を広げない。
    return a>=0&&b>=0&&(index===a||index===b);
   });
   if(!nearby)return;
  }
  if(unique.has(key))return;
  const routeName=getTransportRouteById(service.routeId)?.name||service.name;
  unique.set(key,{...disruption,service,routeName,mode:serviceMode(service)});
 });
 const value=[...unique.values()].sort((a,b)=>a.routeName.localeCompare(b.routeName,"ja"));
 transportDisruptionsForNodeCache={nodeId:node.id,now,dateKey,seed,services,value};
 return value.slice();
}
function getNationalTransportDisruptions(){
 const unique=new Map();
 getTimetableServices().forEach(service=>{
  if(!["rail","shinkansen"].includes(serviceMode(service)))return;
  const key=service.routeId||service.id;if(unique.has(key))return;
  const disruption=getServiceDisruption(service);if(!disruption)return;
  const route=getTransportRouteById(service.routeId),stops=getRailPhysicalPathForService(service).map(id=>getTransportNodeById(id)).filter(Boolean);
  const affected=Array.isArray(disruption.affectedSegmentKeys)?disruption.affectedSegmentKeys:[];
  let from=null,to=null;
  if(affected.length){
   const matches=[];
   for(let i=0;i<stops.length-1;i++){
    const segment=[stops[i].id,stops[i+1].id].sort().join("|");
    if(affected.includes(segment))matches.push(i);
   }
   if(matches.length){from=stops[matches[0]];to=stops[matches[matches.length-1]+1];}
  }else{
   const region=disruption.region;
   const matching=stops.filter(node=>getWeatherAreaForNode(node).key===region);
   from=matching[0]||null;to=matching[matching.length-1]||null;
  }
  // 影響区間を路線上に特定できない場合、全線運休のように見せず一覧から除外する。
  if(!from||!to)return;
  unique.set(key,{...disruption,service,routeName:route?.name||service.name,mode:serviceMode(service),sectionFrom:from?.name||"",sectionTo:to?.name||""});
 });
 return [...unique.values()].sort((a,b)=>(a.status==="suspended"?0:1)-(b.status==="suspended"?0:1)||a.routeName.localeCompare(b.routeName,"ja"));
}
function renderNationalTransportDisruptions(){
 const english=state.language==="en",items=getNationalTransportDisruptions();
 const rows=items.map(item=>{
  const status=getDisruptionStatusLabel(item,english,item.service);
  const causes={"大雨":"Heavy rain","大雪":"Heavy snow","強風":"Strong wind","人身事故":"Passenger incident","車両点検":"Vehicle inspection","信号確認":"Signal check","設備点検":"Equipment inspection"};
  const cause=english?(causes[item.cause]||item.cause):item.cause;
  return '<article class="national-disruption-row '+(item.status==="suspended"?"is-suspended":"is-delayed")+'"><div class="national-disruption-main"><strong>'+escapeGameText(item.routeName)+'</strong><b>'+status+'</b></div><div class="national-disruption-section"><span>'+(english?"Affected section":"影響区間")+'</span><strong>'+escapeGameText(item.sectionFrom||"")+' ～ '+escapeGameText(item.sectionTo||"")+'</strong></div><div class="national-disruption-meta"><span>'+(english?"Cause: ":"原因：")+escapeGameText(cause)+'</span><small>'+escapeGameText(String(item.region||"").replace("::","・"))+' · '+weatherConditionLabel(item.weather,english)+'</small></div></article>';
 }).join("");
 const body='<div class="setup-progress">NATIONAL TRANSPORT STATUS</div><h1>'+(english?"Nationwide Rail Status":"全国の運休・遅延情報")+'</h1><p class="game-lead">'+(english?"Simulated in-game service information. Weather-related incidents follow the in-game forecast.":"全国の鉄道路線の運休・遅延状況を一覧で確認できます。天候による影響はゲーム内の天気予報と連動します。")+'</p><div class="national-disruption-list">'+(rows||'<div class="game-panel"><strong>'+(english?"No service disruptions":"現在、運休・遅延情報はありません")+'</strong></div>')+'</div><p class="muted">'+(english?"This is a game simulation, not real-world service information.":"※ ゲーム内のシミュレーション情報です。実際の運行情報ではありません。")+'</p>';
 renderGameFrame(english?"Nationwide Rail Status":"全国の運休・遅延情報",body,"拠点に戻る",renderStationScreen);
}
function renderTransportDisruptionNotice(node=getCurrentNode(),compact=false){
 const disruptions=getTransportDisruptionsForNode(node);if(!disruptions.length)return "";
 const english=state.language==="en";
 const rows=disruptions.slice(0,compact?2:8).map(item=>{
  const status=item.expressOnlyDelay?(english?"Delay reported":"遅延あり"):getDisruptionStatusLabel(item,english,item.service);
  const impactArea=String(item.region||"").replace("::","・");
  const details=item.expressOnlyDelay?"":(item.cause?'<small class="disruption-impact-area">原因：'+escapeGameText(item.cause)+'</small>':"")+(impactArea?'<small class="disruption-impact-area">影響地域：'+escapeGameText(impactArea)+'（'+weatherConditionLabel(item.weather,english)+'）</small>':"");
  return '<li><strong>'+escapeGameText(item.routeName)+'</strong>：'+status+details+'</li>';
 }).join("");
 const heading=english?"Transport service alerts":"交通機関の運行情報";
 const summary=english?"There are delayed or suspended routes at this hub. Check the timetable for details.":"遅延または運休している路線があります。時刻表から詳細を確認してください。";
 return '<div class="game-panel transport-disruption-notice'+(compact?' is-compact':'')+'" role="alert"><strong>⚠ '+heading+'</strong><p>'+summary+'</p><ul>'+rows+'</ul>'+(disruptions.length>(compact?2:8)?'<small>'+(english?"And ":"ほか")+(disruptions.length-(compact?2:8))+(english?" more":"路線")+'</small>':"")+'</div>';
}

function recordCurrentEnvironmentEvents(node){
 if(!node)return false;
 if(!Array.isArray(demoGame.loggedEnvironmentEventKeys))demoGame.loggedEnvironmentEventKeys=[];
 let changed=false;
 const dateKey=gameDateKey(),weatherArea=getWeatherAreaForNode(node),weather=getWeatherForRegion(weatherArea.key,dateKey,demoGame.minutes,node);
 if(["rain","heavyRain","snow","heavySnow"].includes(weather.condition)){
  const key="weather:"+dateKey+":"+weatherArea.key;
  if(!demoGame.loggedEnvironmentEventKeys.includes(key)){
   demoGame.loggedEnvironmentEventKeys.push(key);
   recordTravelLog("event",{title:"天候",detail:weatherArea.label+"："+weatherConditionLabel(weather.condition),eventType:"weather"});
   changed=true;
  }
 }
 getTransportDisruptionsForNode(node).forEach(item=>{
  const key="disruption:"+dateKey+":"+item.routeId;
  if(demoGame.loggedEnvironmentEventKeys.includes(key))return;
  demoGame.loggedEnvironmentEventKeys.push(key);
  const status=getDisruptionStatusLabel(item,false,item.service);
  recordTravelLog("event",{title:"交通トラブル",detail:item.routeName+"："+status,eventType:"disruption",routeId:item.routeId});
  changed=true;
 });
 return changed;
}
let timetableServicesCache=null;

let timetableServicesByStopCache=null;
function getTimetableServices() {
  if(!timetableServicesCache)timetableServicesCache=transportServices.flatMap(splitLongLocalService);
  return timetableServicesCache;
}
// Build a stop index once so hub screens only inspect services that actually call here.
function getTimetableServicesForNode(nodeId){
 const services=getTimetableServices();
 if(!timetableServicesByStopCache||timetableServicesByStopCache.services!==services){
  const byStop=new Map();
  services.forEach(service=>(service.stops||[]).forEach(id=>{
   if(!byStop.has(id))byStop.set(id,[]);
   byStop.get(id).push(service);
  }));
  timetableServicesByStopCache={services,byStop};
 }
 return timetableServicesByStopCache.byStop.get(nodeId)||[];
}
function getAvailableRouteGroups() {
 const current=getCurrentNode();if(!current)return [];
 const services=getTimetableServices();
 const groups=new Map();
 const ordered=services.filter(service=>serviceMode(service)!=="taxi"&&service.stops?.includes(current.id)).slice().sort((a,b)=>{
  const ai=Math.max(0,a.stops.indexOf(current.id)),bi=Math.max(0,b.stops.indexOf(current.id));
  return serviceIntervalMinutes(a,ai)-serviceIntervalMinutes(b,bi)||String(a.id).localeCompare(String(b.id),"ja");
 });
 ordered.forEach(service=>{
  const fromIndex=service.stops.indexOf(current.id);if(fromIndex<0||fromIndex>=service.stops.length-1)return;
  const route=transportRoutes.find(x=>x.id===service.routeId),name=route?.name||service.name,type=serviceMode(service),key=type+":"+name;
  if(!groups.has(key))groups.set(key,{id:key,name,type,directions:{out:[],back:[]}});
  const direction=serviceDirection(service),serviceDayEnd=getTransportServiceDisplayEnd(current,services,service);
  const occupied=groups.get(key).directions[direction];
  let cursor=demoGame.minutes;
  for(let count=0;count<2;count++){
   let next=getNextDeparture(service,fromIndex,cursor,serviceDayEnd);if(!next)break;
   for(let attempt=0;attempt<6;attempt++){
    const conflict=occupied.find(item=>Math.abs(item.departure-next.departure)<3);
    if(!conflict)break;
    cursor=conflict.departure+3;
    next=getNextDeparture(service,fromIndex,cursor,serviceDayEnd);
    if(!next)break;
   }
   if(!next)break;
   if(occupied.some(item=>Math.abs(item.departure-next.departure)<3)){cursor=next.departure+1;continue;}
   const maxIndex=getMaxServiceStopIndex(service,fromIndex,next.departure);
   if(maxIndex>fromIndex)occupied.push({service,fromIndex,...next,maxIndex});
   cursor=next.departure+1;
  }
 });
 return [...groups.values()].map(group=>{
  for(const direction of ["out","back"]){
   const seen=new Set();
   group.directions[direction]=group.directions[direction].filter(item=>{
    const key=item.departure+":"+item.service.id;
    if(seen.has(key))return false;seen.add(key);return true;
   }).sort((a,b)=>a.departure-b.departure).slice(0,2);
  }
  return group;
 }).filter(group=>group.directions.out.length||group.directions.back.length).sort((a,b)=>{
  const at=Math.min(...["out","back"].flatMap(direction=>a.directions[direction].map(item=>item.departure)));
  const bt=Math.min(...["out","back"].flatMap(direction=>b.directions[direction].map(item=>item.departure)));
  return at-bt;
 });
}
function journeyStopNames(journey) {
  return journey.service.stops.slice(journey.fromIndex,journey.toIndex+1)
    .map(id=>transportNodes.find(node=>node.id===id)?.name||id);
}
function transportModeIcon(type){return ({rail:"train",shinkansen:"train",bus:"bus",ferry:"ship",flight:"plane"})[type]||"train";}
function getShinkansenSpeedCategory(service){
 const type=service.shinkansenType,name=String(service.displayName||service.name||"");
 if(type==="fast"||/のぞみ|みずほ|はやぶさ|かがやき/.test(name))return "fast";
 if(type==="semi-fast"||/ひかり|さくら|やまびこ|はくたか|こまち|つばさ|とき/.test(name))return "semi";
 return "local";
}
function isBoardingChoiceMatch(service,choice){
 const mode=serviceMode(service),kind=service.kind;
 if(choice==="rail")return mode==="rail"&&!["limited-express","sleeper-express"].includes(kind);
 if(choice==="limited-express")return mode==="rail"&&["limited-express","sleeper-express"].includes(kind);
 if(choice==="shinkansen")return mode==="shinkansen";
 if(choice.startsWith("shinkansen-service:"))return mode==="shinkansen"&&String(service.displayName||service.name||"")===decodeURIComponent(choice.slice("shinkansen-service:".length));
 if(choice==="shinkansen-fast")return mode==="shinkansen"&&getShinkansenSpeedCategory(service)==="fast";
 if(choice==="shinkansen-semi")return mode==="shinkansen"&&getShinkansenSpeedCategory(service)==="semi";
 if(choice==="shinkansen-local")return mode==="shinkansen"&&getShinkansenSpeedCategory(service)==="local";
 return mode===choice;
}
function getStationTransportChoices(){
 const n=getCurrentNode();if(!n)return [];
 // The category screen only needs to know whether a route serves this station.
 // Do not calculate disruptions or scan future departures for every service here.
 const services=getTimetableServicesForNode(n.id);
 const available=choice=>services.some(service=>{
  if(!isBoardingChoiceMatch(service,choice))return false;
  const stops=service.stops||[],from=stops.indexOf(n.id);
  return from>=0&&from<stops.length-1;
 });
 const choices=[
  {id:"rail",label:"在来線",description:"普通・快速など",icon:"train"},
  {id:"limited-express",label:"特急",description:"列車名・方面別に表示",icon:"train"},
  {id:"shinkansen",label:"新幹線",description:"次に列車の種別を選択",icon:"train"},
  {id:"bus",label:"バス",icon:"bus"},
  {id:"ferry",label:"船・フェリー",icon:"ship"},
  {id:"flight",label:"飛行機",icon:"plane"},
  {id:"walk",label:"徒歩連絡",icon:"footprints"}
 ];
 return choices.filter(choice=>available(choice.id));
}
function renderBoardingScreen(selectedMode=null,availableChoices=null){
 const choices=availableChoices||getStationTransportChoices(),buttons=choices.map(choice=>'<button class="transport-mode-choice '+(selectedMode===choice.id?'is-selected':'')+'" data-transport-mode="'+choice.id+'">'+gameIcon(choice.icon,24)+'<span class="transport-choice-copy"><strong>'+escapeGameText(choice.label)+'</strong><small>'+escapeGameText(choice.description||"")+'</small></span></button>').join("");
 if(!choices.length){
  renderGameFrame("公共交通機関に乗る",'<div class="game-panel"><p>本日の公共交通機関はすべて終了しました。</p><p class="muted">翌日の始発便は表示されません。翌朝まで休むか、タクシーなどを利用してください。</p></div>',"駅に戻る",renderStationScreen);
  return;
 }
 if(!selectedMode||(!choices.some(choice=>choice.id===selectedMode)&&!selectedMode.startsWith("shinkansen-service:"))){
  renderGameFrame("公共交通機関に乗る",'<p class="game-lead">利用する交通機関を選択してください。</p><div class="transport-mode-grid">'+buttons+'</div>');
  document.querySelectorAll("[data-transport-mode]").forEach(button=>button.addEventListener("click",()=>runWithTravelLoading("transport","交通機関を読み込み中",()=>renderBoardingScreen(button.dataset.transportMode,choices))));
  return;
 }
 if(selectedMode&&(["rail","limited-express","shinkansen","shinkansen-fast","shinkansen-semi","shinkansen-local"].includes(selectedMode)||selectedMode.startsWith("shinkansen-service:"))){
  const station=getCurrentNode(),services=station?getTimetableServicesForNode(station.id):[];
  if(!hasTrainDepartureToday(station,services,service=>isBoardingChoiceMatch(service,selectedMode))){
   renderGameFrame("公共交通機関に乗る",'<div class="game-panel train-closed-notice"><p>本日の電車は終了しました。</p></div>');
   return;
  }
 }
 if(selectedMode==="shinkansen"){
  const station=getCurrentNode(),services=getTimetableServicesForNode(station.id);
  const availableNames=[...new Set(services.filter(service=>{
   if(serviceMode(service)!=="shinkansen")return false;
   const from=service.stops.indexOf(station.id);return from>=0&&from<service.stops.length-1;
  }).map(service=>String(service.displayName||service.name||"新幹線")))].sort((a,b)=>a.localeCompare(b,"ja"));
  if(availableNames.length===1){
   renderBoardingScreen("shinkansen-service:"+encodeURIComponent(availableNames[0]),choices);
   return;
  }
  const typeButtons=availableNames.map(name=>'<button class="transport-mode-choice" data-transport-mode="shinkansen-service:'+encodeURIComponent(name)+'">'+gameIcon("train",24)+'<span class="transport-choice-copy"><strong>'+escapeGameText(name)+'</strong><small>この列車の発車便を表示</small></span></button>').join("");
  renderGameFrame("新幹線の列車を選択",'<p class="game-lead">乗車する新幹線を選択してください。</p><div class="transport-mode-grid">'+(typeButtons||'<div class="game-panel"><p>現在利用できる列車はありません。</p></div>')+'</div><div class="boarding-return-row"><button class="game-outline-button" id="boarding-return-types">交通機関の選択に戻る</button></div>');
  document.querySelectorAll("[data-transport-mode]").forEach(button=>button.addEventListener("click",()=>runWithTravelLoading("transport","交通機関を読み込み中",()=>renderBoardingScreen(button.dataset.transportMode,choices))));
  document.getElementById("boarding-return-types")?.addEventListener("click",()=>renderBoardingScreen());
  return;
 }
 const current=getCurrentNode(),stationServices=getTimetableServicesForNode(current.id);
 const groups=new Map(),journeys=[],boardingOccupancy=new Map();
 stationServices.filter(service=>isBoardingChoiceMatch(service,selectedMode)).sort((a,b)=>serviceIntervalMinutes(a,Math.max(0,a.stops.indexOf(current.id)))-serviceIntervalMinutes(b,Math.max(0,b.stops.indexOf(current.id)))).forEach(service=>{
  const fromIndex=service.stops.indexOf(current.id);
  if(fromIndex<0||fromIndex>=service.stops.length-1)return;
  const route=transportRoutes.find(item=>item.id===service.routeId);
  const trainType=selectedMode==="limited-express"?(service.displayName||service.name):"";
  const groupKey=String(service.routeId||service.id)+":"+serviceDirection(service)+":"+trainType;
  const disruption=getServiceDisruption(service),serviceDayEnd=getTransportServiceDisplayEnd(current,stationServices,service);
  if(!groups.has(groupKey))groups.set(groupKey,{key:groupKey,name:route?.name||service.name,routeId:service.routeId,direction:serviceDirection(service),trainType,disruption,items:[]});
  let cursor=demoGame.minutes;
  const occupancyKey=String(service.routeId||service.id)+":"+serviceDirection(service);
  if(!boardingOccupancy.has(occupancyKey))boardingOccupancy.set(occupancyKey,[]);
  for(let count=0;count<2;count++){
   let next=getNextDeparture(service,fromIndex,cursor,serviceDayEnd);
   if(!next)break;
   for(let attempt=0;attempt<20;attempt++){
    const conflict=boardingOccupancy.get(occupancyKey).find(item=>Math.abs(item.departure-next.departure)<3);
    if(!conflict)break;
    cursor=conflict.departure+3;
    next=getNextDeparture(service,fromIndex,cursor,serviceDayEnd);
    if(!next)break;
   }
   if(!next)break;
   if(boardingOccupancy.get(occupancyKey).some(item=>Math.abs(item.departure-next.departure)<3)){cursor=next.departure+1;continue;}
   const maxIndex=getMaxServiceStopIndex(service,fromIndex,next.departure);
   if(maxIndex>fromIndex){
    const terminal=transportNodes.find(node=>node.id===service.stops[maxIndex]);
    groups.get(groupKey).items.push({service,fromIndex,...next,maxIndex,terminal,routeName:route?.name||service.name,groupKey});
    boardingOccupancy.get(occupancyKey).push({departure:next.departure,service});
   }
   cursor=next.departure+1;
  }
 });
 const compare=(a,b)=>a.departure-b.departure||String(a.service.name).localeCompare(String(b.service.name),"ja");
 groups.forEach(group=>{
  const seen=new Set();
  group.items=group.items.sort(compare).filter(item=>{
   const key=item.departure+":"+item.service.id;
   if(seen.has(key))return false;
   seen.add(key);return true;
  }).slice(0,3);
 });
 const orderedGroups=[...groups.values()].filter(group=>group.items.length||group.disruption?.status==="suspended").sort((a,b)=>{
  if(a.items.length&&b.items.length)return compare(a.items[0],b.items[0]);
  if(a.items.length)return -1;
  if(b.items.length)return 1;
  return a.name.localeCompare(b.name,"ja");
 });
 const groupCards=orderedGroups.map(group=>{
  const statusLabel=group.disruption?.status==="suspended"?(group.items.length?(state.language==="en"?"Short-turn service · ":"区間運転・")+getDisruptionStatusLabel(group.disruption,state.language==="en",group.items[0]?.service):getDisruptionStatusLabel(group.disruption,state.language==="en",group.items[0]?.service)):group.disruption?.status==="delayed"?getDisruptionStatusLabel(group.disruption,state.language==="en",group.items[0]?.service):"";
  if(group.disruption?.status==="suspended"&&!group.items.length){
   const direction=(group.name||"")+" "+(/山手線/.test(group.name||"")?(group.direction==="back"?"内回り":"外回り"):getRouteDirectionLabel(group.routeId,group.direction));
   return '<section class="line-departure-group is-disrupted"><header><strong>'+direction+'</strong><span>'+escapeGameText(group.name)+'</span><b class="line-departure-delay">'+escapeGameText(getDisruptionStatusLabel(group.disruption,state.language==="en",group.items[0]?.service))+'</b></header></section>';
  }
  const first=group.items[0],journeyIndex=journeys.push(first)-1;
  const from=first.fromIndex,to=first.maxIndex;
  const destinations=first.service.stops.slice(from+1,to+1).map((id,index)=>({node:transportNodes.find(node=>node.id===id),index:from+index+1})).filter(entry=>entry.node);
  const estimate=travelEstimate(first.service,from,to);
  const destinationOptions=destinations.map(entry=>'<option value="'+entry.index+'">'+escapeGameText(entry.node.name)+'</option>').join("");
  const directionSequences=group.items.map(item=>item.service.stops.slice(item.fromIndex+1));
  let commonDirectionStops=directionSequences[0]||[];
  for(let stopIndex=0;stopIndex<commonDirectionStops.length;stopIndex++){
   if(!directionSequences.every(sequence=>sequence[stopIndex]===commonDirectionStops[stopIndex])){commonDirectionStops=commonDirectionStops.slice(0,stopIndex);break;}
  }
  const directionTarget=transportNodes.find(node=>node.id===(commonDirectionStops.at(-1)||first.service.stops[first.service.stops.length-1]));
  const loopDirection=first.service.loopDirection;
  const loopDirectionLabel=state.language==="en"?(loopDirection==="外回り"?"Outer loop":"Inner loop"):loopDirection;
  const loopTarget=transportNodes.find(node=>node.id===first.service.stops[from+1]);
  const isWalkingLink=serviceMode(first.service)==="walk"&&first.service.routeId==="sannomiya-terminal-walk";
  const directionLabel=isWalkingLink?group.name:group.name+" "+(first.service.loopDirection||getServiceDirectionLabel(first.service));
  const trainName=first.service.displayName||serviceKindLabel(first.service.kind,first.service);
  const waitLabel=isWalkingLink
   ?(state.language==="en"?"Start walking link · "+first.waitMinutes+" min":"連絡開始まで待つ（約"+first.waitMinutes+"分）")
   :(state.language==="en"?"Wait for this train · "+first.waitMinutes+" min":"この列車まで待つ（約"+first.waitMinutes+"分）");
  const waitButton=first.waitMinutes>0
   ?'<button class="game-outline-button line-departure-wait" data-boarding-wait="'+journeyIndex+'">'+escapeGameText(waitLabel)+'</button>'
   :'<span class="line-departure-ready">'+(isWalkingLink?"すぐに連絡可能":"まもなく発車")+'</span>';
  const main='<div class="line-departure-item is-boardable"><div class="line-departure-main"><strong class="line-departure-time">'+formatClock(first.departure)+'</strong><span class="service-kind-badge kind-'+serviceBadgeClass(first.service.kind,first.service)+'">'+escapeGameText(serviceKindLabel(first.service.kind,first.service))+'</span><span class="line-departure-train">'+escapeGameText(trainName)+'</span><span class="line-departure-destination">行先 '+escapeGameText(first.terminal?.name||"")+'</span></div><div class="line-departure-action"><label for="boarding-destination-'+journeyIndex+'">降車駅</label><select class="route-destination-select" id="boarding-destination-'+journeyIndex+'">'+destinationOptions+'</select><button class="route-select" data-boarding-journey="'+journeyIndex+'">'+(isWalkingLink?"徒歩連絡を開始":"この列車に乗る")+'</button><small>所要 約'+estimate.minutes+'分 · ¥'+estimate.fare.toLocaleString("ja-JP")+(estimate.passDiscount>0?" · パス割引 -¥"+estimate.passDiscount.toLocaleString("ja-JP"):"")+'</small></div><div class="line-departure-wait-row">'+waitButton+'</div></div>';
  const later=group.items.slice(1).map((item,index)=>{
   const laterWaitMinutes=Math.max(0,item.departure-demoGame.minutes);
   const laterIndex=journeys.push({...item,waitMinutes:laterWaitMinutes})-1;
   const laterTrainName=item.service.displayName||serviceKindLabel(item.service.kind,item.service);
   const laterIsWalkingLink=serviceMode(item.service)==="walk"&&item.service.routeId==="sannomiya-terminal-walk";
   const laterWaitLabel=laterIsWalkingLink
    ?(state.language==="en"?"Start walking link · "+laterWaitMinutes+" min":"連絡開始まで進む（約"+laterWaitMinutes+"分）")
    :(state.language==="en"?"Advance to departure · "+laterWaitMinutes+" min":"発車時刻まで進む（約"+laterWaitMinutes+"分）");
   const laterAction=laterWaitMinutes>0
    ?'<button class="game-outline-button line-departure-wait" data-boarding-wait="'+laterIndex+'">'+escapeGameText(laterWaitLabel)+'</button>'
    :'<span class="line-departure-ready">'+(laterIsWalkingLink?"すぐに連絡可能":"まもなく発車")+'</span>';
   return '<div class="line-departure-next"><div class="line-departure-next-main"><span>'+(index===0?"次発":"次々発")+'</span><strong>'+formatClock(item.departure)+'</strong><span class="service-kind-badge kind-'+serviceBadgeClass(item.service.kind,item.service)+'">'+escapeGameText(serviceKindLabel(item.service.kind,item.service))+'</span><b>'+escapeGameText(laterTrainName)+'</b><small>行先 '+escapeGameText(item.terminal?.name||"")+'</small></div><div class="line-departure-next-action">'+laterAction+'</div></div>';
  }).join("");
  return '<section class="line-departure-group"><header><strong>'+escapeGameText(directionLabel)+'</strong><span>'+escapeGameText(group.trainType||"方面別")+'</span>'+(statusLabel?'<b class="line-departure-delay">'+escapeGameText(statusLabel)+'</b>':"")+'</header>'+main+(later?'<div class="line-departure-following">'+later+'</div>':"")+'</section>';
 }).join("");
 const emptyMessage=(selectedMode==="rail"||selectedMode==="limited-express"||selectedMode.startsWith("shinkansen-"))&&isTrainServiceClosedToday(current,stationServices)?"本日の電車は終了しました。":"現在の時刻以降に利用できる便がありません。";
 const selectedChoice=choices.find(choice=>choice.id===selectedMode);
 const body='<p class="game-lead">'+escapeGameText(current?.name||demoGame.station.name)+' 発 · '+escapeGameText(selectedChoice?.label||serviceModeLabel(selectedMode))+'</p><div class="boarding-guidance">各方面の次発・次々発の行き先も確認できます。街で観光や買い物をしてから戻ることも、発車時刻まで時間を進めることもできます。</div>'+(groupCards?'<div class="line-departure-groups">'+groupCards+'</div>':'<div class="game-panel"><p>'+emptyMessage+'</p></div>')+'<div class="boarding-return-row"><button class="game-outline-button" id="boarding-return-station">駅・街へ戻る</button></div>';
 renderGameFrame("公共交通機関に乗る",body,"交通機関を選び直す",()=>renderBoardingScreen());
 $("#boarding-return-station")?.addEventListener("click",renderStationScreen);
 document.querySelectorAll("[data-transport-mode]").forEach(button=>button.addEventListener("click",()=>runWithTravelLoading("transport","交通機関を読み込み中",()=>renderBoardingScreen(button.dataset.transportMode,choices))));
 document.querySelectorAll("[data-boarding-journey]").forEach(button=>button.addEventListener("click",()=>{
  const index=Number(button.dataset.boardingJourney),journey=journeys[index],select=document.getElementById("boarding-destination-"+index),to=Number(select?.value),node=transportNodes.find(item=>item.id===journey?.service.stops[to]);
  if(!journey||!node||to>journey.maxIndex)return;
  confirmJourney({service:journey.service,destination:node,fromIndex:journey.fromIndex,toIndex:to,...travelEstimate(journey.service,journey.fromIndex,to),departure:journey.departure,waitMinutes:journey.waitMinutes,interval:serviceIntervalMinutes(journey.service,journey.fromIndex)});
 }));
 document.querySelectorAll("[data-boarding-wait]").forEach(button=>button.addEventListener("click",()=>{
  const journey=journeys[Number(button.dataset.boardingWait)];
  if(!journey||journey.waitMinutes<=0)return;
  const kind=escapeGameText(serviceKindLabel(journey.service.kind,journey.service)),time=formatClock(journey.departure);
  const message=state.language==="en"
   ?"Wait "+journey.waitMinutes+" minutes for the "+kind+" departing at "+time+"? Your stamina and fullness will also decrease while waiting."
   :kind+"（"+time+"発）が出発するまで約"+journey.waitMinutes+"分待ちますか？\n待ち時間中は体力・満腹度も消費します。";
  if(!window.confirm(message))return;
  advanceGame(journey.waitMinutes,{waitMinutes:journey.waitMinutes});
  if(demoGame.gameOver)return;
  saveCurrentTrip();
  renderBoardingScreen(selectedMode);
 }));
}
function serviceBadgeClass(kind,service=null){const name=String(service?.displayName||"");const map={"のぞみ":"nozomi","ひかり":"hikari","こだま":"kodama","みずほ":"mizuho","さくら":"sakura","つばめ":"tsubame","かもめ":"kamome","とき":"toki","たにがわ":"tanigawa","かがやき":"kagayaki","はくたか":"hakutaka","あさま":"asama","つるぎ":"tsurugi","はやぶさ":"hayabusa","やまびこ":"yamabiko","なすの":"nasuno","こまち":"komachi","つばさ":"tsubasa","あずさ":"azusa","ひたち":"hitachi","ひたち・ときわ":"hitachi","しなの":"shinano","ひだ":"hida","いなほ":"inaho","しらさぎ":"shirasagi","サンダーバード":"thunderbird","南風":"nanpu","しおかぜ":"shiokaze","ソニック":"sonic","にちりん":"nichirin","きりしま":"kirishima","やくも":"yakumo","くろしお":"kuroshio","はしだて":"hashidate","スーパーはくと":"superhakuto","南紀":"nanki","みどり":"midori","リレーかもめ":"relaykamome","伊那路":"inaji","北斗":"hokuto","宗谷":"soya","オホーツク":"okhotsk","カムイ・ライラック":"kamui","成田エクスプレス":"nex","サンライズ瀬戸":"sunrise","サンライズ出雲":"sunrise"};const key=map[name];if(key)return "brand-"+key;if(["limited-express","sleeper-express","shinkansen"].includes(kind))return "express";if(["new-rapid","rapid","rapid-airport"].includes(kind))return "rapid";if(kind==="bus")return "bus";if(kind==="ferry")return "ferry";if(kind==="flight"||kind==="lcc")return "flight";return "local";}
function isWithinCoupledSection(service,fromIndex) {
 if(!service?.coupledGroup)return false;
 const start=(service.stops||[]).indexOf(service.coupledFromStop);
 const end=(service.stops||[]).indexOf(service.coupledToStop);
 return start>=0&&end>start&&fromIndex>=start&&fromIndex<end;
}
function renderDetailedTimetable(){
 const current=getCurrentNode();if(!current){renderTimetable();return;}
 const allServices=getTimetableServices();
 const services=allServices.filter(s=>s.stops?.includes(current.id)),groups=new Map(),platformConflictGroups=new Map();
 // 在来線は路線系統ごとに上下ホームを分ける。特急は走行する在来線系統のホームを共用する。
 const platformLineAliases={
  "limited-kaiji-route":"limited-azusa-route","limited-kaiji-kawaguchiko-route":"fuji-kyuko","kawagoe-saikyo-direct":"shonan-shinjuku-line","shinano-railway-line":"shinano-railway-hokushin",
  "limited-azusa-route":"chuo-kanto","limited-hitachi-route":"tokyo-ueno-tokyo",
  "narita-express":"narita-access","narita-express-shinjuku":"narita-access","narita-express-yokohama":"narita-access",
  "sunrise-seto":"tokaido-sanyo-mainline","sunrise-izumo":"tokaido-sanyo-mainline",
  "limited-hida-route":"takayama-line","limited-inaho-route":"uetsu","limited-shirasagi-route":"tokaido-sanyo-mainline",
  "limited-thunderbird-route":"tokyo-ueno-tokyo","jr-hokuriku-mainline":"tokyo-ueno-tokyo",
  "tohoku-mainline":"tokyo-ueno-tokyo","tokaido-sanyo-mainline":"tokyo-ueno-tokyo","joban-kanto":"tokyo-ueno-tokyo","ueno-tokyo-line":"tokyo-ueno-tokyo","shonan-shinjuku-line":"tokyo-ueno-tokyo",
  "narita-access":"tokyo-yokosuka-sobu","yokosuka-line":"tokyo-yokosuka-sobu","sobu-line":"tokyo-yokosuka-sobu",
  "agatsuma-line":"joetsu","limited-nanki-route":"mie-kisei-line","limited-kuroshio-route":"mie-kisei-line",
  "limited-yakumo-route":"hakubi-line","limited-superhakuto-route":"sanin-line","limited-shiokaze-route":"yosan-line",
  "limited-nanpu-route":"dosan-line","limited-sonic-route":"nippo-line","limited-nichirin-route":"nippo-line",
  "limited-kirishima-route":"nippo-line","limited-relay-kamome-route":"nagasaki-line","limited-midori-route":"sasebo-line",
  "limited-hashidate-route":"sanin-line","limited-inaji-route":"iida-line"
 };
 const platformLineKey=service=>{
  if(service.routeId==="rapid-airport"){
   const fromIndex=service.stops.indexOf(current.id);
   const nextStop=service.stops[fromIndex+1];
   return nextStop==="otaru-sta"||current.id==="otaru-sta"?"hokkaido-hakodate":"hokkaido-chitose";
  }
  if(service.routeId==="naruto-line"&&current.id==="tokushima-sta")return "kotoku-line";
  if(service.routeId==="naruto-line"&&current.id==="rail-1180225"){
   const fromIndex=service.stops.indexOf(current.id);
   return service.stops[fromIndex+1]==="tokushima-sta"?"kotoku-line":"naruto-line";
  }
  if(service.routeId==="limited-shinano-route")return current.id==="nagano-sta"?"shinano-line":"chuo-tokai";
  if(current.id==="sendai-sta"&&service.routeId==="joban-line")return "tokyo-ueno-tokyo";
  if(current.id==="sapporo-sta"&&["limited-hokuto-route","limited-soya-route","limited-okhotsk-route","limited-kamui-route"].includes(service.routeId))return "hokkaido-hakodate";
  if(current.id==="asahikawa-sta"&&["limited-soya-route","limited-okhotsk-route","limited-kamui-route"].includes(service.routeId))return "asahikawa-express";
  if(current.id==="okayama-sta"&&["yosan-line","dosan-line"].includes(service.routeId))return "seto-ohashi";
  if(current.id==="nagoya-sta"){
   if(["chubu-airport-access","ise-access"].includes(service.routeId))return "nagoya-private-rail";
   if(service.routeId==="mie-kisei-line")return "mie-kansai-line";
  }
  if(current.id==="osaka-sta"&&["kansai-airport-access","mie-kansai-line"].includes(service.routeId))return "osaka-loop-south";
  return platformLineAliases[service.routeId]||service.routeId;
 };
 const railLineKeys=[...new Set(services.filter(s=>serviceMode(s)==="rail"&&s.stops.indexOf(current.id)<s.stops.length-1).map(platformLineKey))].sort((a,b)=>{
  const an=transportRoutes.find(r=>r.id===a)?.name||a,bn=transportRoutes.find(r=>r.id===b)?.name||b;
  return an.localeCompare(bn,"ja");
 });
 // バス・フェリー・航空便は路線単位で専用番号を割り当てる。方向違いの便は同じ乗り場を共用。
 const nonRailPlatformNumbers={};
 ["bus","ferry","flight"].forEach(mode=>{
  const routeKeys=[...new Set(services.filter(service=>serviceMode(service)===mode&&service.stops.indexOf(current.id)<service.stops.length-1).map(service=>service.routeId||service.id))].sort((a,b)=>{
   const an=transportRoutes.find(route=>route.id===a)?.name||a,bn=transportRoutes.find(route=>route.id===b)?.name||b;
   return an.localeCompare(bn,"ja");
  });
  nonRailPlatformNumbers[mode]=new Map(routeKeys.map((key,index)=>[key,index+1]));
 });
 services.forEach(service=>{
  const from=service.stops.indexOf(current.id);if(from<0||from>=service.stops.length-1)return;
  const mode=serviceMode(service),direction=serviceDirection(service),route=transportRoutes.find(r=>r.id===service.routeId),serviceDayEnd=getTransportServiceDisplayEnd(current,services,service);
  let platform;
  if(mode==="shinkansen"){
   const routeId=service.routeId||"";
   const isRoute=(key)=>routeId===key;
   if(current.id==="tokyo-sta"){
    if(isRoute("joetsu-shinkansen-full"))platform=21;
    else if(isRoute("hokuriku-shinkansen-full"))platform=22;
    else if(isRoute("tohoku-shinkansen-full")&&service.id.startsWith("hayabusa-")||isRoute("akita-shinkansen"))platform=24;
    else if(["tohoku-shinkansen-full","yamagata-shinkansen"].includes(routeId))platform=23;
    else if(isRoute("tokaido-sanyo-shinkansen-full"))platform=direction==="out"?14:15;
    else platform=direction==="out"?11:12;
   }else if(current.id==="omiya-sta"){
    if(direction==="back")platform=24;
    else if(isRoute("joetsu-shinkansen-full"))platform=21;
    else if(isRoute("hokuriku-shinkansen-full"))platform=22;
    else platform=23;
   }else if(current.id==="takasaki-sta"){
    if(isRoute("joetsu-shinkansen-full"))platform=direction==="out"?11:12;
    else if(isRoute("hokuriku-shinkansen-full"))platform=direction==="out"?13:14;
    else platform=direction==="out"?11:12;
   }else if(current.id==="fukushima-sta"){
    if(isRoute("yamagata-shinkansen"))platform=direction==="out"?13:14;
    else platform=direction==="out"?11:12;
   }else if(current.id==="iwate-morioka-sta"){
    if(isRoute("akita-shinkansen"))platform=direction==="out"?13:14;
    else platform=direction==="out"?11:12;
   }else platform=direction==="out"?11:12;
  }
  else if(mode==="rail"){
   const lineIndex=Math.max(0,railLineKeys.indexOf(platformLineKey(service)));
   // 上りを先に割り当て、同一路線の下りをその次の番号にする。
   platform=lineIndex*2+(direction==="back"?1:2);
  }else{
   const routeKey=service.routeId||service.id;
   platform=nonRailPlatformNumbers[mode]?.get(routeKey)||1;
  }
  const boardCategory=current.id==="tokyo-sta"&&mode==="rail"?(service.boardCategory||(["tohoku-mainline","takasaki-line","ueno-tokyo-line"].includes(service.routeId)?"東北本線＆高崎線":["joban-kanto","limited-hitachi-route"].includes(service.routeId)?"常磐線":service.routeId==="tokaido-sanyo-mainline"?"東海道線":"")):"";
  const key=mode+":"+boardCategory+":"+platform;if(!groups.has(key))groups.set(key,{mode,platform,category:boardCategory,departures:[]});
  const conflictKey=mode+":"+platform;if(!platformConflictGroups.has(conflictKey))platformConflictGroups.set(conflictKey,{departures:[]});
  let cursor=demoGame.minutes;for(let i=0;i<4;i++){
   let next=getNextDeparture(service,from,cursor,serviceDayEnd);if(!next)break;
   // 同じホームを使う別列車と発車時刻が重ならないよう、最低3分の間隔を確保する。
   const boardGroup=groups.get(key),conflictGroup=platformConflictGroups.get(conflictKey);
   for(let attempt=0;attempt<20;attempt++){
    const conflict=conflictGroup.departures.find(item=>Math.abs(item.departure-next.departure)<3&&!(item.service.coupledGroup&&item.service.coupledGroup===service.coupledGroup&&item.departure===next.departure));
    if(!conflict)break;
    cursor=conflict.departure+3;
    next=getNextDeparture(service,from,cursor,serviceDayEnd);
    if(!next)break;
   }
   if(!next)break;
   if(conflictGroup.departures.some(item=>Math.abs(item.departure-next.departure)<3&&!(item.service.coupledGroup&&item.service.coupledGroup===service.coupledGroup&&item.departure===next.departure)))continue;
   const maxIndex=getMaxServiceStopIndex(service,from,next.departure);
   if(maxIndex<=from){cursor=next.departure+1;continue;}
   const departureItem={service,...next,fromIndex:from,maxIndex,terminal:transportNodes.find(n=>n.id===service.stops[maxIndex])};
   boardGroup.departures.push(departureItem);conflictGroup.departures.push(departureItem);
   cursor=next.departure+1;
  }
 });
 // 新幹線のある駅は、発車方向に便がない場合も11・12番線を表示して設備番号を統一する。
 if(services.some(service=>serviceMode(service)==="shinkansen"&&service.stops.includes(current.id))){
  const platformSet=current.id==="tokyo-sta"?[21,22,23,24]:current.id==="omiya-sta"?[21,22,23,24]:["takasaki-sta","fukushima-sta","iwate-morioka-sta"].includes(current.id)?[11,12,13,14]:[11,12];
  platformSet.forEach(platform=>{const key="shinkansen:"+platform;if(!groups.has(key))groups.set(key,{mode:"shinkansen",platform,departures:[]});});
 }
 const order=["rail","shinkansen","bus","ferry","flight"],boardCategories=["東海道線","東北本線＆高崎線","常磐線"];
 const visibleGroups=[...groups.values()].filter(group=>group.departures.length||!["rail","shinkansen"].includes(group.mode));
 const platformCounters={};
 visibleGroups.sort((a,b)=>order.indexOf(a.mode)-order.indexOf(b.mode)||a.platform-b.platform||String(a.category||"").localeCompare(String(b.category||""),"ja"));
 visibleGroups.forEach(group=>{platformCounters[group.mode]=(platformCounters[group.mode]||0)+1;group.platform=platformCounters[group.mode];});
 const boards=visibleGroups.sort((a,b)=>order.indexOf(a.mode)-order.indexOf(b.mode)||(boardCategories.indexOf(a.category)<0?99:boardCategories.indexOf(a.category))-(boardCategories.indexOf(b.category)<0?99:boardCategories.indexOf(b.category))||a.platform-b.platform).map(group=>{
  const stationPlatformNames={
   "tokyo-sta":{21:"上越新幹線 21番線",22:"北陸新幹線 22番線",23:"東北新幹線 23番線",24:"東北新幹線 24番線",14:"東海道新幹線 14番線",15:"東海道新幹線 15番線"},
   "omiya-sta":{21:"上越新幹線（新潟方面）21番線",22:"北陸新幹線（長野方面）22番線",23:"東北新幹線（宇都宮方面）23番線",24:"東京方面 24番線"},
   "takasaki-sta":{11:"上越新幹線（新潟方面）11番線",12:"上越新幹線（東京方面）12番線",13:"北陸新幹線（長野方面）13番線",14:"北陸新幹線（東京方面）14番線"},
   "fukushima-sta":{11:"東北新幹線（仙台方面）11番線",12:"東北新幹線（東京方面）12番線",13:"山形新幹線（山形方面）13番線",14:"山形新幹線（東京方面）14番線"},
   "iwate-morioka-sta":{11:"東北新幹線（新青森方面）11番線",12:"東北新幹線（東京方面）12番線",13:"秋田新幹線（秋田方面）13番線",14:"秋田新幹線（東京方面）14番線"}
  };
  const categoryLabel=group.category&&state.language==="en"?({"東海道線":"Tokaido Line","東北本線＆高崎線":"Tohoku Main Line & Takasaki Line","常磐線":"Joban Line"}[group.category]||group.category):group.category;
  const leadService=group.departures[0]?.service,leadRoute=leadService?transportRoutes.find(item=>item.id===leadService.routeId):null,leadDirection=leadService?(serviceDirection(leadService)==="back"?"上り":"下り"):"";
  const leadLine=categoryLabel||leadRoute?.name||"";
  const names={rail:group.platform+"番線"+(leadLine?"・"+escapeGameText(leadLine+leadDirection):""),shinkansen:"新幹線 "+group.platform+"番線"+(leadRoute?"・"+escapeGameText(leadRoute.name+leadDirection):""),bus:"バス "+group.platform+"番のりば",ferry:"フェリー "+group.platform+"番のりば",flight:"搭乗口 "+group.platform};
  const displayDepartures=[];
  group.departures.sort((a,b)=>a.departure-b.departure).forEach(item=>{
   const mergeAtStation=isWithinCoupledSection(item.service,item.fromIndex);
   const existing=mergeAtStation?displayDepartures.find(x=>x.service.coupledGroup===item.service.coupledGroup&&x.departure===item.departure&&isWithinCoupledSection(x.service,x.fromIndex)):null;
   if(existing){existing.terminals.push(item.terminal?.name||"");existing.coupled=true;}
   else displayDepartures.push({...item,terminals:[item.terminal?.name||""],coupled:!!mergeAtStation});
  });
  const rows=displayDepartures.slice(0,4).map(x=>{const route=transportRoutes.find(r=>r.id===x.service.routeId);const badge=x.coupled?x.service.coupledLabel:serviceKindLabel(x.service.kind,x.service);const coupledLines={"hayabusa-komachi":"東北・秋田新幹線","yamabiko-tsubasa":"東北・山形新幹線","sunrise-twin":"東海道・山陽本線","narita-express":"成田空港線"};const line=categoryLabel||(x.coupled?(coupledLines[x.service.coupledGroup]||route?.name||serviceModeLabel(group.mode)):(route?.name||serviceModeLabel(group.mode)));const delay=x.delayMinutes>0?(state.language==="en"?"Delayed "+x.delayMinutes+" min":"約"+x.delayMinutes+"分遅延"):"";return '<div class="departure-board-row"><strong class="departure-time">'+formatClock(x.departure)+'</strong><span class="service-kind-badge kind-'+serviceBadgeClass(x.service.kind,x.service)+'">'+escapeGameText(badge)+'</span><span class="departure-destination">'+escapeGameText([...new Set(x.terminals)].join("・"))+'</span><span class="departure-line">'+escapeGameText(line)+'</span>'+(delay?'<span class="departure-delay">'+escapeGameText(delay)+'</span>':'')+'</div>';}).join("")||'<div class="departure-board-row departure-board-empty">この方向の発車予定はありません</div>';
  return '<section class="platform-board platform-board-'+group.mode+'"><header><strong>'+names[group.mode]+'</strong><span class="platform-type platform-mode-'+group.mode+'">'+(group.mode==="rail"?"鉄道":group.mode==="shinkansen"?"新幹線":group.mode==="bus"?"バス":group.mode==="ferry"?"船":"航空")+'</span></header>'+rows+'</section>';
 }).join("");
 const closedNotice=isTrainServiceClosedToday(current,services)?'<div class="game-panel train-closed-notice"><strong>本日の電車は終了しました。</strong></div>':"";
 renderGameFrame("駅・交通拠点の発車案内",renderTransportDisruptionNotice(current)+'<div class="departure-board-title"><strong>'+escapeGameText(current.name)+' 発車案内</strong><span>'+gameDateLabel()+' '+gameTime()+'</span></div><p class="muted">鉄道・新幹線と、バス・船・航空は独立した番号で管理しています。</p>'+closedNotice+'<div class="departure-board">'+(boards||"発車案内を表示できる路線がありません。")+'</div>');
}
function renderTimetable() {
 const current=getCurrentNode();
 if(!current){renderStationScreen();return;}
 const groups=getAvailableRouteGroups(),journeys=[];
 const rows=groups.map(group=>{
  const sections=["out","back"].map(direction=>{
   const list=group.directions[direction];
   if(!list.length)return "";
   const first=list[0],service=first.service,fromIndex=first.fromIndex,maxIndex=first.maxIndex;
   const destination=transportNodes.find(node=>node.id===service.stops[maxIndex]);
   const estimate=travelEstimate(service,fromIndex,maxIndex);
   let options="";
   for(let i=fromIndex+1;i<=maxIndex;i++){
    const node=transportNodes.find(item=>item.id===service.stops[i]);
    if(node)options+='<option value="'+i+'">'+escapeGameText(node.name)+'</option>';
   }
   const journeyIndex=journeys.push(first)-1;
   const passNote=estimate.passDiscount>0?" · パス割引 -¥"+estimate.passDiscount.toLocaleString("ja-JP"):"";
   const trainName=service.displayName||serviceKindLabel(service.kind,service);
   const firstDelay=first.delayMinutes>90?(state.language==="en"?"Major delay · "+first.delayMinutes+" min":"大幅遅延（約"+first.delayMinutes+"分）"):first.delayMinutes>0?(state.language==="en"?"Delayed "+first.delayMinutes+" min":"約"+first.delayMinutes+"分遅延"):"";
    const firstCard='<div class="line-departure-item is-boardable"><div class="line-departure-main"><strong class="line-departure-time">'+formatClock(first.departure)+'</strong><span class="service-kind-badge kind-'+serviceBadgeClass(service.kind,service)+'">'+escapeGameText(serviceKindLabel(service.kind,service))+'</span><span class="line-departure-train">'+escapeGameText(trainName)+'</span><span class="line-departure-destination">行先 '+escapeGameText(destination?.name||"")+'</span>'+(firstDelay?'<span class="line-departure-delay">'+escapeGameText(firstDelay)+'</span>':'')+'</div><div class="line-departure-action"><label for="route-destination-'+journeyIndex+'">降車駅</label><select class="route-destination-select" id="route-destination-'+journeyIndex+'">'+options+'</select><button class="route-select" data-route-journey="'+journeyIndex+'">この列車に乗る</button><small>所要 約'+estimate.minutes+'分 · ¥'+estimate.fare.toLocaleString("ja-JP")+passNote+'</small></div></div>';
   let later="";
   if(list[1]){
    const next=list[1],nextDestination=transportNodes.find(node=>node.id===next.service.stops[next.maxIndex]);
    const nextDelay=next.delayMinutes>90?(state.language==="en"?"Major delay · "+next.delayMinutes+" min":"大幅遅延（約"+next.delayMinutes+"分）"):next.delayMinutes>0?(state.language==="en"?"Delayed "+next.delayMinutes+" min":"約"+next.delayMinutes+"分遅延"):"";
    later='<div class="line-departure-next"><div class="line-departure-next-main"><span>次発</span><strong>'+formatClock(next.departure)+'</strong><span class="service-kind-badge kind-'+serviceBadgeClass(next.service.kind,next.service)+'">'+escapeGameText(serviceKindLabel(next.service.kind,next.service))+'</span><b>'+escapeGameText(next.service.displayName||serviceKindLabel(next.service.kind,next.service))+'</b><small>行先 '+escapeGameText(nextDestination?.name||"")+'</small>'+(nextDelay?'<span class="line-departure-delay">'+escapeGameText(nextDelay)+'</span>':'')+'</div></div>';
   }
   return '<section class="line-departure-group"><header><strong>'+(direction==="out"?"下り・方面A":"上り・方面B")+'</strong><span>'+escapeGameText(group.name)+'</span></header>'+firstCard+(later?'<div class="line-departure-following">'+later+'</div>':"")+'</section>';
  }).join("");
  const count=(group.directions.out.length?1:0)+(group.directions.back.length?1:0);
  return '<article class="route-card route-line-card"><div class="route-card-head"><div><span class="route-type">'+serviceModeLabel(group.type)+'</span><h2>'+escapeGameText(group.name)+'</h2></div><span class="route-direction-count">'+count+'方面</span></div>'+sections+'</article>';
 }).join("");
 const closed=isTrainServiceClosedToday(getCurrentNode(),getTimetableServices());
 const body=groups.length?'<p class="game-lead">'+escapeGameText(demoGame.station.name)+'から利用できる路線</p><div class="demo-note">方面ごとに次発・次々発の行先、降車駅、運賃を確認できます。</div><div class="route-list">'+rows+'</div>':closed?'<div class="game-panel"><h2>本日の電車は終了しました。</h2></div>':'<div class="game-panel"><h2>移動できる交通機関がありません</h2></div>';
 renderGameFrame("路線別時刻表",renderTransportDisruptionNotice(current)+body);
 document.querySelectorAll("[data-route-journey]").forEach(button=>button.addEventListener("click",()=>{
  const journey=journeys[Number(button.dataset.routeJourney)];
  if(!journey)return;
  const select=document.getElementById("route-destination-"+button.dataset.routeJourney),toIndex=Number(select?.value);
  const node=transportNodes.find(item=>item.id===journey.service.stops[toIndex]);
  if(!node||toIndex>journey.maxIndex||toIndex<=journey.fromIndex)return;
  const estimate=travelEstimate(journey.service,journey.fromIndex,toIndex);
  confirmJourney({service:journey.service,destination:node,fromIndex:journey.fromIndex,toIndex,...estimate,departure:journey.departure,waitMinutes:journey.waitMinutes,interval:serviceIntervalMinutes(journey.service,journey.fromIndex)});
 }));
}
function getTransportSeatOptions(service,baseFare){
 const mode=serviceMode(service),kind=service.kind,base=Math.max(0,Number(baseFare)||0);
 const surcharge=(rate,fixed)=>Math.max(fixed,Math.round(base*rate/100/100)*100);
 if(mode==="shinkansen"||kind==="limited-express")return [
  {id:"standard",label:"普通車",surcharge:0,fatigue:1},
  {id:"green",label:"グリーン車（グリーン券）",surcharge:surcharge(30,1200),fatigue:.62}
 ];
 if(mode==="ferry")return [
  {id:"second",label:"二等船室",surcharge:0,fatigue:1},
  {id:"first",label:"一等船室",surcharge:surcharge(35,1200),fatigue:.72},
  {id:"suite",label:"スイートルーム",surcharge:surcharge(90,3500),fatigue:.48}
 ];
 if(mode==="flight"){
  const options=[{id:"economy",label:"エコノミークラス",surcharge:0,fatigue:1}];
  const isLcc=service.kind==="lcc"||/LCC|格安/.test(String(service.airline||service.operator||""));
  if(!isLcc){
   options.push({id:"business",label:"ビジネスクラス",surcharge:surcharge(75,3500),fatigue:.68});
   options.push({id:"first",label:"ファーストクラス",surcharge:surcharge(150,8000),fatigue:.5});
  }
  return options;
 }
 return [{id:"standard",label:"通常座席",surcharge:0,fatigue:1}];
}
function getTransportFatigueBase(service){
 const mode=serviceMode(service),kind=service?.kind;
 if(mode==="shinkansen")return .55;
 if(mode==="ferry")return .46;
 if(mode==="flight")return .66;
 if(mode==="bus")return 1.18;
 if(mode==="walk")return 1.5;
 if(mode==="taxi")return .9;
 if(kind==="sleeper-express")return .72;
 if(kind==="limited-express")return .9;
 if(["rapid","rapid-airport","new-rapid"].includes(kind))return 1.15;
 if(mode==="rail")return 1.42;
 return 1;
}
function confirmJourney(journey) {
 if(!journey)return;
 const {service,destination,minutes,fare,type,waitMinutes,departure}=journey;
 if(["rail","shinkansen"].includes(serviceMode(service))&&isTrainServiceClosedToday(getCurrentNode(),getTimetableServices()))return;
 const stops=journeyStopNames(journey).map(escapeGameText).join(" → ");
 const isSannomiyaWalkingTransfer=serviceMode(service)==="walk"&&service.routeId==="sannomiya-terminal-walk"&&(
  (getCurrentNode()?.id==="kobe-sta"&&destination?.id==="sannomiya-bus-terminal")||
  (getCurrentNode()?.id==="sannomiya-bus-terminal"&&destination?.id==="kobe-sta")
 );
 const fareItems=(journey.fareItems||[{label:"運賃",amount:fare}]).map(item=>escapeGameText(item.label)+" ¥"+Number(item.amount).toLocaleString("ja-JP")).join(" ＋ ");
 const seatOptions=isSannomiyaWalkingTransfer?[{id:"walk",label:"徒歩連絡",surcharge:0,fatigue:1}]:getTransportSeatOptions(service,fare),initialSeat=seatOptions[0];
 const seatSelect=isSannomiyaWalkingTransfer?'<p>移動方法：徒歩連絡（追加料金なし）</p>':seatOptions.length>1?'<label class="travel-seat-picker"><span>座席・客室</span><select id="travel-seat-class">'+seatOptions.map(option=>'<option value="'+option.id+'">'+escapeGameText(option.label)+(option.surcharge?'（追加 ¥'+option.surcharge.toLocaleString("ja-JP")+'）':'（追加料金なし）')+'</option>').join("")+'</select></label>':'<p>座席・客室：'+escapeGameText(initialSeat.label)+'</p>';
 const sleeperRecovery=service.kind==="sleeper-express"?Math.min(50,Math.floor(minutes/60*5)):0;
 const waitAlert=waitMinutes>=120?'<div class="game-panel wait-time-alert" role="alert"><strong>'+gameIcon("alert",18)+' 発車まで2時間以上あります</strong><p>待ち時間は約'+waitMinutes+'分です。休憩や食事をしてから乗車することもできます。</p></div>':"";
 const seatDetails=seatOptions.length>1?'<p>座席追加料金：<strong id="seat-surcharge">¥'+initialSeat.surcharge.toLocaleString("ja-JP")+'</strong></p><p>疲労軽減：<strong id="seat-fatigue-label">'+Math.round((1-initialSeat.fatigue)*100)+'%軽減</strong></p>':"";
 const body=waitAlert+'<div class="game-panel"><span class="route-type">'+serviceModeLabel(type)+' · '+serviceKindLabel(service.kind,service)+'</span><h2>'+escapeGameText(demoGame.station.name)+' → '+escapeGameText(destination.name)+'</h2><p>'+(isSannomiyaWalkingTransfer?"連絡開始予定：":"次の発車：")+formatClock(departure)+'</p><p>'+(isSannomiyaWalkingTransfer?"連絡開始まで：約":"出発まで：約")+waitMinutes+'分</p><p>'+(isSannomiyaWalkingTransfer?"徒歩連絡時間":service.kind==="ferry"?"乗船時間":"乗車時間")+'：約'+minutes+'分</p><p>到着予定：'+formatClock(departure+minutes)+'</p>'+seatSelect+seatDetails+(service.kind==="sleeper-express"?'<p>車内で休息：体力回復 約+'+sleeperRecovery+'（ホテルより少なめ）</p>':"")+'<p>運賃内訳：'+fareItems+'</p><p>基本運賃：¥'+fare.toLocaleString("ja-JP")+'</p><p><strong>合計：<span id="travel-total-fare">¥'+(fare+initialSeat.surcharge).toLocaleString("ja-JP")+'</span></strong></p><div class="route-meta"><span>経由</span><strong>'+stops+'</strong></div><p class="muted">座席料金・所要時間・運賃はゲーム内の推定値です。</p><button class="game-main-button" id="confirm-board" '+(demoGame.money<fare+initialSeat.surcharge?'disabled':'')+'>'+(isSannomiyaWalkingTransfer?"徒歩連絡を開始":"乗車する")+'</button></div>';
 renderGameFrame("移動の確認",body,"時刻表へ戻る",renderTimetable);
 const seatControl=$("#travel-seat-class"),button=$("#confirm-board");
 const getSelectedSeat=()=>seatOptions.find(option=>option.id===seatControl?.value)||initialSeat;
 const updateSeatPreview=()=>{
  const option=getSelectedSeat(),total=fare+option.surcharge;
  const surchargeLabel=$("#seat-surcharge"),fatigueLabel=$("#seat-fatigue-label"),totalLabel=$("#travel-total-fare");
  if(surchargeLabel)surchargeLabel.textContent="¥"+option.surcharge.toLocaleString("ja-JP");
  if(fatigueLabel)fatigueLabel.textContent=Math.round((1-option.fatigue)*100)+"%軽減";
  if(totalLabel)totalLabel.textContent="¥"+total.toLocaleString("ja-JP");
  if(button)button.disabled=demoGame.money<total;
 };
 seatControl?.addEventListener("change",updateSeatPreview);
 if(demoGame.money<fare+initialSeat.surcharge){button?.insertAdjacentHTML("afterend",'<p class="muted">所持金が足りません。</p>');return;}
 button?.addEventListener("click",()=>{
  const selectedSeat=getSelectedSeat(),totalFare=fare+selectedSeat.surcharge;
  const fromName=demoGame.station.name,fromNodeId=demoGame.station.id,departureGameMinute=demoGame.minutes;
  if(demoGame.money<totalFare)return;
  beginTravelAnimation({from:fromName,to:destination.name,mode:type,minutes,detail:waitMinutes>0?(isSannomiyaWalkingTransfer?"連絡開始待ち約"+waitMinutes+"分":"発車待ち約"+waitMinutes+"分を含む"):(isSannomiyaWalkingTransfer?"駅間の徒歩連絡":"乗車時間"),walkingTransfer:isSannomiyaWalkingTransfer},()=>{
   demoGame.money-=totalFare;
   if(state.mode==="flag")demoGame.flagTransportCost=(demoGame.flagTransportCost||0)+totalFare;
   const ferryDistanceKm=Math.max(0,Number(journey.km)||0);
   // 長距離フェリーは船内で座って過ごせる時間が長い想定。距離に応じて疲労を軽減する。
   const ferryDistanceRelief=serviceMode(service)==="ferry"?Math.max(.35,1/(1+Math.max(0,ferryDistanceKm-100)/450)):1;
   const fatigueMultiplier=getTransportFatigueBase(service)*selectedSeat.fatigue*ferryDistanceRelief;
   advanceGame(waitMinutes+minutes,{waitMinutes,travelMinutes:minutes,distanceKm:journey.km,mode:type,serviceKind:service.kind,seatClass:selectedSeat.id,fatigueMultiplier,sleepMinutes:service.kind==="sleeper-express"?minutes:0,protectStaminaOnArrival:serviceMode(service)==="flight"});
   if(service.kind==="sleeper-express")demoGame.stamina=Math.min(getStaminaMax(),demoGame.stamina+sleeperRecovery);
   demoGame.station={id:destination.id,name:destination.name,prefecture:destination.prefecture,city:destination.city,region:destination.region,type:destination.type==="station"?"駅":destination.type==="airport"?"空港":destination.type==="destination"?"観光拠点":"港",lines:destination.lines||[],walkAreas:destination.walkAreas||[],nearbyPlaces:destination.nearbyPlaces||[],spots:destination.spots||[]};
   recordTravelLog("transport",{fromNodeId,fromName,toNodeId:destination.id,toName:destination.name,mode:type,serviceName:service.displayName||service.name||serviceKindLabel(service.kind,service),fare:totalFare,baseFare:fare,seatClass:selectedSeat.id,seatLabel:selectedSeat.label,seatSurcharge:selectedSeat.surcharge,distanceKm:Number(journey.km)||0,waitMinutes,rideMinutes:minutes,elapsedMinutes:demoGame.minutes-departureGameMinute,scheduledDeparture:journey.scheduledDeparture??departure,actualDeparture:departure,arrivalMinute:demoGame.minutes});
   checkStampRallyArrival(destination.id);
   const clearedMissions=recordScoreStationVisit(destination);
   if(demoGame.plannedRoute){const planned=demoGame.plannedRoute.legs[demoGame.plannedRoute.currentLeg];if(planned&&planned.serviceId===service.id&&planned.toId===destination.id){demoGame.plannedRoute.currentLeg++;if(demoGame.plannedRoute.currentLeg>=demoGame.plannedRoute.legs.length)demoGame.plannedRoute=null;}}
   saveCurrentTrip();
   if(clearedMissions.length)showScoreMissionClear(clearedMissions,renderStationScreen);else renderStationScreen();
  });
 });
}
function addTransportMarkers(map, selectedPrefecture=null, onNodeSelect=null) {
  const ns="http://www.w3.org/2000/svg";
  const markerGroup=document.createElementNS(ns,"g");
  markerGroup.setAttribute("class","transport-map-markers");
  const viewBox=map.viewBox.baseVal;
  const rect=map.getBoundingClientRect();
  const scale=Math.max(.001,Math.min(rect.width/Math.max(viewBox.width,1),rect.height/Math.max(viewBox.height,1)));
  const markerRadius=2.5/scale;
  const minGap=7.5;
  const maxShift=8;
  const nodes=transportNodes.filter(node=>Number.isFinite(node.lat)&&Number.isFinite(node.lon)&&(!selectedPrefecture||node.prefecture===selectedPrefecture));
  // Cache each prefecture's SVG paths and bounds once instead of querying the DOM
  // and forcing getBBox() for every transport hub.
  const pathsByPrefecture=new Map();
  map.querySelectorAll("[data-prefecture]").forEach(path=>{
    const key=path.dataset.prefecture;
    if(!pathsByPrefecture.has(key))pathsByPrefecture.set(key,[]);
    pathsByPrefecture.get(key).push({
      path,
      minLon:Number(path.dataset.minLon),maxLon:Number(path.dataset.maxLon),
      minLat:Number(path.dataset.minLat),maxLat:Number(path.dataset.maxLat),
      bounds:path.getBBox()
    });
  });
  const points=[];
  nodes.forEach(node=>{
    const paths=pathsByPrefecture.get(node.prefecture)||[];
    const entry=paths.find(candidate=>
      [candidate.minLon,candidate.maxLon,candidate.minLat,candidate.maxLat].every(Number.isFinite)&&
      node.lon>=candidate.minLon&&node.lon<=candidate.maxLon&&node.lat>=candidate.minLat&&node.lat<=candidate.maxLat
    )||paths[0];
    if(!entry||entry.path.classList.contains("is-hidden"))return;
    const {minLon,maxLon,minLat,maxLat,bounds}=entry;
    if(![minLon,maxLon,minLat,maxLat].every(Number.isFinite)||maxLon===minLon||maxLat===minLat)return;
    const x=bounds.x+(node.lon-minLon)/(maxLon-minLon)*bounds.width;
    const y=bounds.y+(maxLat-node.lat)/(maxLat-minLat)*bounds.height;
    points.push({node,x,y,baseX:x*scale,baseY:y*scale,px:x*scale,py:y*scale});
  });

  // Spatial buckets preserve the original pair order while avoiding comparisons
  // between markers that cannot overlap. This keeps the 36-pass layout stable
  // but reduces the work from all-pairs to nearby markers only.
  const forces=points.map(()=>({x:0,y:0}));
  for(let pass=0;pass<36;pass++){
    const buckets=new Map();
    points.forEach((point,index)=>{
      const cellX=Math.floor(point.px/minGap),cellY=Math.floor(point.py/minGap),key=cellX+","+cellY;
      if(!buckets.has(key))buckets.set(key,[]);
      buckets.get(key).push(index);
      forces[index].x=0;forces[index].y=0;
    });
    for(let i=0;i<points.length;i++){
      const a=points[i],cellX=Math.floor(a.px/minGap),cellY=Math.floor(a.py/minGap),candidates=[];
      for(let offsetX=-1;offsetX<=1;offsetX++)for(let offsetY=-1;offsetY<=1;offsetY++){
        const nearby=buckets.get((cellX+offsetX)+","+(cellY+offsetY));
        if(nearby)for(const j of nearby)if(j>i)candidates.push(j);
      }
      candidates.sort((a,b)=>a-b);
      for(const j of candidates){
        const b=points[j],dx=b.px-a.px,dy=b.py-a.py;
        let distance=Math.hypot(dx,dy);
        if(distance>=minGap)continue;
        if(distance<.01){distance=.01;}
        const angle=distance===.01?((i*37+j*19)%360)*Math.PI/180:0;
        const ux=distance===.01?Math.cos(angle):dx/distance;
        const uy=distance===.01?Math.sin(angle):dy/distance;
        const push=(minGap-distance)*.24;
        forces[i].x-=ux*push;forces[i].y-=uy*push;
        forces[j].x+=ux*push;forces[j].y+=uy*push;
      }
    }
    points.forEach((point,index)=>{
      let x=point.px+forces[index].x,y=point.py+forces[index].y;
      const dx=x-point.baseX,dy=y-point.baseY,length=Math.hypot(dx,dy);
      if(length>maxShift){x=point.baseX+dx/length*maxShift;y=point.baseY+dy/length*maxShift;}
      point.px=x;point.py=y;
    });
  }

  points.forEach(({node,x,y,px,py,baseX,baseY})=>{
    const adjustedX=px/scale,adjustedY=py/scale;
    if(Math.hypot(px-baseX,py-baseY)>3){
      const connector=document.createElementNS(ns,"line");
      connector.setAttribute("x1",x);connector.setAttribute("y1",y);
      connector.setAttribute("x2",adjustedX);connector.setAttribute("y2",adjustedY);
      connector.setAttribute("class","transport-map-marker-link");
      markerGroup.appendChild(connector);
    }
    const marker=document.createElementNS(ns,"g");
    marker.setAttribute("class","transport-map-marker marker-"+node.type);
    marker.setAttribute("transform","translate("+adjustedX+" "+adjustedY+")");
    marker.setAttribute("role","button");
    marker.setAttribute("tabindex","0");
    marker.setAttribute("aria-label",node.name);
    const circle=document.createElementNS(ns,"circle");circle.setAttribute("r",markerRadius);marker.appendChild(circle);
    const title=document.createElementNS(ns,"title");title.textContent=node.name;marker.appendChild(title);
    if(onNodeSelect){
      marker.classList.add("is-interactive");
      const activate=()=>{map.querySelectorAll(".transport-map-marker").forEach(m=>m.classList.remove("is-chosen"));marker.classList.add("is-chosen");onNodeSelect(node);};
      marker.addEventListener("click",activate);
      marker.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();activate();}});
    }
    markerGroup.appendChild(marker);
  });
  map.appendChild(markerGroup);
}

function attachMapZoom(container,map,zoomOptions={}) {
  if(!container||!map)return;
  const initial=(map.getAttribute("viewBox")||"0 0 1000 700").trim().split(/\s+/).map(Number);
  const base=initial.length===4?initial:[0,0,1000,700];
  const bounded=zoomOptions.bounded===true;
  const minScale=zoomOptions.minScale??.2,maxScale=zoomOptions.maxScale??8,panMargin=zoomOptions.panMargin??0;
  let current=base.slice();
  const pointers=new Map();
  let panStart=null,pinchStart=null,moved=false;
  const clampView=()=>{
    const minW=base[2]*minScale,maxW=base[2]*maxScale;
    current[2]=Math.max(minW,Math.min(maxW,current[2]));
    current[3]=current[2]*base[3]/base[2];
    if(bounded){
      const minX=base[0]-base[2]*panMargin,maxX=base[0]+base[2]*(1+panMargin)-current[2];
      const minY=base[1]-base[3]*panMargin,maxY=base[1]+base[3]*(1+panMargin)-current[3];
      current[0]=Math.max(minX,Math.min(Math.max(minX,maxX),current[0]));
      current[1]=Math.max(minY,Math.min(Math.max(minY,maxY),current[1]));
    }
  };
  const apply=()=>{clampView();map.setAttribute("viewBox",current.join(" "));map.dispatchEvent(new Event("mapviewchange"));};
  const zoom=(factor,cx=.5,cy=.5)=>{
    const w=current[2],h=current[3],nw=Math.max(base[2]*minScale,Math.min(base[2]*maxScale,w*factor)),nh=nw*base[3]/base[2];
    const px=current[0]+w*cx,py=current[1]+h*cy;
    current=[px-nw*cx,py-nh*cy,nw,nh];apply();
  };
  const wheelTarget=container.closest(".prefecture-map-wrap")||map;
  wheelTarget.addEventListener("wheel",event=>{
    if(event.target.closest&&event.target.closest(".weather-map-zoom-controls"))return;
    const rect=map.getBoundingClientRect();
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)return;
    event.preventDefault();
    const unit=event.deltaMode===1?16:event.deltaMode===2?rect.height:1;
    const delta=Math.max(-600,Math.min(600,event.deltaY*unit));
    zoom(Math.exp(delta*.0012),Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width)),Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height)));
  },{passive:false});
  map.style.touchAction="none";
  const point=event=>({x:event.clientX,y:event.clientY});
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  map.addEventListener("pointerdown",event=>{
    if(event.target.closest(".transport-map-marker"))return;
    moved=false;
    pointers.set(event.pointerId,point(event));
    try{map.setPointerCapture(event.pointerId);}catch(_){}
    if(pointers.size===1){panStart={point:point(event),view:current.slice()};pinchStart=null;}
    else if(pointers.size===2){
      const pts=[...pointers.values()],rect=map.getBoundingClientRect();
      pinchStart={distance:Math.max(distance(pts[0],pts[1]),1),view:current.slice(),center:{x:(pts[0].x+pts[1].x)/2,y:(pts[0].y+pts[1].y)/2},rect};
      panStart=null;
    }
  });
  map.addEventListener("pointermove",event=>{
    if(!pointers.has(event.pointerId))return;
    pointers.set(event.pointerId,point(event));
    const rect=map.getBoundingClientRect();
    if(pointers.size>=2&&pinchStart){
      const pts=[...pointers.values()].slice(0,2),center={x:(pts[0].x+pts[1].x)/2,y:(pts[0].y+pts[1].y)/2};
      const ratio=pinchStart.distance/Math.max(distance(pts[0],pts[1]),1);
      const w=Math.max(base[2]*minScale,Math.min(base[2]*maxScale,pinchStart.view[2]*ratio)),h=w*base[3]/base[2];
      const sx=(pinchStart.center.x-pinchStart.rect.left)/pinchStart.rect.width,sy=(pinchStart.center.y-pinchStart.rect.top)/pinchStart.rect.height;
      const nx=(center.x-rect.left)/rect.width,ny=(center.y-rect.top)/rect.height;
      const ax=pinchStart.view[0]+pinchStart.view[2]*sx,ay=pinchStart.view[1]+pinchStart.view[3]*sy;
      current=[ax-w*nx,ay-h*ny,w,h];moved=true;apply();
    }else if(pointers.size===1&&panStart){
      const dx=(event.clientX-panStart.point.x)/rect.width*panStart.view[2],dy=(event.clientY-panStart.point.y)/rect.height*panStart.view[3];
      if(Math.abs(dx)+Math.abs(dy)>1)moved=true;
      current=[panStart.view[0]-dx,panStart.view[1]-dy,panStart.view[2],panStart.view[3]];apply();
    }
  });
  const endPointer=event=>{
    pointers.delete(event.pointerId);
    if(pointers.size===1){const remaining=[...pointers.entries()][0];panStart={point:remaining[1],view:current.slice()};pinchStart=null;}
    else{panStart=null;pinchStart=null;}
  };
  map.addEventListener("pointerup",endPointer);
  map.addEventListener("pointercancel",endPointer);
  map.addEventListener("lostpointercapture",endPointer);
  map.addEventListener("click",event=>{if(moved){event.preventDefault();event.stopPropagation();moved=false;}},true);
  if(bounded){
    const controls=container.closest(".weather-prefecture-map-wrap")?.querySelector(".weather-map-zoom-controls");
    controls?.querySelector('[data-map-zoom="in"]')?.addEventListener("click",()=>zoom(.72));
    controls?.querySelector('[data-map-zoom="out"]')?.addEventListener("click",()=>zoom(1.38));
    controls?.querySelector('[data-map-zoom="reset"]')?.addEventListener("click",()=>{current=base.slice();apply();});
  }
}
function setTokyoMapPart(map,part,containerId) {
  const paths=[...map.querySelectorAll('[data-prefecture="東京都"][data-tokyo-part]')];
  if(!paths.length)return;
  paths.forEach(path=>path.classList.toggle("is-hidden",path.dataset.tokyoPart!==part));
  const visible=paths.filter(path=>path.dataset.tokyoPart===part);
  const boxes=visible.map(path=>path.getBBox());
  const box=boxes.reduce((result,b)=>{
    if(!result)return {x:b.x,y:b.y,width:b.width,height:b.height};
    const x=Math.min(result.x,b.x),y=Math.min(result.y,b.y);
    const right=Math.max(result.x+result.width,b.x+b.width),bottom=Math.max(result.y+result.height,b.y+b.height);
    return {x,y,width:right-x,height:bottom-y};
  },null);
  if(box){
    const padX=Math.max(box.width*.10,1.2),padY=Math.max(box.height*.12,1.2);
    map.setAttribute("viewBox",[box.x-padX,box.y-padY,box.width+padX*2,box.height+padY*2].join(" "));
  }
  const controls=document.getElementById(containerId+"-tokyo-switch");
  if(controls)controls.querySelectorAll("[data-tokyo-part]").forEach(button=>button.classList.toggle("is-active",button.dataset.tokyoPart===part));
}
function attachTokyoMapSwitcher(containerId,map) {
  const controls=document.getElementById(containerId+"-tokyo-switch");
  if(!controls)return;
  controls.hidden=false;
  controls.querySelectorAll("[data-tokyo-part]").forEach(button=>{
    button.addEventListener("click",()=>setTokyoMapPart(map,button.dataset.tokyoPart,containerId));
  });
  setTokyoMapPart(map,"mainland",containerId);
}

let prefectureSvgTextPromise=null;
function loadPrefectureSvg(containerId, selectedPrefecture=null, onSelect=null, options={}) {
  const container=document.getElementById(containerId);
  if(!container)return;
  (prefectureSvgTextPromise||(prefectureSvgTextPromise=fetch("assets/maps/japan-prefectures.svg").then(response=>{if(!response.ok)throw new Error("地図データを読み込めませんでした");return response.text();}).catch(error=>{prefectureSvgTextPromise=null;throw error;})))
    .then(svg=>{
      container.innerHTML=svg;
      const map=container.querySelector("svg");
      if(!map)throw new Error("SVG地図が見つかりません");
      map.setAttribute("preserveAspectRatio","xMidYMid meet");
      const allowedPrefectures=Array.isArray(options.prefectures)?new Set(options.prefectures):null;
      const weatherRegionPalette=["#d8e7ed","#e8dfc8","#d9e8d8","#e7d6d2","#d9d8eb","#e8dfeb","#d5e5df","#e7e2d2","#d8e3ed"];
      const weatherRegionByPrefecture=containerId==="weather-japan-map"?new Map(WEATHER_REGION_PREFECTURES.flatMap((region,index)=>region.prefectures.map(pref=>[pref,{index,name:region.name}]))):null;
      map.querySelectorAll("[data-prefecture]").forEach(path=>{
        const name=path.dataset.prefecture;
        const weatherRegion=weatherRegionByPrefecture?.get(name);
        if(weatherRegion){path.classList.add("weather-region-shape","weather-region-"+weatherRegion.index);path.style.fill=weatherRegionPalette[weatherRegion.index];path.style.cursor="pointer";}
        if(allowedPrefectures){path.classList.toggle("is-hidden",!allowedPrefectures.has(name));path.classList.toggle("is-muted",!allowedPrefectures.has(name));}
        if(selectedPrefecture){path.classList.toggle("is-selected",name===selectedPrefecture);path.classList.toggle("is-muted",false);path.classList.toggle("is-hidden",name!==selectedPrefecture);}
        if(onSelect)path.addEventListener("click",()=>onSelect(name,path.dataset.region,path));
      });
      if(selectedPrefecture){
        const focus=map.querySelector('[data-prefecture="'+selectedPrefecture+'"]');
        if(focus){const box=focus.getBBox(),padX=Math.max(box.width*.015,.5),padY=Math.max(box.height*.015,.5);map.setAttribute("viewBox",[box.x-padX,box.y-padY,box.width+padX*2,box.height+padY*2].join(" "));}
        if(selectedPrefecture==="東京都")attachTokyoMapSwitcher(containerId,map);
      }else{
        const visiblePaths=allowedPrefectures?[...map.querySelectorAll("[data-prefecture]")].filter(path=>allowedPrefectures.has(path.dataset.prefecture)):[];
        if(visiblePaths.length){
          const boxes=visiblePaths.map(path=>path.getBBox());
          const minX=Math.min(...boxes.map(box=>box.x)),minY=Math.min(...boxes.map(box=>box.y));
          const maxX=Math.max(...boxes.map(box=>box.x+box.width)),maxY=Math.max(...boxes.map(box=>box.y+box.height));
          const padding=Math.max(maxX-minX,maxY-minY)*.07;
          map.setAttribute("viewBox",[minX-padding,minY-padding,maxX-minX+padding*2,maxY-minY+padding*2].join(" "));
        }else{
          const group=map.querySelector(".prefecture-shapes");
          if(group){const box=group.getBBox(),padding=Math.max(box.width,box.height)*.025;map.setAttribute("viewBox",[box.x-padding,box.y-padding,box.width+padding*2,box.height+padding*2].join(" "));}
        }
      }
      map.classList.toggle("is-national-view",!selectedPrefecture);
      if(options.showNodes&&selectedPrefecture){
        transportNodesReady.then(()=>addTransportMarkers(map,selectedPrefecture,options.onNodeSelect));
      }
      if(options.onMapReady) transportNodesReady.then(()=>options.onMapReady(map));
      if(options.zoom)attachMapZoom(container,map,options.zoomOptions||{});
    })
    .catch(error=>{container.textContent=error.message;});
}

const transportMapPointCache=new WeakMap();
function transportMapPoint(map,node,ignoreViewBounds=false){
 if(!node||!Number.isFinite(Number(node.lon))||!Number.isFinite(Number(node.lat)))return null;
 let cache=transportMapPointCache.get(map);
 if(!cache){cache=new Map();transportMapPointCache.set(map,cache);}
 let point=cache.get(node.id);
 if(!point){
  const lon=Number(node.lon),lat=Number(node.lat);
  const path=[...map.querySelectorAll('[data-prefecture="'+node.prefecture+'"]')].find(p=>lon>=Number(p.dataset.minLon)&&lon<=Number(p.dataset.maxLon)&&lat>=Number(p.dataset.minLat)&&lat<=Number(p.dataset.maxLat));
  if(!path){cache.set(node.id,null);return null;}
  const b=path.getBBox(),x0=Number(path.dataset.minLon),x1=Number(path.dataset.maxLon),y0=Number(path.dataset.minLat),y1=Number(path.dataset.maxLat);
  if(![x0,x1,y0,y1,b.x,b.y,b.width,b.height].every(Number.isFinite)||x1===x0||y1===y0||b.width<=0||b.height<=0){cache.set(node.id,null);return null;}
  const tx=(lon-x0)/(x1-x0),ty=(y1-lat)/(y1-y0);
  // Do not extrapolate stations beyond the geographic bounds of their prefecture.
  if(tx<0||tx>1||ty<0||ty>1){cache.set(node.id,null);return null;}
  point={x:b.x+tx*b.width,y:b.y+ty*b.height};
  if(!Number.isFinite(point.x)||!Number.isFinite(point.y)){cache.set(node.id,null);return null;}
  cache.set(node.id,point);
 }
 if(!point)return null;
 // Apply the current viewBox margin on every call; the cached SVG coordinate itself
 // remains valid when the user zooms or pans the same map.
 const view=map.viewBox.baseVal,marginX=view.width*.35,marginY=view.height*.35;
 if(point.x<view.x-marginX||point.x>view.x+view.width+marginX||point.y<view.y-marginY||point.y>view.y+view.height+marginY)return null;
 return point;
}
const FERRY_SEA_WAYPOINTS = {
 "niigata-ryotsu-ferry":[[139.00,37.98],[138.78,38.08]],
 "naoetsu-ogi-ferry":[[138.20,37.34],[138.20,37.58]],
 "hokkaido-rishiri-ferry":[[141.57,45.34],[141.40,45.31]],
 "hokkaido-otaru-akita-ferry":[[140.45,42.50],[139.45,41.70],[138.55,40.75],[139.25,40.05]],
 "hokkaido-hakodate-aomori-ferry":[[140.56,41.48],[140.56,41.12]],
 "hokkaido-hakodate-oma-ferry":[[140.82,41.67]],
 "hokkaido-tomakomai-hachinohe-ferry":[[141.58,42.00],[141.58,41.20]],
 "sendai-tomakomai-ferry":[[141.20,39.10],[141.40,40.20],[141.55,41.35]],
 "miyajima-ferry":[[132.43,34.35],[132.36,34.31]],
 "yakushima-ferry":[[130.48,31.22],[130.36,30.88]],
 "sakurajima-ferry":[[130.62,31.585]],
 "shimizu-toi-ferry":[[138.57,34.96],[138.70,34.92]],
 "nagoya-sendai-tomakomai-ferry":[[136.98,35.12],[138.05,36.10],[139.25,37.10],[140.45,38.10],[141.05,38.32],[141.20,39.10],[141.42,40.35],[141.55,41.45]],
 "tsuruga-tomakomai-ferry":[[136.12,36.35],[137.10,37.45],[138.30,38.60],[139.55,39.75],[140.75,40.75],[141.45,41.55]],
 "kagoshima-yakushima-ferry":[[130.48,31.22],[130.36,30.88]],
 "goto-nagasaki-ferry":[[129.62,32.70],[129.25,32.65]],
 "sakaiminato-oki-ferry":[[133.08,35.62],[133.20,35.95],[133.30,36.12]],
 "ishigaki-yonaguni-ferry":[[123.85,24.20],[123.45,24.28],[123.05,24.36],[122.72,24.42]],
 "naha-tokashiki-ferry":[[127.55,26.20],[127.43,26.20]],
 "naha-kerama-ferry":[[127.55,26.20],[127.40,26.21],[127.32,26.22]],
 "naha-kumejima-ferry":[[127.35,26.25],[127.05,26.29],[126.90,26.32]],
 "naha-tonaki-ferry":[[127.48,26.30],[127.30,26.35]],
 "naha-aguni-ferry":[[127.48,26.30],[127.30,26.50]],
 "ishigaki-taketomi-ferry":[[124.20,24.30]],
 "ishigaki-kohama-ferry":[[124.12,24.32],[124.02,24.33]],
 "ishigaki-kuroshima-ferry":[[124.18,24.28],[124.08,24.25]],
 "ishigaki-hateruma-ferry":[[124.05,24.20],[123.90,24.13],[123.76,24.08]],
 "ishigaki-hatoma-ferry":[[124.12,24.38],[123.98,24.43]],
 "ishigaki-iriomote-ohara-ferry":[[124.05,24.30],[123.95,24.29]],
 "ishigaki-iriomote-uehara-ferry":[[124.10,24.38],[123.95,24.40],[123.85,24.41]],
 "azama-kudaka-ferry":[[127.82,26.16],[127.86,26.15]],
 "motobu-ie-ferry":[[127.84,26.68],[127.82,26.70]],
 "miyako-tarama-ferry":[[125.05,24.95],[124.85,24.82]],
 "maizuru-otaru-ferry":[[135.45,35.72],[136.5,36.2],[137.65,37],[138.75,38.05],[139.75,39.25],[140.45,40.55],[140.7,41.75],[140.92,42.7]],
 "niigata-otaru-ferry":[[139.35,38.35],[139.65,39.25],[140,40.2],[140.35,41.15],[140.65,42.05],[140.9,42.85]],
 "takeshiba-ogasawara-ferry":[[139.55,34.75],[140.05,33.65],[140.55,32.4],[141,31.1],[141.45,29.8],[141.85,28.45],[142.1,27.55]],
 "hakata-tsushima-izuhara-ferry":[[129.95,33.45],[129.75,33.1],[129.55,32.8]],
 "hakata-tsushima-hitakatsu-ferry":[[130,33.6],[129.95,33.95],[129.75,34.3],[129.55,34.55]],
 "kagoshima-tanegashima-ferry":[[130.48,31.25],[130.65,30.95],[130.9,30.78]],
 "matsuyama-kure-ferry":[[132.85,33.9],[132.65,34.05],[132.5,34.18]],
 "yawatahama-beppu-ferry":[[132.2,33.38],[131.95,33.32],[131.72,33.29]],
};
const FERRY_SEA_LEG_WAYPOINTS = {
 "nagoya-sendai-tomakomai-ferry":[[[136.98,35.12],[138.05,36.10],[139.25,37.10],[140.45,38.10]],[[141.20,39.10],[141.40,40.20],[141.55,41.35]]],
 "tsuruga-niigata-akita-tomakomai-ferry":[[[136.35,35.95],[137.15,36.55],[138.05,37.12],[138.82,37.55]],[[139.30,38.42],[139.60,39.30],[139.88,40.20],[140.05,41.10]],[[140.30,40.15],[140.78,40.90],[141.20,41.60],[141.55,42.20]]],
 "naha-kerama-ferry":[[[127.55,26.20],[127.40,26.20]],[[127.32,26.22]]]
};
const transportGeoProjectionCache=new WeakMap();
function solveTransportProjection(matrix,values){
 const a=matrix.map((row,i)=>[...row,values[i]]);
 for(let col=0;col<3;col++){
  let pivot=col;
  for(let row=col+1;row<3;row++)if(Math.abs(a[row][col])>Math.abs(a[pivot][col]))pivot=row;
  if(Math.abs(a[pivot][col])<1e-9)return null;
  [a[col],a[pivot]]=[a[pivot],a[col]];
  const divisor=a[col][col];
  for(let j=col;j<4;j++)a[col][j]/=divisor;
  for(let row=0;row<3;row++){
   if(row===col)continue;
   const factor=a[row][col];
   for(let j=col;j<4;j++)a[row][j]-=factor*a[col][j];
  }
 }
 return a.map(row=>row[3]);
}
function getTransportGeoProjection(map){
 if(transportGeoProjectionCache.has(map))return transportGeoProjectionCache.get(map);
 const sums=[[0,0,0],[0,0,0],[0,0,0]],sumX=[0,0,0],sumY=[0,0,0];
 let count=0;
 transportNodes.forEach(node=>{
  if(!Number.isFinite(node.lon)||!Number.isFinite(node.lat))return;
  const point=transportMapPoint(map,node,true);
  if(!point)return;
  const row=[1,node.lon,node.lat];
  for(let i=0;i<3;i++){
   sumX[i]+=row[i]*point.x;sumY[i]+=row[i]*point.y;
   for(let j=0;j<3;j++)sums[i][j]+=row[i]*row[j];
  }
  count++;
 });
 const projection=count>=3?{x:solveTransportProjection(sums,sumX),y:solveTransportProjection(sums,sumY)}:null;
 const result=projection?.x&&projection?.y?projection:null;
 transportGeoProjectionCache.set(map,result);
 return result;
}
function transportMapGeoPoint(map,lon,lat){
 const projection=getTransportGeoProjection(map);
 if(!projection)return null;
 const row=[1,lon,lat];
 return {
  x:row.reduce((sum,value,index)=>sum+value*projection.x[index],0),
  y:row.reduce((sum,value,index)=>sum+value*projection.y[index],0)
 };
}
function transportMapSmoothPath(points){
 if(points.length<2)return "";
 const midpoint=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
 let d="M "+points[0].x+" "+points[0].y;
 if(points.length===2)return d+" L "+points[1].x+" "+points[1].y;
 d+=" L "+midpoint(points[0],points[1]).x+" "+midpoint(points[0],points[1]).y;
 for(let i=1;i<points.length-1;i++){
  const end=midpoint(points[i],points[i+1]);
  d+=" Q "+points[i].x+" "+points[i].y+" "+end.x+" "+end.y;
 }
 return d+" L "+points[points.length-1].x+" "+points[points.length-1].y;
}
function ferryPointOnLand(map,x,y,landPaths){
 const screenPoint=map.createSVGPoint();screenPoint.x=x;screenPoint.y=y;
 const screen=screenPoint.matrixTransform(map.getScreenCTM());
 for(const path of landPaths){
  try{const local=screen.matrixTransform(path.getScreenCTM().inverse());if(path.isPointInFill(local))return true;}catch(_){}
 }
 return false;
}
function detourFerrySegments(map,points){
 const landPaths=[...map.querySelectorAll("[data-prefecture]")];
 if(points.length<2||!landPaths.length)return points;
 const output=[points[0]];
 const offsets=[6,10,16,24,34,48,64,84,110,145,190,245,310,390];
 const isClear=(a,b)=>{for(let k=1;k<=32;k++){const t=k/33;if(ferryPointOnLand(map,a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,landPaths))return false;}return true;};
 for(let i=0;i<points.length-1;i++){
  const a=points[i],b=points[i+1],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
  if(len<1){output.push(b);continue;}
  if(isClear(a,b)){output.push(b);continue;}
  const nx=-dy/len,ny=dx/len;
  let best=null,bestScore=Infinity;
  for(const offset of offsets){
   for(const sign of [-1,1]){
    const p1={x:a.x+dx/3+nx*offset*sign,y:a.y+dy/3+ny*offset*sign};
    const p2={x:a.x+dx*2/3+nx*offset*sign,y:a.y+dy*2/3+ny*offset*sign};
    const candidates=[[a,p1],[p1,p2],[p2,b]];
    let score=0;
    candidates.forEach(([from,to])=>{for(let k=1;k<=32;k++){const t=k/33;if(ferryPointOnLand(map,from.x+(to.x-from.x)*t,from.y+(to.y-from.y)*t,landPaths))score++;}});
    if(score<bestScore){bestScore=score;best=[p1,p2];}
    if(score===0)break;
   }
   if(bestScore===0)break;
  }
  if(best)output.push(best[0],best[1]);
  output.push(b);
 }
 return output;
}
function drawTransportMap(map,mode,prefecture,detailId){
 const ns="http://www.w3.org/2000/svg";
 const routes=transportRoutes.filter(r=>mode==="ferry"?r.type==="ferry":mode==="flight"?r.type==="flight":["rail","shinkansen","bus"].includes(r.type));
 const viewBox=map.viewBox.baseVal,rect=map.getBoundingClientRect();
 const scale=Math.max(.001,Math.min(rect.width/Math.max(viewBox.width,1),rect.height/Math.max(viewBox.height,1)));
 const markerRadius=Math.max(1.0,Math.min(1.75,1.65/scale));
 const layer=document.createElementNS(ns,"g");layer.setAttribute("class","transport-map-route-layer");
 routes.forEach(route=>{
  // Keep the complete route sequence. For prefecture maps, draw every segment
  // touching the selected prefecture so cross-border track sections remain visible.
  // Keep missing stops as null placeholders. Filtering them before drawing
  // would incorrectly connect the stations on either side of a missing node.
  const routeNodeSequence=(route.stops||[]).map(id=>transportNodes.find(n=>n.id===id)||null);
  const nodes=routeNodeSequence.filter(Boolean);
  if(nodes.length<2)return;
  if(prefecture&&mode!=="ferry"){
   for(let i=0;i<routeNodeSequence.length-1;i++){
    const from=routeNodeSequence[i],to=routeNodeSequence[i+1];
    if(!from||!to)continue;
    if(from.prefecture!==prefecture&&to.prefecture!==prefecture)continue;
    const a=transportMapPoint(map,from),b=transportMapPoint(map,to);
    if(!a||!b)continue;
    const line=document.createElementNS(ns,"path");
    line.setAttribute("d","M "+a.x+" "+a.y+" L "+b.x+" "+b.y);
    line.setAttribute("class","transport-route-line route-"+route.type);
    const title=document.createElementNS(ns,"title");title.textContent=route.name;line.appendChild(title);
    layer.appendChild(line);
   }
   return;
  }
  let points=[];
  if(mode==="ferry"&&!prefecture&&FERRY_SEA_LEG_WAYPOINTS[route.id]){
   const legs=FERRY_SEA_LEG_WAYPOINTS[route.id];
   for(let legIndex=0;legIndex<nodes.length-1;legIndex++){
    const start=transportMapPoint(map,nodes[legIndex]),finish=transportMapPoint(map,nodes[legIndex+1]);
    if(!start||!finish)continue;
    const segment=[start,...(legs[legIndex]||[]).map(([lon,lat])=>transportMapGeoPoint(map,lon,lat)).filter(Boolean),finish];
    const routed=detourFerrySegments(map,segment);
    if(points.length)routed.shift();
    points.push(...routed);
   }
  }else if(mode==="ferry"&&!prefecture){
   const waypoints=FERRY_SEA_WAYPOINTS[route.id]||[];
   const first=transportMapPoint(map,nodes[0]),last=transportMapPoint(map,nodes[nodes.length-1]);
   if(first)points.push(first);
   waypoints.forEach(([lon,lat])=>{const p=transportMapGeoPoint(map,lon,lat);if(p)points.push(p);});
   if(last)points.push(last);
   if(points.length>=2)points=detourFerrySegments(map,points);
  }else{
   // Draw only consecutive, valid stop pairs; never bridge a missing stop.
   for(let i=0;i<routeNodeSequence.length-1;i++){
    const from=routeNodeSequence[i],to=routeNodeSequence[i+1];
    if(!from||!to)continue;
    const a=transportMapPoint(map,from),b=transportMapPoint(map,to);
    if(!a||!b)continue;
    const segment=document.createElementNS(ns,"path");
    segment.setAttribute("d","M "+a.x+" "+a.y+" L "+b.x+" "+b.y);
    segment.setAttribute("class","transport-route-line route-"+route.type);
    const title=document.createElementNS(ns,"title");title.textContent=route.name;segment.appendChild(title);
    layer.appendChild(segment);
   }
   return;
  }
  if(points.length<2)return;
  const line=document.createElementNS(ns,"path");line.setAttribute("d",transportMapSmoothPath(points));line.setAttribute("class","transport-route-line route-"+route.type);
  const title=document.createElementNS(ns,"title");title.textContent=route.name;line.appendChild(title);layer.appendChild(line);
 });
 const shapes=map.querySelector(".prefecture-shapes");if(shapes)map.insertBefore(layer,shapes.nextSibling);else map.appendChild(layer);
 const ids=new Set(routes.flatMap(r=>r.stops||[]));
 const markers=transportNodes.filter(n=>ids.has(n.id)&&(!prefecture||n.prefecture===prefecture)&&(mode==="ferry"?["port","destination","station"].includes(n.type):mode==="flight"?n.type==="airport":["station","destination"].includes(n.type)));
 const markerGroup=document.createElementNS(ns,"g");markerGroup.setAttribute("class","transport-map-markers");
 markers.forEach(node=>{
  const p=transportMapPoint(map,node,true);if(!p)return;
  const marker=document.createElementNS(ns,"g");marker.setAttribute("class","transport-map-marker marker-"+node.type+" is-interactive");marker.setAttribute("transform","translate("+p.x+" "+p.y+")");marker.setAttribute("tabindex","0");marker.setAttribute("role","button");
  const circle=document.createElementNS(ns,"circle");circle.setAttribute("r",markerRadius);marker.appendChild(circle);
  const title=document.createElementNS(ns,"title");title.textContent=node.name;marker.appendChild(title);
  const activate=()=>{
   map.querySelectorAll(".transport-map-marker").forEach(m=>m.classList.remove("is-chosen"));marker.classList.add("is-chosen");
   const connected=routes.filter(r=>(r.stops||[]).includes(node.id));
   const label=mode==="ferry"?"航路":mode==="flight"?"航空路線":"接続路線";
   document.getElementById(detailId).innerHTML='<strong>'+escapeGameText(node.name)+'</strong><p>'+escapeGameText(node.prefecture)+'・'+escapeGameText(node.city||"")+'</p><p>'+label+'：'+(connected.map(r=>escapeGameText(r.name)).join("／")||"なし")+'</p>';
  };
  marker.addEventListener("click",activate);marker.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();activate();}});
  markerGroup.appendChild(marker);
 });
 map.appendChild(markerGroup);
}
function renderRailBusPrefecturePicker(){
 renderGameFrame("バス＆鉄道マップ",'<button class="game-quiet-button" id="map-back-types">マップの種類へ戻る</button><p class="game-lead">日本地図から都道府県を選択してください。</p><div class="prefecture-map-wrap start-national-wrap"><div class="prefecture-map prefecture-map--national" id="map-prefecture-picker">地図を読み込み中…</div></div>');
 $("#map-back-types").addEventListener("click",renderTransportMapHome);
 loadPrefectureSvg("map-prefecture-picker",null,pref=>renderPrefectureTransportMap(pref),{zoom:true});
}
function renderPrefectureTransportMap(prefecture){
 renderGameFrame(prefecture+"・バス＆鉄道マップ",'<button class="game-quiet-button" id="map-back-prefectures">都道府県選択へ戻る</button><p class="game-lead">鉄道・新幹線・バスの路線図です。拠点名はマーカーを選択すると表示されます。</p><div class="prefecture-map-wrap prefecture-map-wrap--detail start-detail-map"><div class="prefecture-map prefecture-map--detail" id="map-prefecture-detail">地図を読み込み中…</div></div><div class="game-panel map-node-detail" id="map-prefecture-node-detail">拠点を選択すると詳細が表示されます。</div>');
 $("#map-back-prefectures").addEventListener("click",renderRailBusPrefecturePicker);
 loadPrefectureSvg("map-prefecture-detail",prefecture,null,{zoom:true,onMapReady:map=>drawTransportMap(map,"land",prefecture,"map-prefecture-node-detail")});
}
function renderNationalTransportMap(mode){
 if(mode==="ferry"){renderFerryRouteDirectory();return;}
 const title="全国・空路マップ";
 renderGameFrame(title,'<button class="game-quiet-button" id="map-back-types">マップの種類へ戻る</button><p class="game-lead">全国の空港と航空路線を表示します。拠点名はマーカーを選ぶと表示されます。</p><div class="prefecture-map-wrap start-national-wrap"><div class="prefecture-map prefecture-map--national" id="national-mode-map">地図を読み込み中…</div></div><div class="game-panel map-node-detail" id="national-route-detail">拠点を選択すると詳細が表示されます。</div>');
 $("#map-back-types").addEventListener("click",renderTransportMapHome);
 loadPrefectureSvg("national-mode-map",null,null,{zoom:true,onMapReady:map=>drawTransportMap(map,mode,null,"national-route-detail")});
}
function formatFerryDuration(minutes){
 if(!Number.isFinite(minutes)||minutes<=0)return "所要時間未設定";
 const hours=Math.floor(minutes/60),mins=minutes%60;
 return hours?("約"+hours+"時間"+(mins?mins+"分":"")):("約"+mins+"分");
}
function renderFerryRouteDirectory(){
 const regions=["北海道","東北","関東","中部","東海","北陸","近畿","中国","四国","九州","沖縄"];
 const ferryRoutes=transportRoutes.filter(route=>route.type==="ferry");
 const groups=new Map(regions.map(region=>[region,[]]));
 ferryRoutes.forEach(route=>{
  const first=transportNodes.find(node=>node.id===route.stops?.[0]);
  const region=first?.prefecture==="沖縄県"?"沖縄":(first?.region||"その他");
  if(!groups.has(region))groups.set(region,[]);
  const service=transportServices.find(item=>item.kind==="ferry"&&item.routeId===route.id&&item.direction!=="back")||
   transportServices.find(item=>item.kind==="ferry"&&item.routeId===route.id);
  const serviceStops=service?.stops||route.stops||[];
  const names=serviceStops.map(id=>transportNodes.find(node=>node.id===id)?.name||id);
  const duration=service?travelEstimate(service,0,Math.max(1,serviceStops.length-1)).minutes:null;
  const operator=first?.operator||"";
  groups.get(region).push({route,names,duration,operator});
 });
 let content='<button class="game-quiet-button" id="map-back-types">マップの種類へ戻る</button><p class="game-lead">全国のフェリー航路を地域別に整理しています。地図ではなく、発着港・経由地・所要時間を確認できます。</p><div class="ferry-directory-summary"><strong>'+ferryRoutes.length+'航路</strong><span>登録されているフェリー航路</span></div>';
 regions.concat([...groups.keys()].filter(region=>!regions.includes(region))).forEach((region,index)=>{
  const items=groups.get(region)||[];
  if(!items.length)return;
  content+='<section class="ferry-region-section"><h2>'+escapeGameText(region)+'</h2><div class="ferry-route-list">';
  items.forEach(item=>{
   content+='<article class="ferry-route-item"><h3>'+escapeGameText(item.route.name)+'</h3><p class="ferry-route-stops">'+item.names.map(escapeGameText).join(' <span aria-hidden="true">›</span> ')+'</p><div class="ferry-route-meta"><span>'+formatFerryDuration(item.duration)+'</span>'+(item.operator?'<span>'+escapeGameText(item.operator)+'</span>':'')+'</div></article>';
  });
  content+='</div></section>';
 });
 content+='<p class="muted ferry-directory-note">所要時間はゲーム内の推定値です。実際の運航時刻・運航日とは異なる場合があります。</p>';
 renderGameFrame("全国フェリー航路一覧",content);
 $("#map-back-types").addEventListener("click",renderTransportMapHome);
}
function renderTransportMapHome(){
 renderGameFrame("交通ネットワークマップ",'<p class="game-lead">表示する交通ネットワークを選択してください。</p><div class="transport-map-choices"><button class="transport-map-choice" id="map-land"><strong>バス＆鉄道マップ</strong><small>都道府県ごとに鉄道・バス路線を確認</small></button><button class="transport-map-choice" id="map-sea"><strong>航路マップ</strong><small>全国の港とフェリー航路</small></button><button class="transport-map-choice" id="map-air"><strong>空路マップ</strong><small>全国の空港と航空路線</small></button></div>');
 $("#map-land").addEventListener("click",renderRailBusPrefecturePicker);
 $("#map-sea").addEventListener("click",()=>renderNationalTransportMap("ferry"));
 $("#map-air").addEventListener("click",()=>renderNationalTransportMap("flight"));
}
function renderNationMap(){Promise.all([transportNodesReady,transportServicesReady]).then(renderTransportMapHome);}


const PREFECTURAL_CAPITALS = {
  "北海道":"札幌市","青森県":"青森市","岩手県":"盛岡市","宮城県":"仙台市","秋田県":"秋田市","山形県":"山形市","福島県":"福島市",
  "茨城県":"水戸市","栃木県":"宇都宮市","群馬県":"前橋市","埼玉県":"さいたま市","千葉県":"千葉市","東京都":"新宿区","神奈川県":"横浜市",
  "新潟県":"新潟市","富山県":"富山市","石川県":"金沢市","福井県":"福井市","山梨県":"甲府市","長野県":"長野市","岐阜県":"岐阜市","静岡県":"静岡市","愛知県":"名古屋市",
  "三重県":"津市","滋賀県":"大津市","京都府":"京都市","大阪府":"大阪市","兵庫県":"神戸市","奈良県":"奈良市","和歌山県":"和歌山市",
  "鳥取県":"鳥取市","島根県":"松江市","岡山県":"岡山市","広島県":"広島市","山口県":"山口市","徳島県":"徳島市","香川県":"高松市","愛媛県":"松山市","高知県":"高知市",
  "福岡県":"福岡市","佐賀県":"佐賀市","長崎県":"長崎市","熊本県":"熊本市","大分県":"大分市","宮崎県":"宮崎市","鹿児島県":"鹿児島市","沖縄県":"那覇市"
};
const PREMIUM_INN_KEYWORDS = /箱根|熱海|伊豆|草津|有馬|城崎|別府|由布院|湯布院|登別|定山渓|洞爺|乳頭|銀山|下呂|白骨|奥飛騨|道後|指宿|霧島|宮島|軽井沢|ニセコ|石垣|宮古島/;
function getLodgingOptionsForNode(node) {
  const city=String(node.city||node.name||"");
  const prefecture=String(node.prefecture||"");
  const isCapital=!!PREFECTURAL_CAPITALS[prefecture]&&city.includes(PREFECTURAL_CAPITALS[prefecture]);
  const isTourismHub=node.type==="destination"||(node.spots||[]).length>0||(node.nearbyPlaces||[]).length>0||(node.walkAreas||[]).length>0;
  const isPremium=PREMIUM_INN_KEYWORDS.test(city+" "+node.name);
  const isOnsen=/温泉|別府|由布院|湯布院|登別|定山渓|洞爺|乳頭|銀山|下呂|白骨|奥飛騨|道後|指宿|霧島|草津|有馬|城崎/.test(city+" "+node.name);
  const base={
    id:"lodging:"+node.id+":base",
    category:"宿泊施設",
    icon:"bed",
    duration:0,
    stamina:0,
    score:0,
    isAttraction:false,
    lodgingType:"",
    description:"旅の途中でゆっくり休める宿泊施設。就寝・起床時刻を設定できます。"
  };
  const options=[];
  if(isCapital){
    options.push({...base,name:(city||node.name)+"のシティホテル",lodgingType:"シティホテル",cost:11000,description:"県庁所在地の中心部にあるシティホテル。就寝・起床時刻を設定できます。"});
    options.push({...base,id:"lodging:"+node.id+":business",name:(city||node.name)+"のビジネスホテル",lodgingType:"ビジネスホテル",cost:7500,description:"出張や短期滞在にも便利なビジネスホテル。"});
  }else if(isTourismHub){
    options.push({...base,name:(city||node.name)+"の旅館",lodgingType:"旅館",cost:14000,description:"地域の観光を楽しむ旅行者向けの旅館。就寝・起床時刻を設定できます。"});
  }else{
    options.push({...base,name:(city||node.name)+"のビジネスホテル",lodgingType:"ビジネスホテル",cost:7500,description:"駅や交通拠点から利用しやすい標準的なビジネスホテル。就寝・起床時刻を設定できます。"});
  }
  if(isOnsen){
    options.push({...base,id:"lodging:"+node.id+":onsen",name:(city||node.name)+"の温泉宿",lodgingType:"温泉地",cost:18000,description:"温泉でゆっくり過ごし、旅の疲れを癒やせる宿泊施設。"});
  }
  if(isPremium){
    options.push({...base,id:"lodging:"+node.id+":premium",name:(city||node.name)+"の高級旅館",lodgingType:"高級旅館",cost:22000,description:"温泉地や有名観光地で特別な滞在を楽しめる高級旅館。"});
  }
  return options;
}

function isJapanesePublicHoliday(date) {
  const year=date.getUTCFullYear(),month=date.getUTCMonth()+1,day=date.getUTCDate();
  const fixed=new Set(["1-1","2-11","2-23","4-29","5-3","5-4","5-5","8-11","11-3","11-23"]);
  const nthMonday=(m,n)=>{const first=new Date(Date.UTC(year,m-1,1)).getUTCDay();return 1+((8-first)%7)+(n-1)*7;};
  const equinox=(m)=>m===3?Math.floor(20.8431+0.242194*(year-1980)-Math.floor((year-1980)/4)):Math.floor(23.2488+0.242194*(year-1980)-Math.floor((year-1980)/4));
  const base=new Set(fixed);
  base.add("1-"+nthMonday(1,2));
  base.add("7-"+nthMonday(7,3));
  base.add("9-"+nthMonday(9,3));
  base.add("10-"+nthMonday(10,2));
  base.add("3-"+equinox(3));
  base.add("9-"+equinox(9));
  const key=month+"-"+day;
  if(base.has(key))return true;
  const current=new Date(Date.UTC(year,month-1,day));
  const prev=new Date(Date.UTC(year,month-1,day-1));
  const next=new Date(Date.UTC(year,month-1,day+1));
  const prevKey=(prev.getUTCMonth()+1)+"-"+prev.getUTCDate();
  const nextKey=(next.getUTCMonth()+1)+"-"+next.getUTCDate();
  for(let offset=1;offset<=7;offset++){
    const sunday=new Date(Date.UTC(year,month-1,day-offset));
    if(sunday.getUTCDay()!==0)continue;
    const sundayKey=(sunday.getUTCMonth()+1)+"-"+sunday.getUTCDate();
    if(!base.has(sundayKey))continue;
    let allInterveningDaysAreHolidays=true;
    for(let step=1;step<offset;step++){
      const between=new Date(Date.UTC(year,month-1,day-offset+step));
      const betweenKey=(between.getUTCMonth()+1)+"-"+between.getUTCDate();
      if(!base.has(betweenKey)){allInterveningDaysAreHolidays=false;break;}
    }
    if(allInterveningDaysAreHolidays)return true;
  }
  if(base.has(prevKey)&&base.has(nextKey))return true;
  return false;
}
function isWeekendOrHoliday(date=currentGameDate()) {
  const day=date.getUTCDay();
  return day===0||day===6||isJapanesePublicHoliday(date);
}
function getLodgingRecovery(place){
 const type=String(place.lodgingType||"");
 if(/高級旅館|リゾート|プレミアム/.test(type))return {staminaPerHour:15,fullness:10,staminaMax:200,fullnessMax:20,label:"高級旅館",premium:true};
 if(/温泉/.test(type)||place.isOnsen)return {staminaPerHour:12,fullness:8,staminaMax:200,fullnessMax:20,label:"温泉地",premium:true};
 if(/旅館|民宿|ペンション/.test(type))return {staminaPerHour:12,fullness:8,staminaMax:100,fullnessMax:10,label:"旅館"};
 if(/シティホテル/.test(type))return {staminaPerHour:10,fullness:6,staminaMax:100,fullnessMax:10,label:"シティホテル"};
 return {staminaPerHour:7,fullness:4,staminaMax:100,fullnessMax:10,label:"ビジネスホテル"};
}
function getLodgingRates(place) {
  const weekdayCost=Math.max(0,Number(place.weekdayCost??place.cost)||0);
  const weekendCost=Math.max(weekdayCost,Number(place.weekendCost)||Math.round(weekdayCost*1.25/100)*100);
  const isWeekend=isWeekendOrHoliday();
  return {weekdayCost,weekendCost,currentCost:isWeekend?weekendCost:weekdayCost,isWeekend};
}
function formatGameClockMinute(value) {
  const minutes=Number(value)||0;
  return String(Math.floor(minutes/60)).padStart(2,"0")+":"+String(minutes%60).padStart(2,"0");
}

function getJapaneseHolidayName(date){
 const y=date.getUTCFullYear(),m=date.getUTCMonth()+1,d=date.getUTCDate(),weekday=date.getUTCDay();
 const nthMonday=(month,n)=>{const first=new Date(Date.UTC(y,month-1,1)).getUTCDay();return 1+((8-first)%7)+(n-1)*7;};
 const fixed={"1-1":"元日","2-11":"建国記念の日","2-23":"天皇誕生日","4-29":"昭和の日","5-3":"憲法記念日","5-4":"みどりの日","5-5":"こどもの日","8-11":"山の日","11-3":"文化の日","11-23":"勤労感謝の日"};
 if(fixed[m+"-"+d])return fixed[m+"-"+d];
 if(m===1&&d===nthMonday(1,2))return "成人の日";
 if(m===7&&d===nthMonday(7,3))return "海の日";
 if(m===9&&d===nthMonday(9,3))return "敬老の日";
 if(m===10&&d===nthMonday(10,2))return "スポーツの日";
 const spring=Math.floor(20.8431+0.242194*(y-1980)-Math.floor((y-1980)/4));
 const autumn=Math.floor(23.2488+0.242194*(y-1980)-Math.floor((y-1980)/4));
 if(m===3&&d===spring)return "春分の日";
 if(m===9&&d===autumn)return "秋分の日";
 if(weekday===1){
  const previous=new Date(Date.UTC(y,m-1,d-1));
  if(getJapaneseHolidayName(previous))return "振替休日";
 }
 if(isJapanesePublicHoliday(date))return "祝日";
 return "";
}
function getPlaceWeatherImpact(place,dateKey=gameDateKey(),minute=demoGame.minutes){
 const node=getCurrentNode(),weather=getWeatherForRegion(node?getWeatherAreaForNode(node).key:demoGame.station?.region||"全国",dateKey,minute,node),name=String(place?.name||"");
 const outdoorCategories=["自然・景観","港湾景観","自然景勝地","季節景観","自然景観","公園","海岸","展望施設","展望台","自然体験","自然施設","自然体験施設","海岸・公園","展望地・公園","街並み・文化","街並み・建築","街並み","神社","寺院","神社・自然","神社・景観","神社・自然景観","庭園","橋","港湾施設"];
 const outdoor=place?.weatherExposure==="outdoor"||(!place?.weatherExposure&&(outdoorCategories.includes(place?.category)||/(公園|庭園|海岸|海水浴|展望台|遊歩道|山頂|滝|湖|高原|スキー場|自然公園|岬|砂丘|湿原|渓谷|牧場|屋外|花畑|植物園|城|寺|神社|史跡|遺跡|古墳|灯台|橋|街並み|散策|桜|紅葉|城跡|城址|城下町|砂浜|景勝|景観)/.test(name)));
 if(!outdoor)return {minutes:0,stamina:0,label:"",condition:weather.condition};
 const impact=({rain:{minutes:10,stamina:2},heavyRain:{minutes:20,stamina:5},snow:{minutes:10,stamina:3},heavySnow:{minutes:20,stamina:6}})[weather.condition];
 if(!impact)return {minutes:0,stamina:0,label:"",condition:weather.condition};
 const label=state.language==="en"?"Outdoor visit affected by "+weatherConditionLabel(weather.condition,true):"屋外施設のため、"+weatherConditionLabel(weather.condition)+"の影響で移動・観光に時間がかかります";
 return {...impact,label,condition:weather.condition};
}
function getPlaceOpeningStatus(place) {
 const arrivalAbsolute=demoGame.minutes;
 const currentDay=Math.floor(demoGame.minutes/1440),arrivalDay=currentDay;
 const arrivalDate=new Date(currentGameDate().getTime()+(arrivalDay-currentDay)*86400000);
 const arrivalDateKey=arrivalDate.toISOString().slice(0,10);
 if(!isPlaceAvailableOnDate(place,arrivalDate)){
  const label=place.eventSchedule?"開催日外："+(place.eventSchedule.label||"開催日のみ営業"):"季節営業期間外："+(place.seasonalOpeningLabel||"指定された季節のみ営業");
  return {available:false,label,waitMinutes:0};
 }
 const defaultOpen=String(place.openingTime||"09:00"),defaultClose=String(place.closingTime||"17:00");
 const minuteOf=value=>{const parts=String(value).split(":").map(Number);return parts[0]*60+(parts[1]||0);};
 const afterMidnightOfOvernight=minuteOf(defaultClose)<minuteOf(defaultOpen)&&(arrivalAbsolute%1440)<minuteOf(defaultClose);
 const operatingDate=afterMidnightOfOvernight?new Date(arrivalDate.getTime()-86400000):arrivalDate;
 const weekday=operatingDate.getUTCDay(),holiday=getJapaneseHolidayName(operatingDate),closedDays=place.closedWeekdays||place.weeklyClosedDays||[];
 const hasHolidayHours=!!(holiday&&place.holidayHours&&typeof place.holidayHours==="object");
 if(Array.isArray(closedDays)&&closedDays.includes(weekday)&&!hasHolidayHours&&!(holiday&&place.openOnHolidays))return {available:false,label:"本日は定休日です"+(holiday?"（"+holiday+"）":""),waitMinutes:0};
 const weekly=place.weeklyOpeningHours||place.weekdayOpeningHours;
 let schedule=weekly&&typeof weekly==="object"?(weekly[String(weekday)]||weekly[["sun","mon","tue","wed","thu","fri","sat"][weekday]]):null;
 if(holiday&&place.holidayHours&&typeof place.holidayHours==="object")schedule=place.holidayHours;
 if(holiday&&place.holidayClosed)return {available:false,label:"祝日休業（"+holiday+"）",waitMinutes:0};
 const open=String(schedule?.open||schedule?.openingTime||(holiday&&place.holidayOpeningTime)||place.openingTime||"09:00");
 const close=String(schedule?.close||schedule?.closingTime||(holiday&&place.holidayClosingTime)||place.closingTime||"17:00");
 if(schedule?.closed)return {available:false,label:"本日は休業日です",waitMinutes:0};
 if(open==="00:00"&&close==="24:00")return {available:true,label:"24時間利用可能",waitMinutes:0};
 const toMinutes=value=>{const parts=String(value).split(":").map(Number);return parts[0]*60+(parts[1]||0);};
 const dayStart=arrivalDay*1440,arrivalMinute=arrivalAbsolute-dayStart,openMinute=toMinutes(open),closeMinute=close==="24:00"?1440:toMinutes(close);
 const overnight=closeMinute<openMinute;
 let openAbsolute=dayStart+openMinute,closeAbsolute=dayStart+closeMinute;
 if(overnight){if(arrivalMinute<closeMinute)openAbsolute-=1440;else if(arrivalMinute>=openMinute)closeAbsolute+=1440;}
 if(arrivalAbsolute>closeAbsolute)return {available:false,label:"本日の受付終了（到着 "+formatGameClockMinute(arrivalAbsolute%1440)+"）",waitMinutes:0};
 const duration=Math.max(0,Number(place.duration)||45),weatherExtraMinutes=getPlaceWeatherImpact(place,arrivalDateKey,arrivalAbsolute).minutes;
 const lastAdmission=String(schedule?.lastAdmission||place.lastAdmissionTime||"");
 let lastAdmissionAbsolute=lastAdmission?dayStart+toMinutes(lastAdmission):closeAbsolute-duration-weatherExtraMinutes;
 if(lastAdmissionAbsolute<openAbsolute)lastAdmissionAbsolute+=1440;
 if(arrivalAbsolute<openAbsolute)return {available:false,label:"営業開始前（開館 "+formatGameClockMinute(openAbsolute%1440)+"）",waitMinutes:0};
 if(arrivalAbsolute>lastAdmissionAbsolute)return {available:false,label:"最終受付終了（最終受付 "+formatGameClockMinute(lastAdmissionAbsolute%1440)+"）",waitMinutes:0};
 const finish=arrivalAbsolute+duration+weatherExtraMinutes;
 if(finish<=closeAbsolute)return {available:true,waitMinutes:0,label:"訪問可能（最終受付 "+formatGameClockMinute(lastAdmissionAbsolute%1440)+"）"};
 return {available:false,waitMinutes:0,label:"受付終了（最終受付 "+formatGameClockMinute(lastAdmissionAbsolute%1440)+"／到着 "+formatGameClockMinute(arrivalAbsolute%1440)+"）"};
}
function getTownPlaces() {
  const station=demoGame.station||{};
  const node=transportNodes.find(item=>item.id===station.id);
  const source=node||station;
  const record=placeDataByNodeId[station.id];
  const isSkiArea=place=>/スキー場/.test(String(place.name||""))||String(place.category||"")==="スキー場"||place.facilityType==="ski-resort";
  const isOnsen=place=>!isSkiArea(place)&&/温泉/.test(String(place.name||""))&&!/温泉公園/.test(String(place.name||""));
  const cuisineFor=name=>/ラーメン/.test(name)?"ラーメン":/寿司|海鮮丼|のっけ丼|まぐろ/.test(name)?"寿司":/そば|蕎麦/.test(name)?"蕎麦":/うどん/.test(name)?"うどん":/餃子/.test(name)?"中華料理":"郷土料理";
  if(record){
    const currentSeasonKey=({春:"spring",夏:"summer",秋:"autumn",冬:"winter"})[currentGameSeason()]||"spring";
    const currentMonth=currentGameDate().getUTCMonth()+1;
    const sourceAttractions=(record.attractions||[]);
    const attractions=sourceAttractions.filter(p=>p.category!=="食文化体験"&&!isOnsen(p)).map(p=>({...p,id:"visit:"+record.nodeId+":"+p.id,category:isSkiArea(p)?"娯楽":p.category||"観光地",icon:p.icon||"landmark",cost:Number(p.cost)||0,duration:Number(p.duration)||45,openingTime:p.openingTime||"09:00",closingTime:p.closingTime||"17:00",openingHours:p.openingHours||"09:00〜17:00",accessMinutes:Math.max(0,Number(p.accessMinutes)||0),accessCost:Math.max(0,Number(p.accessCost)||0),accessMode:p.accessMode||"徒歩・周辺交通",totalCost:Number(p.cost)||0,totalDuration:Number(p.duration)||45,stamina:5,score:30,isAttraction:p.facilityType!=="lottery-counter"}));
    const restaurants=(record.restaurants||[]).slice(0,3).map(p=>{const dish=(p.dishIds||[]).map(id=>dishCatalogById[id]).find(Boolean);return {...p,id:"restaurant:"+record.nodeId+":"+p.id,category:"飲食店",icon:"utensils",cuisine:p.cuisine||dish?.cuisine,signatureDish:dish?.name||p.signatureDish||"",description:p.description,isAttraction:false,duration:Math.min(60,Math.max(20,Number(p.duration)||40))};});
    const localFood=sourceAttractions.filter(p=>p.category==="食文化体験").slice(0,Math.max(0,3-restaurants.length)).map(p=>{const dish=dishCatalogById[p.dishId];return {...p,id:"restaurant:"+record.nodeId+":"+p.id,category:"飲食店",icon:"utensils",cuisine:p.cuisine||dish?.cuisine||cuisineFor(p.name),signatureDish:dish?.name||p.name,description:p.description||p.name+"を地域の飲食店で味わおう。",isAttraction:false,isLocalSpecialty:true,duration:Math.min(60,Math.max(20,Number(p.duration)||40))};});
    const lodging=(record.lodging||[]).slice(0,3).map(p=>{const rates=getLodgingRates(p);const isOnsenLodging=/温泉/.test(String(p.name||"")+" "+String(p.lodgingType||""));return {...p,id:"lodging:"+record.nodeId+":"+p.id,category:"宿泊施設",icon:"bed",isOnsen:isOnsenLodging,weekdayCost:rates.weekdayCost,weekendCost:rates.weekendCost,cost:rates.currentCost,checkInTime:"16:00",checkOutTime:"10:00",duration:60,stamina:-20,score:0,isAttraction:false};});
    const onsenSource=sourceAttractions.find(isOnsen);
    const onsenLodging=!lodging.some(p=>p.isOnsen)&&onsenSource?[{...onsenSource,id:"onsen:"+record.nodeId+":"+onsenSource.id,category:"宿泊施設",icon:"bed",lodgingType:"温泉旅館",isOnsen:true,cost:/草津|有馬|箱根|登別|由布院|道後|銀山/.test(onsenSource.name)?11000:9000,weekdayCost:/草津|有馬|箱根|登別|由布院|道後|銀山/.test(onsenSource.name)?11000:9000,weekendCost:/草津|有馬|箱根|登別|由布院|道後|銀山/.test(onsenSource.name)?14000:11200,description:onsenSource.name+"の湯を楽しめる温泉宿。日帰り温泉と宿泊を選べます。",duration:60,stamina:0,score:0,isAttraction:false}]:[];
    const souvenirShops=(record.souvenirShops||[]).map(shop=>({...shop,id:"souvenir:"+shop.id,shopId:shop.id,category:"お土産ショップ",icon:"gift",cost:0,duration:5,isAttraction:false}));
    const convenienceStores=(record.convenienceStores||[]).map(shop=>({...shop,id:"convenience:"+record.nodeId+":"+shop.id,category:"コンビニ",icon:"shopping-bag",duration:5,isAttraction:false,openingTime:"00:00",closingTime:"24:00",openingHours:"24時間営業",closedWeekdays:[]}));
    const fallbackRestaurant=restaurants.length||localFood.length?[]:[{
      id:"restaurant:"+record.nodeId+":fallback",name:(source.city||station.city||station.name||"周辺エリア")+"の食事処",
      category:"飲食店",source:"fallback",missionEligible:false,cuisine:"郷土料理",
      signatureDish:(source.prefecture||station.prefecture||"地域")+"の郷土料理",
      description:"地域の食材や郷土料理を味わえる食事処。",openingTime:"10:00",closingTime:"20:00",openingHours:"10:00〜20:00",closedWeekdays:[1],isAttraction:false
    }];
    const fallbackLodging=lodging.length||onsenLodging.length?[]:getLodgingOptionsForNode(node||station).map(p=>{
      const rates=getLodgingRates(p);
      return {...p,weekdayCost:rates.weekdayCost,weekendCost:rates.weekendCost,cost:rates.currentCost,checkInTime:"16:00",checkOutTime:"10:00"};
    });
    // 目的地候補に選ばれた観光地を一覧件数制限で隠さない。観光地を先頭に全件表示する。
    return attractions.concat(souvenirShops,convenienceStores,restaurants,localFood,fallbackRestaurant,lodging,onsenLodging,fallbackLodging);
  }
  const attractions=[];
  const add=(name,access="",description="")=>{const n=String(name||"").trim();if(!n||attractions.some(p=>p.name===n))return;attractions.push({id:"visit:"+String(station.id||station.name)+":"+n,name:n,category:"観光地",icon:"landmark",description:description||(access?"周辺の観光スポット。アクセス："+access:"このエリアを散策して地域の見どころを楽しもう。"),access,cost:0,duration:45,stamina:5,score:30,isAttraction:true});};
  (source.spots||[]).forEach(p=>typeof p==="string"?add(p):add(p.name,p.access||""));
  (source.nearbyPlaces||[]).forEach(p=>typeof p==="string"?add(p):add(p.name,p.access||""));
  (source.walkAreas||[]).forEach(p=>add(p));
  if(!attractions.length){const city=source.city||station.city||station.name||"周辺エリア",pref=source.prefecture||station.prefecture||"この地域";add(city+"の中心市街地散策");add(pref+"の食文化を楽しむ","","地域の名物料理や地元食材を味わおう。");add(pref+"の歴史・文化に触れる");}
  const fallbackRestaurant={
    id:"restaurant:"+String(station.id||station.name)+":fallback",
    name:(source.city||station.city||station.name||"周辺エリア")+"の食事処",
    category:"飲食店",
    source:"fallback",
    missionEligible:false,
    cuisine:"郷土料理",
    signatureDish:(source.prefecture||station.prefecture||"地域")+"の郷土料理",
    description:"地域の食材や郷土料理を味わえる食事処。",
    isAttraction:false
  };
  // 登録済みの周辺スポットも件数制限で欠落させない。
  return attractions.concat([fallbackRestaurant],getLodgingOptionsForNode(node||station).map(p=>{const rates=getLodgingRates(p);return {...p,weekdayCost:rates.weekdayCost,weekendCost:rates.weekendCost,cost:rates.currentCost,checkInTime:"16:00",checkOutTime:"10:00"};}));
}


function getSouvenirOwnedCount(){
 const collection=getSouvenirCollection();
 return souvenirCatalog.items.filter(item=>collection[item.id]).length;
}
async function renderSouvenirEncyclopedia(returnAction){
 await souvenirDataReady;
 const collection=getSouvenirCollection();
 const owned=getSouvenirOwnedCount();
 const selected=renderSouvenirEncyclopedia.selectedPrefecture||"すべて";
 const visible=souvenirCatalog.items.filter(item=>selected==="すべて"||item.prefecture===selected);
 const options=["すべて",...(souvenirCatalog.prefectures||[])].map(pref=>'<option value="'+escapeGameText(pref)+'" '+(selected===pref?'selected':'')+'>'+escapeGameText(pref)+'</option>').join("");
 const groups=(selected==="すべて"?(souvenirCatalog.prefectures||[]):[selected]).map(pref=>{
  const items=visible.filter(item=>item.prefecture===pref);
  if(!items.length)return "";
  const got=items.filter(item=>collection[item.id]).length;
  return '<section class="souvenir-prefecture-group"><div class="souvenir-group-heading"><h2>'+escapeGameText(pref)+'</h2><span>'+got+' / '+items.length+'</span></div><div class="souvenir-card-grid">'+items.map(item=>{
   const entry=collection[item.id],isOwned=!!entry;
   const shopNames=(item.shopIds||[item.shopId]).map(id=>souvenirCatalog.shops.find(shop=>shop.id===id)?.name).filter(Boolean);
   const availability=item.availability==="exclusive"?"拠点限定："+(shopNames[0]||"特定ショップ"):item.availability==="region"?"地域限定："+(item.regionName||shopNames[0]||"特定地域"):"県内共通";
   const availabilityLabel=item.availability==="exclusive"?"この拠点限定":item.availability==="region"?"地域限定":"県内共通";
   return '<article class="souvenir-card '+(isOwned?'is-owned':'is-unknown')+'"><div class="souvenir-card-mark">'+(isOwned?'✦':'?')+'</div><div class="souvenir-card-body"><span class="souvenir-card-category">'+escapeGameText(availabilityLabel)+'</span><span class="souvenir-card-category">'+escapeGameText(item.category)+'</span><h3>'+escapeGameText(item.name)+'</h3><p>'+escapeGameText(item.description)+'</p><small class="souvenir-availability-tag">'+escapeGameText(availability)+'</small><div class="souvenir-card-foot"><span>'+(isOwned?'入手済み':'未入手')+'</span><span>¥'+Number(item.price).toLocaleString("ja-JP")+'</span></div>'+(isOwned?'<small>入手：'+escapeGameText(formatSouvenirAcquiredAt(entry.acquiredAt))+'</small>':'')+'</div></article>';
  }).join("")+'</div></section>';
 }).join("");
 const percent=souvenirCatalog.items.length?Math.floor(owned/souvenirCatalog.items.length*100):0;
 renderGameFrame("お土産図鑑",'<div class="souvenir-summary-panel"><div><span>COLLECTION</span><strong>'+owned+' / '+souvenirCatalog.items.length+' 種類</strong></div><div class="souvenir-progress"><span style="width:'+percent+'%"></span></div><small>全国コンプリート率 '+percent+'%</small></div><label class="souvenir-filter">都道府県<select id="souvenir-prefecture-filter">'+options+'</select></label>'+groups,'戻る',returnAction||(()=>{if(tripInProgress)renderStationScreen();else goHome();}));
 $("#souvenir-prefecture-filter").addEventListener("change",event=>{renderSouvenirEncyclopedia.selectedPrefecture=event.target.value;renderSouvenirEncyclopedia();});
}
async function renderSouvenirShop(place){
 await souvenirDataReady;
 const collection=getSouvenirCollection();
 const items=souvenirCatalog.items.filter(item=>item.availability==="prefecture"?item.prefecture===place.prefecture:(item.shopIds||[item.shopId]).includes(place.shopId));
 const cards=items.map(item=>{
  const owned=!!collection[item.id],canPay=demoGame.money>=item.price;
  return '<article class="souvenir-shop-item"><div class="souvenir-shop-info"><div class="souvenir-shop-tags"><span class="souvenir-card-category">'+escapeGameText(item.category)+'</span>'+(item.availability==="region"?'<span class="souvenir-availability-tag">地域限定</span>':'')+'</div><h3>'+escapeGameText(item.name)+'</h3><p>'+escapeGameText(item.description)+'</p><strong class="souvenir-shop-price">¥'+item.price.toLocaleString("ja-JP")+'</strong></div><button class="place-action souvenir-buy-button" data-buy-souvenir="'+item.id+'" '+(owned||!canPay?'disabled':'')+'>'+(owned?'入手済み':canPay?'購入する':'所持金不足')+'</button></article>';
 }).join("");
 renderGameFrame(place.name,'<div class="souvenir-shop-intro"><p>'+escapeGameText(place.description)+'</p><div class="souvenir-shop-summary"><span>商品 '+items.length+'点</span><strong>所持金 ¥'+Number(demoGame.money||0).toLocaleString("ja-JP")+'</strong></div></div>'+renderStatusBar()+'<div class="souvenir-shop-list">'+(cards||'<p class="souvenir-shop-empty">このショップの商品データがありません。</p>')+'</div><button class="game-outline-button" id="open-shop-collection">お土産図鑑を見る</button>',"街に戻る",renderTownScreen);

 $("#open-shop-collection").addEventListener("click",()=>renderSouvenirEncyclopedia(()=>renderSouvenirShop(place)));
 document.querySelectorAll("[data-buy-souvenir]").forEach(button=>button.addEventListener("click",()=>{
  const item=souvenirCatalog.items.find(entry=>entry.id===button.dataset.buySouvenir);
  if(!item||collection[item.id]||demoGame.money<item.price)return;
  demoGame.money-=item.price;
  collection[item.id]={acquiredAt:new Date().toISOString(),shopId:place.shopId,nodeId:demoGame.station.id};
  saveSouvenirCollection(collection);
  playGameEffect("settlement");
  advanceGame(5);
  saveCurrentTrip();
  renderSouvenirShop(place);
 }));
}

function renderTownScreen() {
  const places=getTownPlaces();
  const categories=["すべて","観光地","娯楽","飲食店","コンビニ","宿泊施設","お土産ショップ","その他"];
  const tabs=categories.map((category,index)=>'<button class="town-tab '+(index===0?'active':'')+'" data-category="'+category+'">'+category+'</button>').join("");
  const visited=new Set(demoGame.visitedPlaces||[]);
  const stampNotice=demoGame.stampNotice?'<div class="stamp-notice-overlay" id="stamp-notice-overlay" role="dialog" aria-modal="true" aria-label="スタンプ獲得"><div class="game-panel stamp-notice-card stamp-notice-modal"><div class="stamp-press-wrap" aria-hidden="true"><div class="stamp-ink">認定</div></div><div class="stamp-notice-copy"><strong>都道府県スタンプ獲得！</strong><p>'+escapeGameText(demoGame.stampNotice.prefecture)+'のスタンプを獲得（'+demoGame.stampNotice.count+' / 47）</p>'+(demoGame.stampNotice.reward?'<p>達成報酬：<strong>¥'+demoGame.stampNotice.reward.toLocaleString("ja-JP")+'</strong></p>':"")+'<button class="game-main-button stamp-notice-dismiss" id="stamp-notice-close" type="button">閉じる</button></div></div></div>':"";
  demoGame.stampNotice=null;
  const currentSeasonKey=({春:"spring",夏:"summer",秋:"autumn",冬:"winter"})[currentGameSeason()]||"spring";
  const currentMonth=currentGameDate().getUTCMonth()+1;
  const seasonalClosedCount=(placeDataByNodeId[demoGame.station.id]?.attractions||[]).filter(place=>!isPlaceAvailableOnDate(place,currentGameDate())).length;
  const seasonNotice=seasonalClosedCount?'<p class="muted seasonal-notice">現在は'+currentGameSeason()+'。季節限定スポットのうち'+seasonalClosedCount+'件は、別の季節に訪問できます。</p>':"";
  const cards=places.map((place,index)=>{
    const isRacecourse=place.facilityType==="racecourse-visit";
    const isVisited=place.isAttraction&&visited.has(place.id);
    const opening=(place.isAttraction||place.category==="飲食店"||place.category==="コンビニ"||place.category==="お土産ショップ")?getPlaceOpeningStatus(place):null;
    const lodging=place.category==="宿泊施設"?getLodgingRates(place):null;
    const scoreMissionTarget=place.isAttraction&&typeof isScoreMissionTargetPlace==="function"&&isScoreMissionTargetPlace(place.id);
    const hours=(place.isAttraction||place.category==="飲食店"||place.category==="コンビニ"||place.category==="お土産ショップ")?'<p class="muted place-hours">営業時間：'+escapeGameText(place.openingHours||"10:00〜20:00")+(opening.label==="訪問可能"?"":" · "+escapeGameText(opening.label))+(Array.isArray(place.closedWeekdays)&&place.closedWeekdays.length?" · 定休日："+place.closedWeekdays.map(day=>["日","月","火","水","木","金","土"][day]).join("・")+"曜":"")+'</p>':"";
    const rates=lodging?'<p class="muted place-hours">平日 ¥'+lodging.weekdayCost.toLocaleString("ja-JP")+' ／ 休日 ¥'+lodging.weekendCost.toLocaleString("ja-JP")+' · IN 16:00 / OUT 翌10:00</p>':"";
    const price=place.category==="コンビニ"?"商品：お菓子・おにぎり・お弁当":place.category==="飲食店"?(place.signatureDish?"名物："+escapeGameText(place.signatureDish):"料理："+escapeGameText(place.cuisine||"各種料理")):place.isAttraction?'合計 ¥'+(place.totalCost??place.cost??0).toLocaleString("ja-JP"):place.cost?'今夜 ¥'+place.cost.toLocaleString("ja-JP"):"無料";
    const detail=place.category==="コンビニ"?"商品を選んで満腹度を回復":place.category==="飲食店"?"メニューから選択":place.category==="宿泊施設"?"チェックイン 16:00":place.category==="お土産ショップ"?((souvenirCatalog.items.filter(item=>item.availability==="prefecture"?item.prefecture===place.prefecture:(item.shopIds||[item.shopId]).includes(place.shopId)).length||3)+"種類のお土産"):place.isAttraction?'合計約'+(place.totalDuration??place.duration??0)+'分':place.duration+'分';
    const disabled=(isVisited&&!isRacecourse)||(opening&&!opening.available);
    const actionLabel=place.category==="コンビニ"||place.category==="お土産ショップ"?"商品を見る":isRacecourse?(opening&&!opening.available?"営業時間外":"競馬場へ"):isVisited?"訪問済み":opening&&!opening.available?(opening.label.startsWith("季節営業期間外")?"季節営業外":opening.label.startsWith("開催日外")?"開催日外":"営業時間外"):place.category==="宿泊施設"?"宿泊":place.category==="飲食店"?"食事する":"行く";
    return '<article class="place-card" data-place-category="'+escapeGameText(place.category)+'"><div class="place-icon">'+gameIcon(place.icon,24)+'</div><div class="place-info"><span class="place-category">'+escapeGameText(place.category)+(isVisited?' · 訪問済み':'')+'</span>'+(scoreMissionTarget?'<span class="mission-tag place-mission-tag">スコアミッション対象</span>':'')+'<h3>'+escapeGameText(place.name)+'</h3><p>'+escapeGameText(place.description)+'</p>'+(place.access?'<p class="muted place-access">アクセス：'+escapeGameText(place.access)+'（'+escapeGameText(place.accessMode||"徒歩・周辺交通")+'）</p>':"")+(place.seasonNote?'<p class="muted place-season">'+escapeGameText(place.seasonNote)+'</p>':"")+(place.seasonalOpeningLabel?'<p class="muted place-season">営業期間：'+escapeGameText(place.seasonalOpeningLabel)+'</p>':"")+(place.eventSchedule?'<p class="muted place-season">開催日：'+escapeGameText(place.eventSchedule.label)+'</p>':"")+hours+rates+'<div class="place-meta"><span>'+price+'</span><span>'+detail+'</span></div></div><button class="place-action" data-visit="'+index+'" '+(disabled?'disabled':'')+'>'+actionLabel+'</button></article>';
  }).join("");
  const nearby=demoGame.station.nearbyPlaces&&demoGame.station.nearbyPlaces.length?demoGame.station.nearbyPlaces:demoGame.station.spots||[];
  const nearbyPanel=nearby.length?'<div class="game-panel"><h2>周辺スポット・アクセス</h2><ul>'+nearby.map(place=>{
    const name=typeof place==="string"?place:place.name;
    const access=typeof place==="string"?"":place.access||"アクセス情報なし";
    return '<li><strong>'+escapeGameText(name)+'</strong> <span class="muted">（'+escapeGameText(access)+'）</span></li>';
  }).join("")+'</ul></div>':"";
  const walkPanel=demoGame.station.walkAreas&&demoGame.station.walkAreas.length?'<div class="game-panel"><h2>徒歩で楽しめるスポット</h2><p>'+demoGame.station.walkAreas.map(escapeGameText).join(" ・ ")+'</p></div>':"";
  showSubScreen('<div class="game-topbar town-game-topbar"><div class="game-topbar-title"><span class="game-eyebrow">TABISURU 47 · 街歩き</span><h1>街歩き</h1></div><div class="game-topbar-actions"><button class="game-back-button" id="town-to-station" type="button">'+gameIcon("back",17)+' 駅へ戻る</button><div class="game-clock">'+gameIcon("clock",17)+' '+gameDateLabel()+' '+gameTime()+'</div></div></div><div class="town-hero"><span class="game-eyebrow">CITY AREA</span><h1>'+escapeGameText(demoGame.station.city)+'</h1><p>'+escapeGameText(demoGame.station.prefecture)+' · 街の施設を選んで行動</p></div>'+walkPanel+nearbyPanel+renderStatusBar()+stampNotice+'<div class="town-heading"><h2>街を散策する</h2><div class="town-heading-actions"><button class="game-outline-button" id="town-pastime">暇つぶし</button><button class="game-outline-button" id="town-rest">休憩する</button></div></div><div class="town-tabs">'+tabs+'</div>'+seasonNotice+'<div class="place-list">'+cards+'</div>');
  $("#stamp-notice-close")?.addEventListener("click",()=>$("#stamp-notice-overlay")?.remove());
  $("#town-to-station").addEventListener("click",renderStationScreen);
  $("#town-rest").addEventListener("click",()=>renderRestScreen("town"));$("#town-pastime").addEventListener("click",()=>renderPastimeScreen("town"));
  document.querySelectorAll("[data-category]").forEach(tab=>tab.addEventListener("click",()=>{
    document.querySelectorAll(".town-tab").forEach(item=>item.classList.remove("active"));
    tab.classList.add("active");
    document.querySelectorAll(".place-card").forEach(card=>card.hidden=tab.dataset.category!=="すべて"&&card.dataset.placeCategory!==tab.dataset.category);
  }));
  document.querySelectorAll("[data-visit]").forEach(button=>button.addEventListener("click",()=>visitPlace(Number(button.dataset.visit))));
}
function formatSleepTime(minutes) {
  const value=((minutes%1440)+1440)%1440;
  return String(Math.floor(value/60)).padStart(2,"0")+":"+String(value%60).padStart(2,"0");
}
function getLodgingCheckoutAbsolute(now=demoGame.minutes%1440) {
  const dayStart=Math.floor(demoGame.minutes/1440)*1440;
  return dayStart+(now>=16*60?1440+10*60:10*60);
}
function getLodgingWakeOptions(now=demoGame.minutes%1440) {
  const earliest=Math.ceil((demoGame.minutes+4*60)/60)*60;
  const latest=getLodgingCheckoutAbsolute(now);
  const options=[];
  for(let minute=earliest;minute<=latest;minute+=60)options.push(minute);
  return options;
}
function renderLodgingScreen(place) {
  const rates=getLodgingRates(place);
  const recovery=getLodgingRecovery(place);
  const now=demoGame.minutes%1440;
  const checkInStart=16*60,checkInEnd=2*60;
  const canCheckIn=now>=checkInStart||now<=checkInEnd;
  const checkoutAbsolute=getLodgingCheckoutAbsolute(now);
  const wakeOptions=getLodgingWakeOptions(now);
  const currentCost=rates.currentCost;
  const canPay=demoGame.money>=currentCost,bathCost=1200,bathOpen=now>=6*60&&now+60<=18*60;
  const canStay=canCheckIn&&canPay&&wakeOptions.length>0;
  const defaultWake=wakeOptions.length?wakeOptions[wakeOptions.length-1]:checkoutAbsolute;
  const defaultSleepHours=Math.floor(Math.max(0,(defaultWake-demoGame.minutes)/60));
  const summary=canCheckIn?"起床予定："+formatSleepTime(defaultWake%1440)+" ／ 睡眠 "+defaultSleepHours+"時間":"チェックインは16:00〜翌2:00です。現在は受付時間外です。";
  const wakeSelect='<label class="sleep-wake-label" for="sleep-wake-time">起床時刻を選択（最低4時間睡眠）</label><select id="sleep-wake-time" class="game-select">'+wakeOptions.map(minute=>'<option value="'+minute+'" '+(minute===defaultWake?'selected':'')+'>'+formatSleepTime(minute%1440)+'（'+Math.floor((minute-demoGame.minutes)/60)+'時間睡眠）</option>').join("")+'</select>';
  showSubScreen('<div class="game-topbar"><div class="game-topbar-title"><span class="game-eyebrow">'+(place.isOnsen?"温泉宿泊施設":"宿泊施設")+'</span><h1>'+escapeGameText(place.name)+'</h1></div><div class="game-topbar-actions"><button class="game-back-button" id="place-back" type="button">'+gameIcon("back",17)+' 街に戻る</button><div class="game-clock">'+gameIcon("clock",17)+' '+gameTime()+'</div></div></div><div class="game-panel sleep-panel"><p>'+escapeGameText(place.description)+'</p>'+
    (place.isOnsen?'<div class="route-meta"><span>日帰り温泉 ¥'+bathCost.toLocaleString("ja-JP")+'</span><span>宿泊 ¥'+currentCost.toLocaleString("ja-JP")+'</span></div><p class="muted">営業時間：06:00〜18:00 ／ 60分・体力+20</p><button class="game-outline-button" id="onsen-bath" '+(demoGame.money>=bathCost&&bathOpen?'':'disabled')+'>'+( !bathOpen?'営業時間外（06:00〜18:00）':demoGame.money<bathCost?'所持金不足':'日帰り温泉を利用する（60分・体力+20）')+'</button>':'')+
    '<p>平日料金：¥'+rates.weekdayCost.toLocaleString("ja-JP")+' ／ 休日料金：¥'+rates.weekendCost.toLocaleString("ja-JP")+'</p><p>今夜の宿泊料金：<strong>¥'+currentCost.toLocaleString("ja-JP")+'</strong>（'+(rates.isWeekend?"休日料金":"平日料金")+'）</p><p>チェックイン受付：16:00〜翌2:00 ／ チェックアウト：10:00まで</p><div class="lodging-recovery-preview" id="sleep-recovery-preview"><strong>'+escapeGameText(recovery.label)+'</strong><span>体力 +'+recovery.staminaPerHour+'/時間 ／ 満腹度 +'+recovery.fullness+'</span>'+(recovery.staminaMax>100?'<small>上限拡張：体力200・満腹度20</small>':'')+'</div>'+wakeSelect+'<div class="sleep-summary" id="sleep-summary">'+summary+'</div><p class="muted">起床時刻は1時間単位で選択できます。4時間以上眠り、10:00までにチェックアウトします。</p>'+(canStay?'<button class="game-main-button" id="confirm-sleep">宿泊して選択した時刻に起床</button>':!canCheckIn?'<p class="muted">チェックインは16:00から翌2:00までです。</p>':!canPay?'<p class="muted">所持金が足りません。</p>':'<p class="muted">選択できる起床時刻がありません。</p>')+'</div>');
  $("#place-back").addEventListener("click",renderTownScreen);
  const wakeSelectElement=$("#sleep-wake-time");
  const summaryElement=$("#sleep-summary");
  if(wakeSelectElement&&summaryElement)wakeSelectElement.addEventListener("change",()=>{
    const wakeAbsolute=Number(wakeSelectElement.value);
    const hours=Math.floor((wakeAbsolute-demoGame.minutes)/60);
    summaryElement.textContent="起床予定："+formatSleepTime(wakeAbsolute%1440)+" ／ 睡眠 "+hours+"時間";
    const preview=$("#sleep-recovery-preview");
    if(preview){
      const expected=Math.min(recovery.staminaPerHour*hours,Math.max(0,recovery.staminaMax-demoGame.stamina));
      preview.innerHTML="<strong>"+escapeGameText(recovery.label)+"</strong><span>体力 +"+expected+"（"+recovery.staminaPerHour+"/時間） ／ 満腹度 +"+recovery.fullness+"</span>"+(recovery.staminaMax>100?"<small>回復上限：体力200・満腹度20</small>":"");
    }
  });
  const bath=$("#onsen-bath");
  if(bath)bath.addEventListener("click",()=>{
    const currentMinute=demoGame.minutes%1440;
    if(demoGame.money<bathCost||currentMinute<6*60||currentMinute+60>18*60)return;
    demoGame.money-=bathCost;playGameEffect("settlement");advanceGame(60,{staminaRecoveryMinutes:60});if(demoGame.gameOver)return;
    const before=demoGame.stamina;demoGame.staminaMax=200;demoGame.stamina=Math.min(200,before+20);const recovered=demoGame.stamina-before;
    demoGame.lastRest={place:place.name,name:"日帰り温泉",minutes:60,recovered,cost:bathCost};saveCurrentTrip();
    renderRestResult({name:"日帰り温泉",place:place.name,time:60,recovery:recovered,cost:bathCost},recovered,true);
  });
  const confirm=$("#confirm-sleep");
  if(confirm)confirm.addEventListener("click",async()=>{
    if(confirm.disabled)return;
    const currentNow=demoGame.minutes%1440;
    const wakeAbsolute=Number($("#sleep-wake-time")?.value);
    const latestWake=getLodgingCheckoutAbsolute(currentNow);
    const stayMinutes=wakeAbsolute-demoGame.minutes;
    if(!(currentNow>=checkInStart||currentNow<=checkInEnd)||demoGame.money<currentCost||!Number.isFinite(wakeAbsolute)||stayMinutes<4*60||wakeAbsolute>latestWake)return;
    confirm.disabled=true;
    confirm.textContent="おやすみなさい…";
    setSleepTransition(true);
    playGameEffect("settlement");
    await Promise.all([fadeOutGameBgm(2600),new Promise(resolve=>window.setTimeout(resolve,2600))]);
    demoGame.money-=currentCost;
    
    advanceGame(stayMinutes,{sleepMinutes:stayMinutes});
    if(demoGame.gameOver){setSleepTransition(false);return;}
    const before=demoGame.stamina;const sleepHours=Math.floor(stayMinutes/60);if(recovery.premium){demoGame.staminaMax=200;demoGame.fullnessMax=20;}const staminaCap=recovery.premium?200:Math.max(100,before);demoGame.stamina=Math.min(staminaCap,demoGame.stamina+recovery.staminaPerHour*sleepHours);
    const staminaRecovered=demoGame.stamina-before;
    const fullnessBefore=demoGame.fullness;const fullnessCap=recovery.premium?20:Math.max(10,fullnessBefore);demoGame.fullness=Math.min(fullnessCap,demoGame.fullness+recovery.fullness);
    const fullnessRecovered=demoGame.fullness-fullnessBefore;
    const plan={bedMinute:currentNow,wakeMinute:wakeAbsolute%1440,sleepMinutes:stayMinutes};
    demoGame.lastSleep={bedtime:formatGameClockMinute(currentNow),wakeTime:formatSleepTime(wakeAbsolute%1440),sleepMinutes:stayMinutes,recovered:staminaRecovered,fullnessRecovered,facility:place.name,checkInTime:"16:00〜02:00",checkOutTime:"10:00"};
    recordTravelLog("lodging",{placeId:place.id,placeName:place.name,lodgingType:place.lodgingType,cost:currentCost,durationMinutes:stayMinutes,staminaRecovered,fullnessRecovered,bedtime:demoGame.lastSleep.bedtime,wakeTime:demoGame.lastSleep.wakeTime});
    const clearedLodgingMissions=state.mode==="score"?updateScoreMissions():[];
    saveCurrentTrip();
    if(demoGame.scoreFinished)return;
    if(clearedLodgingMissions.length)showScoreMissionClear(clearedLodgingMissions,()=>renderSleepResult(place,plan,staminaRecovered,fullnessRecovered));
    else renderSleepResult(place,plan,staminaRecovered,fullnessRecovered);
  });
}
function renderSleepResult(place,plan,recovered,fullnessRecovered=0) {
  setSleepTransition(false);
  renderGameFrame("チェックアウト",'<div class="game-panel sleep-result"><h2>'+escapeGameText(place.name)+'</h2><p>チェックイン：'+formatGameClockMinute(plan.bedMinute)+' ／ チェックアウト：'+formatSleepTime(plan.wakeMinute)+'</p><p>宿泊時間：'+Math.floor(plan.sleepMinutes/60)+'時間</p><p>体力回復：<strong>+'+recovered+'</strong></p><p>満腹度回復：<strong>+'+fullnessRecovered+'</strong></p>'+renderStatusBar()+'</div>',"街に戻る",()=>{startGameBgm();renderTownScreen();});
}

function getMealMenuForCuisine(cuisine,signatureDish="",restaurant=null) {
  if(Array.isArray(restaurant?.menuItems)&&restaurant.menuItems.length){
    const weekday=currentGameDate().getUTCDay();
    return restaurant.menuItems.filter(item=>item.available!==false&&(!Array.isArray(item.availableDays)||item.availableDays.includes(weekday))).map(item=>({id:item.id,tier:item.tier,name:signatureDish+(item.nameSuffix||""),description:item.description,cost:Number(item.price)||0,time:Number(item.durationMinutes)||40,fullness:Number(item.fullness)||6}));
  }
  if(signatureDish)return [
    {tier:"ご当地名物・軽め",name:signatureDish+"（小盛り）",description:"この土地ならではの名物を気軽に味わう。",cost:900,time:25,fullness:4},
    {tier:"ご当地名物",name:signatureDish,description:"地域で親しまれている名物料理を楽しむ。",cost:1500,time:40,fullness:7},
    {tier:"ご当地名物・特別膳",name:signatureDish+"の特別膳",description:"名物料理に小鉢などを添えた少し贅沢な食事。",cost:2600,time:60,fullness:9}
  ];
  const menus={
    "ラーメン":[["ミニラーメン","軽く食べられる小さめの一杯。",650,20,3],["定番ラーメン","店の定番メニューをしっかり味わう。",1100,35,6],["特製チャーシューメン","具材を増やした豪華な一杯。",1800,50,8]],
    "寿司":[["少量にぎり","数貫の握りで軽く楽しむ。",900,25,3],["にぎり寿司セット","握りを中心にした標準的なセット。",1600,40,6],["特上寿司盛り","上質なネタをそろえた豪華な盛り合わせ。",3200,60,8]],
    "蕎麦":[["もりそば（小）","さっと食べられる小盛りの蕎麦。",650,20,3],["天ぷらそば","蕎麦と天ぷらを楽しむ定番の食事。",1300,40,6],["天せいろ・上","天ぷら付きの少し贅沢な蕎麦。",2200,55,8]],
    "うどん":[["小うどん","軽く食べられる小さめのうどん。",550,20,3],["天ぷらうどん","天ぷらを添えた定番の一杯。",1100,35,6],["天ぷら・肉うどん御膳","具材や小鉢も楽しめる豪華な食事。",1900,50,8]],
    "定食":[["小鉢とご飯","小鉢を中心にした軽めの食事。",700,25,3],["日替わり定食","主菜とご飯をしっかり楽しむ。",1100,35,6],["刺身・焼魚の豪華定食","品数の多い少し贅沢な定食。",1900,50,8]],
    "中華料理":[["点心セット","点心を中心にした軽めのセット。",750,25,3],["五目炒飯・餃子セット","炒飯と餃子を楽しむ定番セット。",1200,40,6],["中華料理コース","複数の料理を楽しむ豪華な食事。",2600,60,8]],
    "郷土料理":[["郷土料理の小鉢","地域の味を少しずつ楽しむ。",800,25,3],["名物料理定食","地域の名物料理を味わう定番の食事。",1400,40,6],["郷土料理の会席","地域の料理を複数品楽しむ豪華な食事。",2800,65,8]],
    "洋食":[["サンドイッチセット","軽く食べられる洋食メニュー。",750,20,3],["洋食プレート","主菜と付け合わせを楽しむ。",1400,40,6],["ステーキ・洋食コース","少し贅沢な洋食メニュー。",3000,60,8]]
  };
  return (menus[cuisine]||menus["定食"]).map((item,index)=>({tier:["軽食","普通の食事","豪華な食事"][index],name:item[0],description:item[1],cost:item[2],time:item[3],fullness:item[4]}));
}
function getMealOpeningStatus(place,duration=40){return getPlaceOpeningStatus({...place,duration:Math.max(1,Number(duration)||40),lastAdmissionTime:""});}
function isPremiumMeal(place,item){return Number(item?.cost)>=2600||place?.premium===true||/高級|割烹|料亭|会席/.test(String(place?.name||"")+" "+String(place?.businessHoursType||""));}
function renderConvenienceStore(place) {
  const items=[
    {name:"お菓子",description:"チョコレートやスナックなど、手軽に食べられるお菓子。",price:700,fullness:2},
    {name:"おにぎり",description:"具材を選べる定番のおにぎり。",price:1200,fullness:4},
    {name:"お弁当",description:"主菜とご飯がそろったボリュームのあるお弁当。",price:2200,fullness:7}
  ];
  const cards=items.map((item,index)=>{
    const convenienceCap=Math.max(10,demoGame.fullness);
    const canPay=demoGame.money>=item.price,canEat=demoGame.fullness<convenienceCap;
    const recovered=Math.min(item.fullness,Math.max(0,convenienceCap-demoGame.fullness));
    return '<article class="route-card rest-option"><div class="route-card-head"><div><span class="route-type">24時間いつでも購入可能</span><h2>'+escapeGameText(item.name)+'</h2><p>'+escapeGameText(item.description)+'</p></div><div class="next-time"><strong>+'+recovered+'</strong><span>満腹度</span></div></div><div class="route-meta"><span>約5分</span><span>¥'+item.price.toLocaleString("ja-JP")+'</span></div><button class="game-main-button" data-convenience-item="'+index+'" '+(canPay&&canEat?'':'disabled')+'>'+(canEat?(canPay?"購入する":"所持金不足"):"満腹です")+'</button></article>';
  }).join("");
  renderGameFrame("コンビニ",'<div class="game-panel"><p>'+escapeGameText(place.name)+'</p><p>営業時間：24時間営業・定休日なし</p><p>現在の満腹度：<strong>'+demoGame.fullness+'/'+getFullnessMax()+'</strong></p><p class="muted">コンビニ商品は通常の飲食店より価格が高めです。短時間で購入でき、早朝・深夜でも利用できます。</p></div><div class="route-list rest-list">'+cards+'</div>',"街に戻る",renderTownScreen);
  document.querySelectorAll("[data-convenience-item]").forEach(button=>button.addEventListener("click",()=>{
    const item=items[Number(button.dataset.convenienceItem)];
    if(!item||demoGame.money<item.price||demoGame.fullness>=Math.max(10,demoGame.fullness))return;
    demoGame.money-=item.price;
    playGameEffect("settlement");
    advanceGame(5,{fullnessRecoveryMinutes:5});
    if(demoGame.gameOver)return;
    const before=demoGame.fullness;
    const convenienceCap=Math.max(10,before);
    demoGame.fullness=Math.min(convenienceCap,before+item.fullness);
    const recovered=demoGame.fullness-before;
    demoGame.lastMeal={restaurant:place.name,name:item.name,minutes:5,cost:item.price,recovered};
    recordTravelLog("meal",{restaurantId:place.id,restaurant:place.name,dish:item.name,cost:item.price,durationMinutes:5,fullnessRecovered:recovered});
    saveCurrentTrip();
    renderGameFrame("購入完了",'<div class="game-panel sleep-result"><h2>'+escapeGameText(item.name)+'</h2><p>'+escapeGameText(place.name)+'</p><p>購入時間：5分</p><p>料金：¥'+item.price.toLocaleString("ja-JP")+'</p><p>満腹度回復：<strong>+'+recovered+'</strong></p>'+renderStatusBar()+'</div>',"街に戻る",renderTownScreen);
  }));
}
function renderMealScreen(place) {
  const menu=getMealMenuForCuisine(place.cuisine,place.signatureDish||"",place);
  const cards=menu.map((item,index)=>{
    const mealOpening=getMealOpeningStatus(place,item.time);
    const canPay=demoGame.money>=item.cost;
    const premiumMeal=isPremiumMeal(place,item);
    const mealCap=premiumMeal?20:Math.max(10,demoGame.fullness);
    const canEat=demoGame.fullness<mealCap;
    return '<article class="route-card rest-option"><div class="route-card-head"><div><span class="route-type">'+escapeGameText(item.tier)+'</span><h2>'+escapeGameText(item.name)+'</h2><p>'+escapeGameText(item.description)+'</p></div><div class="next-time"><strong>+'+Math.min(item.fullness,Math.max(0,mealCap-demoGame.fullness))+'</strong><span>満腹度</span></div></div><div class="route-meta"><span>'+item.time+'分</span><span>¥'+item.cost.toLocaleString("ja-JP")+'</span></div><button class="game-main-button" data-meal="'+index+'" '+(canPay&&canEat&&mealOpening.available?'':'disabled')+'>'+( !mealOpening.available?escapeGameText(mealOpening.label):canEat?(canPay?"これを食べる":"所持金不足"):"満腹です")+'</button></article>';
  }).join("");
  renderGameFrame("食事",'<div class="game-panel"><p>'+escapeGameText(place.name)+'</p><p>営業時間：'+escapeGameText(place.openingHours||"10:00〜20:00")+(Array.isArray(place.closedWeekdays)&&place.closedWeekdays.length?' ／ 定休日：'+place.closedWeekdays.map(day=>["日","月","火","水","木","金","土"][day]).join("・")+'曜':'')+'</p><p>現在の満腹度：<strong>'+demoGame.fullness+'/' +getFullnessMax() + '</strong></p><p class="muted">営業時間内に食事が終わるメニューを選べます。</p></div><div class="route-list rest-list">'+cards+'</div>',"街に戻る",renderTownScreen);
  document.querySelectorAll("[data-meal]").forEach(button=>button.addEventListener("click",()=>{
    const item=menu[Number(button.dataset.meal)];
    if(!item||demoGame.money<item.cost||demoGame.fullness>=(isPremiumMeal(place,item)?20:Math.max(10,demoGame.fullness))||!getMealOpeningStatus(place,item.time).available)return;
    demoGame.money-=item.cost;
    playGameEffect("settlement");
    advanceGame(item.time,{fullnessRecoveryMinutes:item.time});
    if(demoGame.gameOver)return;
    const before=demoGame.fullness;
    const premiumMeal=isPremiumMeal(place,item);
    if(premiumMeal)demoGame.fullnessMax=20;
    const mealCap=premiumMeal?20:Math.max(10,before);
    demoGame.fullness=Math.min(mealCap,demoGame.fullness+item.fullness);
    const recovered=demoGame.fullness-before;
    demoGame.lastMeal={restaurant:place.name,name:item.name,minutes:item.time,cost:item.cost,recovered};
    recordTravelLog("meal",{restaurantId:place.id,restaurant:place.name,dish:item.name,cost:item.cost,durationMinutes:item.time,fullnessRecovered:recovered});
    if(state.mode==="score"){
      const restaurantId=String(place.id).replace(/^restaurant:[^:]+:/,"");
      demoGame.scoreVisitedRestaurants=Array.from(new Set([...(demoGame.scoreVisitedRestaurants||[]),demoGame.station.id+":"+restaurantId]));
      var clearedMissions=updateScoreMissions();
    }
    saveCurrentTrip();
    if(state.mode==="score"&&clearedMissions?.length)showScoreMissionClear(clearedMissions,renderTownScreen);else renderMealResult(place,item,recovered);
  }));
}
function renderMealResult(place,item,recovered) {
  renderGameFrame("食事完了",'<div class="game-panel sleep-result"><h2>'+escapeGameText(item.name)+'</h2><p>'+escapeGameText(place.name)+'</p><p>食事時間：'+item.time+'分</p><p>料金：¥'+item.cost.toLocaleString("ja-JP")+'</p><p>満腹度回復：<strong>+'+recovered+'</strong></p>'+renderStatusBar()+'<p>現在時刻：'+gameDateLabel()+' '+gameTime()+'</p></div>',"街に戻る",renderTownScreen);
}


function getStampRallyState(){
 if(!demoGame.stampRally||typeof demoGame.stampRally!=="object")demoGame.stampRally={prefectures:[],rewards:[]};
 if(!Array.isArray(demoGame.stampRally.prefectures))demoGame.stampRally.prefectures=[];
 if(!Array.isArray(demoGame.stampRally.rewards))demoGame.stampRally.rewards=[];
 if(!Array.isArray(demoGame.stampRally.sheets))demoGame.stampRally.sheets=[];
 return demoGame.stampRally;
}
function registerPrefectureStamp(prefecture){
 if(!prefecture)return null;
 const rally=getStampRallyState();
 if(rally.prefectures.includes(prefecture))return null;
 rally.prefectures.push(prefecture);
 recordTravelLog("event",{title:"都道府県スタンプ獲得",detail:prefecture,eventType:"stamp"});
 const count=rally.prefectures.length;
 const milestones=[{count:5,reward:10000},{count:10,reward:25000},{count:20,reward:60000},{count:30,reward:120000},{count:47,reward:250000}];
 const earned=milestones.filter(item=>count>=item.count&&!rally.rewards.includes(item.count));
 let total=0;
 earned.forEach(item=>{rally.rewards.push(item.count);total+=item.reward;});
 if(total>0)demoGame.money+=total;
 demoGame.stampNotice={prefecture,count,reward:total};
 playMissionClearSound();
 return demoGame.stampNotice;
}
const STAMP_RALLY_DEFINITIONS=[{"id":"hot-spring-tour","icon":"♨️","name":"全国温泉巡り","description":"全国の名湯・温泉地を巡るスタンプラリー。対象の温泉地に到着するとシートを入手し、その場でスタンプが押されます。","triggerLabel":"対象の温泉地に到着","targets":[{"id":"shibata-sta","name":"月岡温泉","prefecture":"新潟県"},{"id":"murakami-sta","name":"瀬波温泉","prefecture":"新潟県"},{"id":"echigoyuzawa-sta","name":"越後湯沢温泉","prefecture":"新潟県"},{"id":"oshimambe-sta","name":"洞爺湖温泉","prefecture":"北海道"},{"id":"noboribetsu-sta","name":"登別温泉","prefecture":"北海道"},{"id":"aomori-sta","name":"酸ヶ湯温泉","prefecture":"青森県"},{"id":"hirosaki-sta","name":"青荷温泉","prefecture":"青森県"},{"id":"iwaki-sta","name":"いわき湯本温泉","prefecture":"福島県"},{"id":"zao-area","name":"蔵王温泉街","prefecture":"山形県"},{"id":"kobe-sta","name":"有馬温泉","prefecture":"兵庫県"},{"id":"matsuyama-sta","name":"道後温泉本館","prefecture":"愛媛県"},{"id":"beppu-sta","name":"別府温泉","prefecture":"大分県"},{"id":"shibukawa-sta","name":"伊香保温泉","prefecture":"群馬県"},{"id":"minakami-sta","name":"水上温泉","prefecture":"群馬県"},{"id":"naruko-onsen-sta","name":"鳴子温泉街","prefecture":"宮城県"},{"id":"ginzan-area","name":"銀山温泉街","prefecture":"山形県"},{"id":"wakuraonsen-sta","name":"和倉温泉街","prefecture":"石川県"},{"id":"kagaonsen-sta","name":"山中温泉・鶴仙渓","prefecture":"石川県"},{"id":"awaraonsen-sta","name":"あわら温泉街","prefecture":"福井県"},{"id":"iiyama-sta","name":"野沢温泉","prefecture":"長野県"},{"id":"gero-sta","name":"下呂温泉街","prefecture":"岐阜県"},{"id":"unazuki-onsen-area","name":"宇奈月温泉街","prefecture":"富山県"},{"id":"yudanaka-sta","name":"渋温泉","prefecture":"長野県"},{"id":"shin-hotaka-area","name":"奥飛騨温泉郷","prefecture":"岐阜県"},{"id":"shuzenji-sta","name":"修善寺温泉街","prefecture":"静岡県"},{"id":"rail-1121425","name":"あつみ温泉街・温海川","prefecture":"山形県"},{"id":"rail-1121612","name":"赤湯温泉","prefecture":"山形県"},{"id":"rail-1140220","name":"下部温泉郷・身延山周辺","prefecture":"山梨県"},{"id":"rail-1131129","name":"石和温泉郷","prefecture":"山梨県"},{"id":"rail-1161603","name":"城崎温泉街・外湯めぐり","prefecture":"兵庫県"},{"id":"rail-1170108","name":"玉造温泉街","prefecture":"島根県"},{"id":"gotsu-sta","name":"有福温泉","prefecture":"島根県"},{"id":"nagatoshi-sta","name":"長門湯本温泉","prefecture":"山口県"},{"id":"kurayoshi-sta","name":"三朝温泉","prefecture":"鳥取県"},{"id":"kamisuwa-sta","name":"上諏訪温泉街","prefecture":"長野県"},{"id":"rail-1122118","name":"赤倉温泉街","prefecture":"山形県"},{"id":"kirishima-jingu-sta","name":"霧島温泉郷","prefecture":"鹿児島県"},{"id":"takeo-onsen-sta","name":"武雄温泉楼門","prefecture":"佐賀県"},{"id":"sakunami-sta","name":"作並温泉","prefecture":"宮城県"},{"id":"shinano-omachi-sta","name":"大町温泉郷（路線バス）","prefecture":"長野県"},{"id":"minami-otari-sta","name":"小谷温泉方面（路線バス）","prefecture":"長野県"},{"id":"togari-nozawaonsen-sta","name":"戸狩温泉郷","prefecture":"長野県"}],"milestones":[{"count":3,"reward":5000},{"count":5,"reward":15000},{"count":8,"reward":30000}]},{"id":"castle-tour","icon":"🏯","name":"日本の名城巡り","description":"各地に残る名城と城下町を訪ねるスタンプラリー。","triggerLabel":"対象の城郭・城下町に到着","targets":[{"id":"himeji-sta","name":"姫路城","prefecture":"兵庫県"},{"id":"matsumoto-sta","name":"松本城","prefecture":"長野県"},{"id":"rail-1160102","name":"彦根城・城下町","prefecture":"滋賀県"},{"id":"matsue-sta","name":"松江城","prefecture":"島根県"},{"id":"kumamoto-sta","name":"熊本城","prefecture":"熊本県"},{"id":"okayama-sta","name":"岡山城","prefecture":"岡山県"},{"id":"hirosaki-sta","name":"弘前城","prefecture":"青森県"},{"id":"aizuwakamatsu-sta","name":"鶴ヶ城","prefecture":"福島県"},{"id":"nagoya-sta","name":"名古屋城","prefecture":"愛知県"},{"id":"hakodate-sta","name":"五稜郭","prefecture":"北海道"},{"id":"iwate-morioka-sta","name":"盛岡城跡","prefecture":"岩手県"},{"id":"sendai-sta","name":"仙台城跡","prefecture":"宮城県"},{"id":"yamagata-sta","name":"山形城跡","prefecture":"山形県"},{"id":"shin-shirakawa-sta","name":"白河小峰城","prefecture":"福島県"},{"id":"mito-sta","name":"水戸城","prefecture":"茨城県"},{"id":"kawagoe-sta","name":"川越城","prefecture":"埼玉県"},{"id":"odawara-sta","name":"小田原城","prefecture":"神奈川県"},{"id":"kofu-sta","name":"甲府城","prefecture":"山梨県"},{"id":"ueda-sta","name":"上田城","prefecture":"長野県"},{"id":"komoro-sta","name":"小諸城","prefecture":"長野県"},{"id":"shibata-sta","name":"新発田城","prefecture":"新潟県"},{"id":"takaoka-sta","name":"高岡城跡","prefecture":"富山県"},{"id":"nanao-sta","name":"七尾城跡","prefecture":"石川県"},{"id":"fukui-sta","name":"福井城址","prefecture":"福井県"},{"id":"gifu-sta","name":"岐阜城","prefecture":"岐阜県"},{"id":"rail-1150219","name":"岡崎城","prefecture":"愛知県"},{"id":"osaka-sta","name":"大阪城","prefecture":"大阪府"},{"id":"wakayama-sta","name":"和歌山城","prefecture":"和歌山県"},{"id":"tottori-sta","name":"鳥取城跡","prefecture":"鳥取県"},{"id":"tsuyama-sta","name":"津山城","prefecture":"岡山県"},{"id":"fukuyama-sta","name":"福山城","prefecture":"広島県"},{"id":"marugame-sta","name":"丸亀城","prefecture":"香川県"},{"id":"matsuyama-sta","name":"松山城","prefecture":"愛媛県"},{"id":"kochi-sta","name":"高知城","prefecture":"高知県"},{"id":"saga-sta","name":"佐賀城","prefecture":"佐賀県"},{"id":"kagoshima-chuo-sta","name":"鹿児島城跡","prefecture":"鹿児島県"},{"id":"shiroishi-sta","name":"白石城","prefecture":"宮城県"}],"milestones":[{"count":3,"reward":5000},{"count":5,"reward":15000},{"count":8,"reward":30000}]},{"id":"garden-tour","icon":"🌸","name":"日本の名園巡り","description":"歴史ある大名庭園や名勝庭園を巡るスタンプラリー。","triggerLabel":"対象の庭園がある拠点に到着","targets":[{"id":"mito-sta","name":"偕楽園","prefecture":"茨城県"},{"id":"kanazawa-sta","name":"兼六園","prefecture":"石川県"},{"id":"takamatsu-sta","name":"栗林公園","prefecture":"香川県"},{"id":"obihiro-sta","name":"真鍋庭園","prefecture":"北海道"},{"id":"hofu-sta","name":"毛利氏庭園","prefecture":"山口県"},{"id":"okayama-sta","name":"岡山後楽園","prefecture":"岡山県"},{"id":"himeji-sta","name":"好古園","prefecture":"兵庫県"},{"id":"shinjuku-sta","name":"新宿御苑","prefecture":"東京都"}],"milestones":[{"count":3,"reward":5000},{"count":5,"reward":15000},{"count":8,"reward":30000}]},{"id":"heritage-tour","icon":"🏛️","name":"世界遺産・歴史探訪","description":"世界遺産や日本を代表する歴史文化遺産を巡るスタンプラリー。","triggerLabel":"対象の歴史文化遺産がある拠点に到着","targets":[{"id":"nikko-sta","name":"日光東照宮","prefecture":"栃木県"},{"id":"miyajima-area","name":"厳島神社","prefecture":"広島県"},{"id":"shirakawa-area","name":"白川郷合掌造り集落","prefecture":"岐阜県"},{"id":"rail-1160707","name":"法隆寺・斑鳩の里","prefecture":"奈良県"},{"id":"rail-1163617","name":"高野山・九度山の歴史文化","prefecture":"和歌山県"},{"id":"ichinoseki-sta","name":"中尊寺・平泉の文化遺産","prefecture":"岩手県"},{"id":"iwami-ginzan-area","name":"石見銀山遺跡","prefecture":"島根県"},{"id":"rail-1190504","name":"吉野ヶ里歴史公園","prefecture":"佐賀県"},{"id":"sado-area","name":"佐渡島の金山","prefecture":"新潟県"},{"id":"shiretoko-misaki","name":"知床","prefecture":"北海道"},{"id":"yakushima-area","name":"屋久島","prefecture":"鹿児島県"},{"id":"fuji-area","name":"富士山","prefecture":"山梨県"},{"id":"joshu-tomioka-sta","name":"富岡製糸場","prefecture":"群馬県"},{"id":"kyoto-sta","name":"古都京都の文化財","prefecture":"京都府"},{"id":"nara-sta","name":"古都奈良の文化財","prefecture":"奈良県"},{"id":"hiroshima-sta","name":"原爆ドーム","prefecture":"広島県"},{"id":"nagasaki-sta","name":"長崎と天草地方の潜伏キリシタン関連遺産","prefecture":"長崎県"},{"id":"koyasan-area","name":"紀伊山地の霊場・高野山","prefecture":"和歌山県"},{"id":"kumano-area","name":"紀伊山地の霊場・熊野古道","prefecture":"和歌山県"},{"id":"nago-area","name":"沖縄島北部の自然遺産","prefecture":"沖縄県"},{"id":"hakodate-sta","name":"北海道・北東北の縄文遺跡群（道南）","prefecture":"北海道"},{"id":"hirosaki-sta","name":"白神山地・縄文遺跡群","prefecture":"青森県"},{"id":"iwate-morioka-sta","name":"平泉の文化遺産","prefecture":"岩手県"},{"id":"tokyo-sta","name":"ル・コルビュジエの建築作品","prefecture":"東京都"},{"id":"himeji-sta","name":"姫路城","prefecture":"兵庫県"},{"id":"kagoshima-chuo-sta","name":"明治日本の産業革命遺産（鹿児島）","prefecture":"鹿児島県"}],"milestones":[{"count":3,"reward":5000},{"count":5,"reward":15000},{"count":8,"reward":30000}]},{"id":"ramen-tour","icon":"🍜","name":"日本ご当地ラーメン巡り","description":"各地のご当地ラーメンを訪ねるスタンプラリー。対象の街に到着するとシートを入手し、その場でスタンプが押されます。","triggerLabel":"ご当地ラーメンの街に到着","targets":[{"id":"sapporo-sta","name":"札幌ラーメン","prefecture":"北海道"},{"id":"asahikawa-sta","name":"旭川ラーメン","prefecture":"北海道"},{"id":"kitakata-sta","name":"喜多方ラーメン","prefecture":"福島県"},{"id":"niigata-sta","name":"新潟あっさり醤油ラーメン","prefecture":"新潟県"},{"id":"tokyo-sta","name":"東京ラーメン","prefecture":"東京都"},{"id":"yokohama-sta","name":"横浜家系ラーメン","prefecture":"神奈川県"},{"id":"nagoya-sta","name":"台湾ラーメン","prefecture":"愛知県"},{"id":"kyoto-sta","name":"京都ラーメン","prefecture":"京都府"},{"id":"onomichi-sta","name":"尾道ラーメン","prefecture":"広島県"},{"id":"hakata-sta","name":"博多ラーメン","prefecture":"福岡県"},{"id":"kumamoto-sta","name":"熊本ラーメン","prefecture":"熊本県"},{"id":"kagoshima-chuo-sta","name":"鹿児島ラーメン","prefecture":"鹿児島県"}],"milestones":[{"count":3,"reward":5000},{"count":5,"reward":15000},{"count":8,"reward":30000}]},{"id":"dam-tour","icon":"💧","name":"日本のダム巡り","description":"山あいのダムや大規模な水辺の景観を訪ねるスタンプラリー。対象ダムへのアクセス拠点に到着するとスタンプが押されます。","triggerLabel":"ダムへのアクセス拠点に到着","targets":[{"id":"sapporo-sta","name":"豊平峡ダム方面","prefecture":"北海道"},{"id":"tateyama-area","name":"黒部ダム（立山方面）","prefecture":"富山県"},{"id":"shinano-omachi-sta","name":"高瀬ダム（七倉方面）","prefecture":"長野県"},{"id":"minakami-sta","name":"矢木沢ダム・奈良俣ダム方面","prefecture":"群馬県"},{"id":"kofu-sta","name":"広瀬ダム方面","prefecture":"山梨県"},{"id":"gifu-sta","name":"徳山ダム方面","prefecture":"岐阜県"},{"id":"kurobe-unazukionsen-sta","name":"宇奈月ダム方面","prefecture":"富山県"},{"id":"miyoshi-sta","name":"土師ダム方面","prefecture":"広島県"},{"id":"matsuyama-sta","name":"石手川ダム方面","prefecture":"愛媛県"},{"id":"kumamoto-sta","name":"緑川ダム方面","prefecture":"熊本県"}],"milestones":[{"count":3,"reward":5000},{"count":5,"reward":15000},{"count":8,"reward":30000}]}];
const THEME_STAMP_MILESTONES=[{count:3,reward:5000},{count:5,reward:15000},{count:8,reward:30000}];
function shuffleStampTargets(items){
 const shuffled=[...items];
 for(let i=shuffled.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];
 }
 return shuffled;
}
const STAMP_PREFECTURE_NORTH_TO_SOUTH=["北海道","青森県","秋田県","岩手県","山形県","宮城県","福島県","茨城県","栃木県","群馬県","埼玉県","千葉県","東京都","神奈川県","新潟県","富山県","石川県","福井県","山梨県","長野県","岐阜県","静岡県","愛知県","三重県","滋賀県","京都府","兵庫県","大阪府","奈良県","和歌山県","鳥取県","島根県","岡山県","広島県","山口県","香川県","徳島県","愛媛県","高知県","福岡県","佐賀県","長崎県","大分県","熊本県","宮崎県","鹿児島県","沖縄県"];
function sortStampTargetsByRegion(targets){
 const order=new Map(STAMP_PREFECTURE_NORTH_TO_SOUTH.map((prefecture,index)=>[prefecture,index]));
 return [...targets].sort((a,b)=>(order.get(a.prefecture)??999)-(order.get(b.prefecture)??999)||String(a.name||"").localeCompare(String(b.name||""),"ja"));
}
function createThemeStampSheet(def,nodeId,rallyState){
 const startTarget=def.targets.find(item=>item.id===nodeId);
 if(!startTarget||def.targets.length<8)return null;
 const selected=[startTarget,...shuffleStampTargets(def.targets.filter(item=>item.id!==nodeId)).slice(0,7)];
 const targets=sortStampTargetsByRegion(selected);
 const sheet={id:def.id,acquiredAt:gameDateKey(),acquiredAtNode:nodeId,targets,stamps:[nodeId],rewards:[]};
 rallyState.sheets.push(sheet);
 return sheet;
}
function migrateThemeStampSheet(def,sheet){
 if(Array.isArray(sheet.targets)&&sheet.targets.length)return sheet;
 const validIds=new Set(def.targets.map(item=>item.id));
 const preserved=(sheet.stamps||[]).filter(id=>validIds.has(id));
 const selected=[...new Set(preserved)];
 const remaining=shuffleStampTargets(def.targets.filter(item=>!selected.includes(item.id)));
 while(selected.length<8&&remaining.length)selected.push(remaining.shift().id);
 sheet.targets=selected.map(id=>def.targets.find(item=>item.id===id)).filter(Boolean);
 if(!Array.isArray(sheet.rewards))sheet.rewards=[];
 if(!Array.isArray(sheet.stamps))sheet.stamps=[];
 return sheet;
}
function renderThemeStampGlyph(id){
 const glyphs={
  "hot-spring-tour":'<path d="M18 49c-5-5 5-8 0-13s5-8 0-13M32 49c-5-5 5-8 0-13s5-8 0-13M46 49c-5-5 5-8 0-13s5-8 0-13"/><path d="M12 53h40"/>',
  "castle-tour":'<path d="M13 52V25h8V17h7v8h8V17h7v8h8v27z"/><path d="M25 52V39h14v13M8 52h48M17 32h5m20 0h5"/>',
  "garden-tour":'<path d="M32 52V30M32 39c-10 0-15-5-15-13 9 0 15 5 15 13ZM32 34c0-10 6-16 16-16 0 10-6 16-16 16Z"/><path d="M20 52h24"/>',
  "heritage-tour":'<path d="M12 52h40M17 52V24h30v28M12 24h40L32 11zM24 30v15m16-15v15"/>',
  "ramen-tour":'<path d="M10 31h44l-5 17H15zM8 31h48M18 25c-3-4 3-5 0-9m14 9c-3-4 3-5 0-9m14 9c-3-4 3-5 0-9"/><path d="M20 39h24"/>',
  "dam-tour":'<path d="M12 52 21 16h22l9 36zM18 39h28M16 47h32"/><path d="M26 16v36m12-36v36"/>'
 };
 return '<svg class="stamp-icon-svg" viewBox="0 0 64 64" role="img" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">'+(glyphs[id]||'<path d="M18 10h28v44l-14-9-14 9z"/>')+'</g></svg>';
}
function checkStampRallyArrival(nodeId){
 const node=transportNodes.find(item=>item.id===nodeId);if(!node)return null;
 const rallyState=getStampRallyState();const notices=[];
 STAMP_RALLY_DEFINITIONS.forEach(def=>{
  if(!def.targets.some(item=>item.id===nodeId))return;
  let sheet=rallyState.sheets.find(item=>item.id===def.id),acquired=false,reward=0;
  if(!sheet){
   sheet=createThemeStampSheet(def,nodeId,rallyState);
   acquired=!!sheet;
   if(!sheet)return;
  }else{
   sheet=migrateThemeStampSheet(def,sheet);
   if(!sheet||!sheet.targets.some(item=>item.id===nodeId)||sheet.stamps.includes(nodeId))return;
   sheet.stamps.push(nodeId);
   THEME_STAMP_MILESTONES.filter(item=>sheet.stamps.length>=item.count&&!sheet.rewards.includes(item.count)).forEach(item=>{sheet.rewards.push(item.count);reward+=item.reward;});
   if(reward)demoGame.money+=reward;
  }
  notices.push({id:def.id,name:def.name,nodeName:node.name,count:sheet.stamps.length,total:sheet.targets.length,reward,acquired});
 });
 if(notices.length){
  if(!Array.isArray(demoGame.themeStampNotices))demoGame.themeStampNotices=[];
  demoGame.themeStampNotices.push(...notices);
  playMissionClearSound();
 }
 return notices[notices.length-1]||null;
}
function renderThemeStampNotice(){
 if(!Array.isArray(demoGame.themeStampNotices))demoGame.themeStampNotices=[];
 if(!demoGame.themeStampNotices.length&&demoGame.themeStampNotice){demoGame.themeStampNotices.push(demoGame.themeStampNotice);demoGame.themeStampNotice=null;}
 const notice=demoGame.themeStampNotices.shift();if(!notice)return "";
 return '<div class="stamp-notice-overlay" id="stamp-notice-overlay" role="dialog" aria-modal="true" aria-label="スタンプ獲得"><div class="game-panel theme-stamp-notice stamp-notice-card stamp-notice-modal"><div class="stamp-press-wrap" aria-hidden="true"><div class="stamp-ink">'+renderThemeStampGlyph(notice.id)+'</div></div><div class="stamp-notice-copy"><strong>'+(notice.acquired?'スタンプラリーシートを入手！':'スタンプを獲得！')+'</strong><p>'+escapeGameText(notice.name)+'：'+escapeGameText(notice.nodeName)+'</p><p>'+notice.count+' / '+notice.total+'か所'+(notice.reward?' · 報酬 ¥'+notice.reward.toLocaleString("ja-JP"):'')+'</p><button class="game-main-button stamp-notice-dismiss" id="stamp-notice-close" type="button">閉じる</button></div></div></div>';
}
function renderStampRally(){
 const rally=getStampRallyState();
 const prefectures=[...new Set(transportNodes.map(node=>node.prefecture).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"ja"));
 const earned=new Set(rally.prefectures);
 const milestones=[{count:5,reward:10000},{count:10,reward:25000},{count:20,reward:60000},{count:30,reward:120000},{count:47,reward:250000}];
 const progress=milestones.map(item=>'<div class="game-panel"><strong>'+item.count+'都道府県達成</strong><p>賞金：¥'+item.reward.toLocaleString("ja-JP")+'</p><small>'+(rally.rewards.includes(item.count)?'獲得済み':rally.prefectures.length>=item.count?'達成・獲得可能':'あと'+Math.max(0,item.count-rally.prefectures.length)+'県')+'</small></div>').join("");
 const stamps=prefectures.map(pref=>'<div class="game-panel"><strong>'+(earned.has(pref)?'● ':'○ ')+escapeGameText(pref)+'</strong><small>'+(earned.has(pref)?'スタンプ獲得済み':'未獲得')+'</small></div>').join("");
 const themeSheets=STAMP_RALLY_DEFINITIONS.filter(def=>rally.sheets.some(item=>item.id===def.id)).map(def=>{
  const sheet=rally.sheets.find(item=>item.id===def.id),targets=sheet?.targets?.length?sheet.targets:def.targets,count=sheet?.stamps?.length||0,stamped=new Set(sheet?.stamps||[]);
  const rewards=THEME_STAMP_MILESTONES.map(item=>'<div class="game-panel"><strong>'+item.count+'か所達成</strong><p>賞金：¥'+item.reward.toLocaleString("ja-JP")+'</p><small>'+(sheet?.rewards?.includes(item.count)?'獲得済み':count>=item.count?'達成':'あと'+Math.max(0,item.count-count)+'か所')+'</small></div>').join("");
  const targetCards=sortStampTargetsByRegion(targets).map(item=>{const hub=transportNodes.find(node=>node.id===item.id);const hubName=hub?.name||hub?.city||item.prefecture;return '<div class="game-panel"><strong>'+(stamped.has(item.id)?'● ':'○ ')+escapeGameText(item.name)+'</strong><small>拠点：'+escapeGameText(hubName)+' · '+escapeGameText(item.prefecture)+(stamped.has(item.id)?' · 獲得済み':' · 未獲得')+'</small></div>';}).join("");
  return '<section class="theme-stamp-sheet"><div class="game-panel"><span class="game-eyebrow">THEME STAMP RALLY</span><h3><span class="theme-stamp-icon" aria-hidden="true">'+renderThemeStampGlyph(def.id)+'</span> '+escapeGameText(def.name)+'</h3><p>'+escapeGameText(def.description)+'</p><p><strong>シート入手済み</strong> · スタート地点：'+escapeGameText(sheet?.targets?.[0]?.name||def.targets.find(item=>item.id===sheet?.acquiredAtNode)?.name||"訪問地点")+'</p><div class="travel-status"><div><span>スタンプ</span><strong>'+count+' / '+targets.length+'</strong></div><div><span>達成率</span><strong>'+Math.floor(count/targets.length*100)+'%</strong></div></div><div class="souvenir-progress"><span style="width:'+Math.floor(count/targets.length*100)+'%"></span></div></div><h4>達成報酬</h4><div class="stamp-reward-list">'+rewards+'</div><h4>今回の対象8スポット</h4><div class="stamp-prefecture-grid">'+targetCards+'</div></section>';
 }).join("");
 renderGameFrame("スタンプラリー",'<div class="game-panel"><span class="game-eyebrow">JAPAN 47 PREFECTURES</span><h2>全国都道府県スタンプ</h2><p>各都道府県で観光地を1か所訪問すると、その県のスタンプを1つ獲得できます。同じ県で何か所訪問してもスタンプは1つです。</p><div class="travel-status"><div><span>獲得スタンプ</span><strong>'+rally.prefectures.length+' / 47</strong></div><div><span>達成率</span><strong>'+Math.floor(rally.prefectures.length/47*100)+'%</strong></div></div><div class="souvenir-progress"><span style="width:'+Math.floor(rally.prefectures.length/47*100)+'%"></span></div></div><h3>全国制覇の報酬</h3><div class="stamp-reward-list">'+progress+'</div><h3>都道府県スタンプ</h3><div class="stamp-prefecture-grid">'+stamps+'</div>'+(themeSheets?'<h2>テーマ別スタンプラリー</h2>'+themeSheets:''),"拠点に戻る",renderStationScreen);
}
function visitPlace(index) {
  const place=getTownPlaces()[index];
  if(!place)return;
  if(place.category==="コンビニ"){renderConvenienceStore(place);return;}
  if(place.category==="宿泊施設"){renderLodgingScreen(place);return;}
  if(place.category==="飲食店"){renderMealScreen(place);return;}
  if(place.category==="お土産ショップ"){renderSouvenirShop(place);return;}
  const visited=new Set(demoGame.visitedPlaces||[]);
  if(place.facilityType==="racecourse-visit"&&visited.has(place.id)){
    const status=getPlaceOpeningStatus(place);
    if(status.available)renderHorseRacingScreen();
    else renderGameFrame("競馬場","<p>"+escapeGameText(status.label)+"</p><p>営業時間："+escapeGameText(place.openingHours||"10:00〜16:00")+"</p>","街に戻る",renderTownScreen);
    return;
  }
  if(place.isAttraction&&visited.has(place.id)){renderTownScreen();return;}
  const accessMinutes=Number(place.accessMinutes)||0,accessCost=Number(place.accessCost)||0;
  const visitMinutes=Number(place.duration)||45,visitCost=Number(place.cost)||0;
  const opening=getPlaceOpeningStatus(place);
  const arrivalAbsolute=demoGame.minutes+accessMinutes;
  const arrivalDayOffset=Math.floor(arrivalAbsolute/1440)-Math.floor(demoGame.minutes/1440);
  const arrivalDateKey=new Date(currentGameDate().getTime()+arrivalDayOffset*86400000).toISOString().slice(0,10);
  const weatherImpact=getPlaceWeatherImpact(place,arrivalDateKey,arrivalAbsolute);
  const totalMinutes=accessMinutes+(opening.waitMinutes||0)+visitMinutes+weatherImpact.minutes,totalCost=accessCost+visitCost;
  const canPay=demoGame.money>=totalCost;
  const weatherNote=weatherImpact.label?'<p class="weather-impact-note">'+escapeGameText(weatherImpact.label)+'（追加時間：約'+weatherImpact.minutes+'分）</p>':"";
  const message=!opening.available?'<p>'+escapeGameText(opening.label)+'</p><p>営業時間：'+escapeGameText(place.openingHours||"09:00〜17:00")+'</p>':canPay?'<p>'+escapeGameText(place.description)+'</p><div class="place-cost-breakdown"><p>営業時間・受付：'+escapeGameText(place.openingHours||"09:00〜17:00")+'</p><p>受付案内：'+escapeGameText(opening.label)+'</p><p>アクセス：'+escapeGameText(place.accessMode||"徒歩・周辺交通")+' ／ 約'+accessMinutes+'分 ／ ¥'+accessCost.toLocaleString("ja-JP")+'</p>'+weatherNote+'<p>現地での観光：約'+visitMinutes+'分 ／ '+(visitCost?'¥'+visitCost.toLocaleString("ja-JP"):"無料")+'</p><p><strong>合計：約'+totalMinutes+'分 ／ ¥'+totalCost.toLocaleString("ja-JP")+'</strong></p></div><button class="game-main-button" id="confirm-visit">移動して観光する</button>':'<p>所持金が足りません。必要額：¥'+totalCost.toLocaleString("ja-JP")+'（所持金：¥'+demoGame.money.toLocaleString("ja-JP")+'）</p>';
  showSubScreen('<div class="game-topbar"><div><span class="game-eyebrow">'+escapeGameText(place.category)+'</span><h1>'+escapeGameText(place.name)+'</h1></div></div><div class="game-panel place-detail">'+gameIcon(place.icon,34)+message+'</div><button class="game-quiet-button" id="place-back">街に戻る</button>');
  $("#place-back").addEventListener("click",renderTownScreen);
  const action=$("#confirm-visit");
  if(action)action.addEventListener("click",()=>{
    const currentOpening=getPlaceOpeningStatus(place);
    if(!currentOpening.available||demoGame.money<totalCost)return;
    const currentWeatherImpact=getPlaceWeatherImpact(place,arrivalDateKey,arrivalAbsolute);
    const elapsed=accessMinutes+(currentOpening.waitMinutes||0)+visitMinutes+currentWeatherImpact.minutes;
    demoGame.money-=totalCost;
    if(totalCost>0)playGameEffect("settlement");
    advanceGame(elapsed);
    if(place.isAttraction)recordTravelLog("attraction",{placeId:place.id,placeName:place.name,category:place.category,cost:totalCost,durationMinutes:elapsed,weather:currentWeatherImpact.condition,weatherExtraMinutes:currentWeatherImpact.minutes});
    demoGame.stamina=Math.max(0,Math.min(getStaminaMax(),demoGame.stamina-place.stamina-currentWeatherImpact.stamina));
    if(demoGame.stamina<=0)triggerStaminaGameOver();
    let destinationArrivalNotice=null;
    if(place.isAttraction){
      if(state.mode==="score"&&(Array.isArray(place.availableSeasons)||Array.isArray(place.availableMonths))){
        const seasonKey=({春:"spring",夏:"summer",秋:"autumn",冬:"winter"})[currentGameSeason()]||"spring";
        demoGame.scoreSeasonalVisits=demoGame.scoreSeasonalVisits||[];
        if(!demoGame.scoreSeasonalVisits.some(item=>item.id===place.id&&item.season===seasonKey))demoGame.scoreSeasonalVisits.push({id:place.id,season:seasonKey});
      }
      demoGame.visitedPlaces=Array.from(new Set([...(demoGame.visitedPlaces||[]),place.id]));
      const currentNode=transportNodes.find(node=>node.id===demoGame.station.id);
      if(currentNode)registerPrefectureStamp(currentNode.prefecture);
      demoGame.lastVisitedPlace=place.name;
      if(state.mode==="flag") destinationArrivalNotice=completeFlagVisit(place);
      if(state.mode==="score"){
        demoGame.score=(demoGame.score||0)+(place.source==="curated"?SCORE_POINTS.iconicAttraction:SCORE_POINTS.attraction);
        destinationArrivalNotice=completeScoreDestination(place.id);
        var clearedMissions=updateScoreMissions();
      }
    }
    saveCurrentTrip();
    if(destinationArrivalNotice){
      showDestinationArrivalNotice(destinationArrivalNotice,()=>{
        if(state.mode==="score"&&clearedMissions?.length)showScoreMissionClear(clearedMissions,renderTownScreen);
        else renderTownScreen();
      });
      return;
    }
    if(place.facilityType==="lottery-counter"){renderLotteryScreen("",renderTownScreen);return;}
    if(place.facilityType==="racecourse-visit"){
      if(state.mode==="score"&&clearedMissions?.length)showScoreMissionClear(clearedMissions,renderHorseRacingScreen);
      else renderHorseRacingScreen();
      return;
    }
    if(state.mode==="score"&&clearedMissions?.length)showScoreMissionClear(clearedMissions,renderTownScreen);else renderTownScreen();
  });
}

/* Prefecture detail screen backed by the national SVG boundary data */
/* Save the active trip when the page is backgrounded or closed */
window.addEventListener("pagehide", saveCurrentTrip);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") saveCurrentTrip();
});

/* Prevent accidental browser-back navigation */
(function setupBackNavigationGuard() {
  history.pushState({ tabisuruGuard: true }, "", location.href);

  window.addEventListener("popstate", () => {
    if (!subScreen.hidden) {
      // Keep the current game/setup screen open. Returning to the title
      // must be an intentional action through the in-game menu.
      history.pushState({ tabisuruGuard: true }, "", location.href);
      return;
    }

    const leavePage = window.confirm("「旅する47」を終了してページを離れますか？");
    if (!leavePage) {
      history.pushState({ tabisuruGuard: true }, "", location.href);
    }
  });
})();
