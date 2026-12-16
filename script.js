const translations = {
  ja: {
    kicker:"日本全国ひとり旅シミュレーション", free:"フリーモード", flag:"フラッグモード",
    score:"スコアアタック", ranking:"ランキング", records:"旅行記録", resume:"つづきから",
    back:"← タイトルへ戻る", settings:"設定", sound:"サウンド", bgm:"BGM音量",
    se:"効果音音量", language:"言語", "audio-note":"音源・効果音は今後追加予定です。",
    setup:"旅行の準備", difficulty:"難易度", money:"初期所持金",
    start:"開始地点", random:"ランダムに選ぶ", startButton:"次へ",
    intro:"まずは共通設定を決めよう。", easy:"EASY", normal:"NORMAL", hard:"HARD",
    rankingEmpty:"ランキング機能は今後追加します。", recordsEmpty:"旅行記録はまだありません。",
    chooseLocation:"開始地点はランダム、または駅・港・空港から選べます。",
    manualStart:"自分で選ぶ", startMethod:"開始地点の決め方", transportType:"交通機関", station:"駅", port:"港", airport:"空港",
    region:"地方", prefecture:"都道府県", place:"場所", selectRegion:"地方を選択", selectPrefecture:"都道府県を選択",
    selectPlace:"場所を選択", placeDataPending:"駅・港・空港の一覧は、交通データの実装時に追加します。",
    locationStep:"開始地点の選択", backStep:"戻る", nextStep:"次へ", randomStart:"ランダムに決定", useLocationConditions:"この条件で進む", locationPending:"場所の一覧は未実装のため、選択条件のみ保存します。",
    step1:"1. 共通設定", step2:"2. モード設定", step3:"3. 最終確認",
    modeSettings:"モード別設定", flagType:"チャレンジ形式", singleFlag:"単発フラッグ", continuousFlag:"連続フラッグ",
    days:"旅行日数", daysUnit:"日間", freeNote:"フリーモードでは目的地や日数を設定せず、自由に旅行できます。",
    flagNote:"目的地の選択機能は、地図・交通データとあわせて追加します。",
    confirm:"この内容で旅行を始めますか？", startTrip:"旅行を開始する",
    edit:"設定を変更する", selectedMode:"モード", selectedDifficulty:"難易度",
    selectedMoney:"初期所持金", selectedStart:"開始地点", selectedFlag:"形式",
    selectedDays:"旅行日数", gamePreparing:"ゲーム画面の準備中",
    gamePreparingNote:"現在は開始設定からゲーム画面への遷移を確認するための仮画面です。地図や移動機能は次の開発段階で実装します。",
    returnTitle:"タイトル画面へ", yen:"円", freeTravel:"自由旅行",
    "easy-name":"EASY", "normal-name":"NORMAL", "hard-name":"HARD"
  },
  en: {
    kicker:"A SOLO TRAVEL SIMULATION ACROSS JAPAN", free:"Free Travel", flag:"Flag Challenge",
    score:"Score Attack", ranking:"Rankings", records:"Travel Records", resume:"Continue",
    back:"← Back to Title", settings:"Settings", sound:"Sound", bgm:"BGM Volume",
    se:"Sound Effects", language:"Language", "audio-note":"Music and sound effects will be added later.",
    setup:"Trip Preparation", difficulty:"Difficulty", money:"Starting Money",
    start:"Starting Location", random:"Choose randomly", startButton:"Next",
    intro:"Set the common travel conditions first.", easy:"EASY", normal:"NORMAL", hard:"HARD",
    rankingEmpty:"Rankings will be added in a future update.", recordsEmpty:"There are no travel records yet.",
    chooseLocation:"Choose a random starting point or select a station, port or airport.",
    manualStart:"Choose manually", startMethod:"Starting Location Method", transportType:"Transport Type", station:"Station", port:"Port", airport:"Airport",
    region:"Region", prefecture:"Prefecture", place:"Location", selectRegion:"Select a region", selectPrefecture:"Select a prefecture",
    selectPlace:"Select a location", placeDataPending:"Station, port and airport lists will be connected when transport data is added.",
    locationStep:"Choose Starting Location", backStep:"Back", nextStep:"Next", randomStart:"Choose randomly", useLocationConditions:"Continue with these filters", locationPending:"The location list is not available yet; only these filters will be saved for now.",
    step1:"1. Common Settings", step2:"2. Mode Settings", step3:"3. Final Confirmation",
    modeSettings:"Mode Settings", flagType:"Challenge Type", singleFlag:"Single Flag", continuousFlag:"Continuous Flags",
    days:"Trip Duration", daysUnit:"days", freeNote:"Free Travel has no destination or day limit.",
    flagNote:"Destination selection will be added with the map and transport data.",
    confirm:"Start the trip with these settings?", startTrip:"Start Trip",
    edit:"Change Settings", selectedMode:"Mode", selectedDifficulty:"Difficulty",
    selectedMoney:"Starting Money", selectedStart:"Starting Location", selectedFlag:"Format",
    selectedDays:"Trip Duration", gamePreparing:"Preparing Game Screen",
    gamePreparingNote:"This is a temporary screen to test the transition from setup. The map and travel features will be implemented next.",
    returnTitle:"Return to Title", yen:"JPY", freeTravel:"Free Travel",
    "easy-name":"EASY", "normal-name":"NORMAL", "hard-name":"HARD"
  }
};

