const translations = {
  ja: {
    kicker: "日本全国ひとり旅シミュレーション", free: "フリーモード", flag: "フラッグモード",
    score: "スコアアタック", ranking: "ランキング", records: "旅行記録", resume: "つづきから",
    back: "← タイトルへ戻る", settings: "設定", sound: "サウンド", bgm: "BGM音量",
    se: "効果音音量", language: "言語", "audio-note": "音源・効果音は今後追加予定です。",
    setup: "旅行の準備", difficulty: "難易度", money: "初期所持金（円）",
    start: "開始地点", random: "ランダムに選ぶ", startButton: "設定を確認する",
    intro: "このモードの詳しいルールと旅行条件は、今後の開発で追加します。",
    easy: "EASY", normal: "NORMAL", hard: "HARD", coming: "準備中",
    rankingEmpty: "ランキング機能は今後追加します。", recordsEmpty: "旅行記録はまだありません。",
    chooseLocation: "開始地点の詳細選択は今後追加します。"
  },
  en: {
    kicker: "A SOLO TRAVEL SIMULATION ACROSS JAPAN", free: "Free Travel", flag: "Flag Challenge",
    score: "Score Attack", ranking: "Rankings", records: "Travel Records", resume: "Continue",
    back: "← Back to Title", settings: "Settings", sound: "Sound", bgm: "BGM Volume",
    se: "Sound Effects", language: "Language", "audio-note": "Music and sound effects will be added later.",
    setup: "Trip Preparation", difficulty: "Difficulty", money: "Starting Money (JPY)",
    start: "Starting Location", random: "Choose randomly", startButton: "Review Settings",
    intro: "Detailed rules and travel conditions for this mode will be added in a future update.",
    easy: "EASY", normal: "NORMAL", hard: "HARD", coming: "Coming Soon",
    rankingEmpty: "Rankings will be added in a future update.", recordsEmpty: "There are no travel records yet.",
    chooseLocation: "Detailed starting-location selection will be added later."
  }
};

const state = {
  language: localStorage.getItem("tabisuru-language") || "ja",
  mode: null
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

function openMode(mode) {
  state.mode = mode;
  const names = { free: t("free"), flag: t("flag"), score: t("score") };
  const suggestedMoney = { easy: 300000, normal: 100000, hard: 30000 };
  showSubScreen(`
    <h1>${names[mode]}</h1>
    <div class="panel">
      <h2>${t("setup")}</h2>
      <p class="muted">${t("intro")}</p>
      <label class="form-row">
        <span>${t("difficulty")}</span>
        <select id="difficulty">
          <option value="easy">${t("easy")}</option>
          <option value="normal" selected>${t("normal")}</option>
          <option value="hard">${t("hard")}</option>
        </select>
      </label>
      <label class="form-row">
        <span>${t("money")}</span>
        <input id="starting-money" type="number" min="0" step="1000" value="${suggestedMoney.normal}">
      </label>
      <label class="form-row">
        <span>${t("start")}</span>
        <select id="start-location">
          <option value="random">${t("random")}</option>
        </select>
        <span class="muted">${t("chooseLocation")}</span>
      </label>
      <button class="action-button" id="review-setup" type="button">${t("startButton")}</button>
    </div>
  `);
  $("#difficulty").addEventListener("change", (event) => {
    $("#starting-money").value = suggestedMoney[event.target.value];
  });
  $("#review-setup").addEventListener("click", () => {
    showSubScreen(`
      <h1>${t("coming")}</h1>
      <div class="panel">
        <p>${t("intro")}</p>
        <p class="muted">${names[mode]} / ${$("#difficulty")?.value || "normal"}</p>
        <button class="action-button" id="return-setup" type="button">${t("back")}</button>
      </div>
    `);
    $("#return-setup").addEventListener("click", () => openMode(mode));
  });
}

function setSeasonalBackground() {
  const images = [
    "backgrounds/spring.png",
    "backgrounds/summer.png",
    "backgrounds/autumn.png",
    "backgrounds/winter.png"
  ];
  const scenery = $(".scenery");
  const selected = images[Math.floor(Math.random() * images.length)];
  scenery.style.backgroundImage =
    `linear-gradient(90deg, rgba(255,255,255,.18), rgba(255,255,255,.02) 70%), linear-gradient(0deg, rgba(28,49,57,.18), transparent 42%), url("${selected}")`;
}

document.querySelectorAll("[data-mode]").forEach((button) => {
  button.addEventListener("click", () => openMode(button.dataset.mode));
});

$("#ranking-open").addEventListener("click", () => {
  showSubScreen(`<h1>${t("ranking")}</h1><div class="panel"><p>${t("rankingEmpty")}</p></div>`);
});

$("#records-open").addEventListener("click", () => {
  showSubScreen(`<h1>${t("records")}</h1><div class="panel"><p>${t("recordsEmpty")}</p></div>`);
});

$("#back-home").addEventListener("click", goHome);
$("#settings-open").addEventListener("click", () => settingsDialog.showModal());

["bgm", "se"].forEach((key) => {
  const input = $(`#${key}-volume`);
  const output = $(`#${key}-value`);
  const saved = localStorage.getItem(`tabisuru-${key}-volume`);
  if (saved !== null) input.value = saved;
  output.value = `${input.value}%`;
  input.addEventListener("input", () => {
    output.value = `${input.value}%`;
    localStorage.setItem(`tabisuru-${key}-volume`, input.value);
  });
});

$("#language-select").addEventListener("change", (event) => {
  state.language = event.target.value;
  localStorage.setItem("tabisuru-language", state.language);
  applyLanguage();
});

setSeasonalBackground();
applyLanguage();
