const translations = {
  ja: {
    kicker:"日本全国ひとり旅シミュレーション", free:"フリーモード", flag:"フラッグモード",
    score:"スコアアタック", ranking:"ランキング", records:"旅行記録", resume:"つづきから",
    back:"← タイトルへ戻る", settings:"設定", sound:"サウンド", bgm:"BGM音量",
    se:"効果音音量", language:"言語", "audio-note":"音源・効果音は今後追加予定です。",
    setup:"旅行の準備", difficulty:"難易度", money:"初期所持金（円）",
    start:"開始地点", random:"ランダムに選ぶ", startButton:"次へ",
    intro:"まずは共通設定を決めよう。", easy:"EASY", normal:"NORMAL", hard:"HARD",
    rankingEmpty:"ランキング機能は今後追加します。", recordsEmpty:"旅行記録はまだありません。",
    chooseLocation:"駅・港・空港からの指定は、交通データ実装時に追加します。",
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
    setup:"Trip Preparation", difficulty:"Difficulty", money:"Starting Money (JPY)",
    start:"Starting Location", random:"Choose randomly", startButton:"Next",
    intro:"Set the common travel conditions first.", easy:"EASY", normal:"NORMAL", hard:"HARD",
    rankingEmpty:"Rankings will be added in a future update.", recordsEmpty:"There are no travel records yet.",
    chooseLocation:"Selecting a station, port or airport will be added with transport data.",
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
const moneyByDifficulty = { easy:300000, normal:100000, hard:30000 };

function renderCommonSettings() {
  showSubScreen(`
    <div class="setup-progress">${t("step1")}</div>
    <h1>${t("setup")}</h1>
    <div class="panel setup-panel">
      <p class="muted">${t("intro")}</p>
      <label class="form-row">
        <span>${t("difficulty")}</span>
        <select id="difficulty">
          <option value="easy" ${state.settings.difficulty==="easy"?"selected":""}>EASY</option>
          <option value="normal" ${state.settings.difficulty==="normal"?"selected":""}>NORMAL</option>
          <option value="hard" ${state.settings.difficulty==="hard"?"selected":""}>HARD</option>
        </select>
      </label>
      <label class="form-row">
        <span>${t("money")}</span>
        <input id="starting-money" type="number" min="0" max="999999999" step="1000" value="${state.settings.money}">
      </label>
      <label class="form-row">
        <span>${t("start")}</span>
        <select id="start-location">
          <option value="random" selected>${t("random")}</option>
          <option value="choose" disabled>${state.language==="ja"?"駅・港・空港から選ぶ（今後追加）":"Choose station/port/airport (coming soon)"}</option>
        </select>
        <span class="muted">${t("chooseLocation")}</span>
      </label>
      <div class="setup-actions"><button class="action-button" id="common-next" type="button">${t("startButton")}</button></div>
    </div>
  `);
  $("#difficulty").addEventListener("change", (event) => {
    state.settings.difficulty = event.target.value;
    state.settings.money = moneyByDifficulty[event.target.value];
    $("#starting-money").value = state.settings.money;
  });
  $("#starting-money").addEventListener("input", (event) => {
    state.settings.money = Math.max(0, Number(event.target.value) || 0);
  });
  $("#start-location").addEventListener("change", (event) => state.settings.start = event.target.value);
  $("#common-next").addEventListener("click", () => {
    const moneyInput=$("#starting-money");
    if (!moneyInput.value || Number(moneyInput.value)<0) {
      moneyInput.setCustomValidity(state.language==="ja"?"0以上の金額を入力してください。":"Enter an amount of 0 or more.");
      moneyInput.reportValidity();
      return;
    }
    state.settings.money=Number(moneyInput.value);
    state.settings.difficulty=$("#difficulty").value;
    state.settings.start=$("#start-location").value;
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
    [t("selectedStart"),t("random")]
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