const state = {
  language: localStorage.getItem("tabisuru-language") || "ja",
  mode: null,
  settings: { difficulty:"normal", money:100000, start:"random", flagType:"single", days:5 }
};

const $ = (selector) => document.querySelector(selector);
const titleScreen = $("#title-screen");
const subScreen = $("#sub-screen");
const subContent = $("#sub-content");
const settingsDialog = $("#settings-dialog");

function t(key) {
  return translations[state.language][key] || translations.ja[key] || key;
}

function applyLanguage() {
  document.documentElement.lang = state.language;
  document.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = t(element.dataset.i18n);
  });
  $("#language-select").value = state.language;
}

function showSubScreen(content) {
  titleScreen.hidden = true;
  subScreen.hidden = false;
  subContent.innerHTML = content;
  window.scrollTo(0, 0);
}

function goHome() {
  subScreen.hidden = true;
  titleScreen.hidden = false;
  state.mode = null;
  window.scrollTo(0, 0);
}

const modeNames = () => ({ free:t("free"), flag:t("flag"), score:t("score") });
const moneyOptions = [20000,50000,100000,500000,1000000];

const regions = [
  { name:"北海道", prefectures:["北海道"] },
  { name:"東北", prefectures:["青森県","岩手県","宮城県","秋田県","山形県","福島県"] },
  { name:"関東", prefectures:["茨城県","栃木県","群馬県","埼玉県","千葉県","東京都","神奈川県"] },
  { name:"中部", prefectures:["新潟県","富山県","石川県","福井県","山梨県","長野県","岐阜県","静岡県","愛知県"] },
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
      <label class="form-row"><span>${t("money")}</span>
        <select id="starting-money">${moneyOptions.map(amount=>`<option value="${amount}" ${state.settings.money===amount?"selected":""}>¥${amount.toLocaleString()}</option>`).join("")}</select>
      </label>
      <label class="form-row"><span>${t("startMethod")}</span>
        <select id="start-location">
          <option value="random" ${state.settings.start==="random"?"selected":""}>${t("randomStart")}</option>
          <option value="manual" ${state.settings.start==="manual"?"selected":""}>${t("manualStart")}</option>
        </select>
      </label>
      <div class="setup-actions"><button class="action-button" id="common-next" type="button">${t("startButton")}</button></div>
    </div>
  `);
  $("#common-next").addEventListener("click", () => {
    state.settings.money=Number($("#starting-money").value);
    state.settings.difficulty=$("#difficulty").value;
    state.settings.start=$("#start-location").value;
    if(state.settings.start==="manual") renderLocationType();
    else renderModeSettings();
  });
}

function renderLocationType() {
  showSubScreen(`
    <div class="setup-progress">${t("locationStep")} · 1/4</div>
    <h1>${t("transportType")}</h1>
    <div class="panel setup-panel">
      <label class="form-row"><span>${t("transportType")}</span>
        <select id="transport-type">
          <option value="station">${t("station")}</option>
          <option value="port">${t("port")}</option>
          <option value="airport">${t("airport")}</option>
        </select>
      </label>
      <div class="setup-actions">
        <button class="text-button" id="location-back" type="button">${t("backStep")}</button>
        <button class="action-button" id="location-next" type="button">${t("nextStep")}</button>
      </div>
    </div>
  `);
  $("#location-back").addEventListener("click",renderCommonSettings);
  $("#location-next").addEventListener("click",()=>{
    state.settings.transportType=$("#transport-type").value;
    renderLocationRegion();
  });
}

function renderLocationRegion() {
  showSubScreen(`
    <div class="setup-progress">${t("locationStep")} · 2/4</div>
    <h1>${t("region")}</h1>
    <div class="panel setup-panel">
      <label class="form-row"><span>${t("region")}</span>
        <select id="location-region">${regions.map((region,index)=>`<option value="${index}">${region.name}</option>`).join("")}</select>
      </label>
      <div class="setup-actions">
        <button class="text-button" id="location-back" type="button">${t("backStep")}</button>
        <button class="action-button" id="location-next" type="button">${t("nextStep")}</button>
      </div>
    </div>
  `);
  $("#location-back").addEventListener("click",renderLocationType);
  $("#location-next").addEventListener("click",()=>{
    state.settings.regionIndex=Number($("#location-region").value);
    renderLocationPrefecture();
  });
}

function renderLocationPrefecture() {
  const region=regions[state.settings.regionIndex ?? 0];
  showSubScreen(`
    <div class="setup-progress">${t("locationStep")} · 3/4</div>
    <h1>${t("prefecture")}</h1>
    <div class="panel setup-panel">
      <label class="form-row"><span>${t("prefecture")}</span>
        <select id="location-prefecture">${region.prefectures.map((prefecture,index)=>`<option value="${index}">${prefecture}</option>`).join("")}</select>
      </label>
      <div class="setup-actions">
        <button class="text-button" id="location-back" type="button">${t("backStep")}</button>
        <button class="action-button" id="location-next" type="button">${t("nextStep")}</button>
      </div>
    </div>
  `);
  $("#location-back").addEventListener("click",renderLocationRegion);
  $("#location-next").addEventListener("click",()=>{
    state.settings.prefectureIndex=Number($("#location-prefecture").value);
    renderLocationPlace();
  });
}

function renderLocationPlace() {
  const region=regions[state.settings.regionIndex ?? 0];
  const prefecture=region.prefectures[state.settings.prefectureIndex ?? 0];
  const type=t(state.settings.transportType || "station");
  showSubScreen(`
    <div class="setup-progress">${t("locationStep")} · 4/4</div>
    <h1>${t("selectPlace")}</h1>
    <div class="panel setup-panel">
      <p><strong>${prefecture}</strong> · ${type}</p>
      <p class="muted">${t("placeDataPending")}</p>
      <div class="setup-actions">
        <button class="text-button" id="location-back" type="button">${t("backStep")}</button>
        <button class="action-button" id="location-random" type="button">${t("randomStart")}</button>
      </div>
    </div>
  `);
  $("#location-back").addEventListener("click",renderLocationPrefecture);
  $("#location-random").addEventListener("click",()=>{
    state.settings.start="random";
    renderModeSettings();
  });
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
      <p class="muted">${t("flagNote")}</p>`;
  } else if (mode==="score") {
    body=`
      <label class="form-row"><span>${t("days")}</span>
        <select id="trip-days">
          ${[3,5,7,10,14].map(n=>`<option value="${n}" ${state.settings.days===n?"selected":""}>${n} ${t("daysUnit")}</option>`).join("")}
        </select>
      </label>`;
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
  $("#mode-back").addEventListener("click",renderCommonSettings);
  $("#mode-next").addEventListener("click",()=>{
    if(mode==="flag") state.settings.flagType=$("#flag-type").value;
    if(mode==="score") state.settings.days=Number($("#trip-days").value);
    renderConfirmation();
  });
}

function renderConfirmation() {
  const s=state.settings;
  const rows=[
    [t("selectedMode"),modeNames()[state.mode]],
    [t("selectedDifficulty"),s.difficulty.toUpperCase()],
    [t("selectedMoney"),s.money.toLocaleString()+" "+t("yen")],
    [t("selectedStart"),s.start==="random"?t("randomStart"):t("manualStart")+"（"+regions[s.regionIndex ?? 0].prefectures[s.prefectureIndex ?? 0]+"・"+t(s.transportType || "station")+"／"+t("placeDataPending")+"）"]
  ];
  if(state.mode==="flag") rows.push([t("selectedFlag"),s.flagType==="single"?t("singleFlag"):t("continuousFlag")]);
  if(state.mode==="score") rows.push([t("selectedDays"),s.days+" "+t("daysUnit")]);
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
  $("#begin-trip").addEventListener("click",renderGamePlaceholder);
}

function renderGamePlaceholder() {
  showSubScreen(`
    <div class="setup-progress">${t("gamePreparing")}</div>
    <h1>${modeNames()[state.mode]}</h1>
    <div class="panel setup-panel">
      <p>${t("gamePreparingNote")}</p>
      <dl class="confirmation-list">
        <div><dt>${t("selectedDifficulty")}</dt><dd>${state.settings.difficulty.toUpperCase()}</dd></div>
        <div><dt>${t("selectedMoney")}</dt><dd>${state.settings.money.toLocaleString()} ${t("yen")}</dd></div>
      </dl>
      <button class="action-button" id="game-home" type="button">${t("returnTitle")}</button>
    </div>
  `);
  $("#game-home").addEventListener("click",goHome);
}

function openMode(mode) {
  state.mode=mode;
  state.settings={difficulty:"normal",money:100000,start:"random",flagType:"single",days:5};
  renderCommonSettings();
}

function setSeasonalBackground() {
  const images=["backgrounds/spring.png","backgrounds/summer.png","backgrounds/autumn.png","backgrounds/winter.png"];
  const scenery=$(".scenery");
  const previous=localStorage.getItem("tabisuru-last-background");
  let selected=images[Math.floor(Math.random()*images.length)];
  if(images.length>1 && selected===previous) {
    const alternatives=images.filter(image=>image!==previous);
    selected=alternatives[Math.floor(Math.random()*alternatives.length)];
  }
  scenery.style.backgroundImage=`linear-gradient(90deg, rgba(255,255,255,.18), rgba(255,255,255,.02) 70%), linear-gradient(0deg, rgba(28,49,57,.18), transparent 42%), url("${selected}")`;
  localStorage.setItem("tabisuru-last-background",selected);
}

document.querySelectorAll("[data-mode]").forEach(button=>button.addEventListener("click",()=>openMode(button.dataset.mode)));
$("#ranking-open").addEventListener("click",()=>showSubScreen(`<h1>${t("ranking")}</h1><div class="panel"><p>${t("rankingEmpty")}</p></div>`));
$("#records-open").addEventListener("click",()=>showSubScreen(`<h1>${t("records")}</h1><div class="panel"><p>${t("recordsEmpty")}</p></div>`));
$("#back-home").addEventListener("click",goHome);
$("#settings-open").addEventListener("click",()=>settingsDialog.showModal());

["bgm","se"].forEach(key=>{
  const input=$(`#${key}-volume`),output=$(`#${key}-value`);
  const saved=localStorage.getItem(`tabisuru-${key}-volume`);
  if(saved!==null) input.value=saved;
  output.value=`${input.value}%`;
  input.addEventListener("input",()=>{output.value=`${input.value}%`;localStorage.setItem(`tabisuru-${key}-volume`,input.value);});
});

$("#language-select").addEventListener("change",event=>{
  state.language=event.target.value;
  localStorage.setItem("tabisuru-language",state.language);
  applyLanguage();
});

setSeasonalBackground();
applyLanguage();
