import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:4173";
const RESULTS = path.resolve("test-results");
const MODE_TIMEOUT_MS = Number(process.env.MODE_TIMEOUT_MS || 5 * 60 * 1000);
const PLAYTHROUGH_TIMEOUT_MS = Number(process.env.PLAYTHROUGH_TIMEOUT_MS || 8 * 60 * 1000);
const MAX_PATH_DEPTH = 15;
const EXCLUDED = /競馬|競輪|競艇|オートレース|宝くじ|馬券|賭け|賭博|ギャンブル|カジノ|betting|gambling|casino|lottery|wager|horse.?racing|prediction.?market/i;
const DESTRUCTIVE = /リタイア|旅を終了|旅行を終了|タイトル画面へ|タイトルへ戻る|終了する|delete|reset|retire|quit|end trip/i;

fs.mkdirSync(RESULTS, { recursive: true });
const report = {
  startedAt: new Date().toISOString(),
  baseURL: BASE_URL,
  titleMenus: [],
  modes: [],
  errors: [],
  skipped: [],
  pageErrors: [],
  consoleErrors: [],
  failedRequests: [],
  terminalPlaythroughs: [],
};

function log(message) { console.log(message); }
function visibleText(value) { return String(value || "").replace(/\\s+/g, " ").trim(); }
function safeLabel(value) { return visibleText(value).slice(0, 100); }

async function waitForApp(page) {
  await page.locator("#title-screen").waitFor({ state: "visible", timeout: 20000 });
}

async function dismissStampNoticeIfPresent(page) {
  const overlay = page.locator("#stamp-notice-overlay");
  if (await overlay.isVisible().catch(() => false)) {
    const close = page.locator("#stamp-notice-close");
    if (await close.isVisible().catch(() => false)) {
      await close.click({ timeout: 3000 }).catch(() => {});
    }
    await overlay.waitFor({ state: "hidden", timeout: 5000 }).catch(() => {});
  }
}

async function clickAndSettle(locator, page) {
  await dismissStampNoticeIfPresent(page);
  await locator.click({ timeout: 6000 });
  await page.waitForTimeout(350);
}

async function returnToTitle(page) {
  const back = page.locator("#back-home");
  if (await back.isVisible().catch(() => false)) {
    await back.click().catch(() => {});
    const close = page.locator("#game-menu-close");
    if (await close.isVisible().catch(() => false)) await close.click().catch(() => {});
  }
  if (!(await page.locator("#title-screen").isVisible().catch(() => false))) {
    await page.goto(BASE_URL, { waitUntil: "domcontentloaded", timeout: 20000 });
    await waitForApp(page);
  }
}

async function checkTitleMenus(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  page.on("dialog", async dialog => {
    report.skipped.push({ area: "title", dialog: dialog.type(), message: safeLabel(dialog.message()) });
    if (dialog.type() === "confirm") await dialog.dismiss(); else await dialog.accept();
  });
  page.on("pageerror", error => report.pageErrors.push({ area: "title", message: error.message }));
  page.on("console", msg => { if (msg.type() === "error") report.consoleErrors.push({ area: "title", message: msg.text() }); });
  try {
    await page.goto(BASE_URL, { waitUntil: "domcontentloaded", timeout: 30000 });
    await waitForApp(page);
    const titleButtons = await page.locator("#title-screen button:visible").evaluateAll(nodes =>
      nodes.map((node, index) => ({ id: node.id || "", text: (node.innerText || node.getAttribute("aria-label") || "").trim(), index }))
    );
    for (const item of titleButtons) {
      if (EXCLUDED.test(item.text)) {
        report.skipped.push({ area: "title", control: item, reason: "safety-excluded feature" });
        continue;
      }
      if (item.id === "resume-button") {
        report.titleMenus.push({ control: item, status: "not-applicable-no-saved-trip" });
        continue;
      }
      try {
        if (item.id === "settings-open") {
          await page.locator("#settings-open").click();
          await page.locator("#settings-dialog").waitFor({ state: "visible" });
          for (const selector of ["#bgm-volume", "#se-volume"]) {
            const input = page.locator(selector);
            if (await input.count()) {
              await input.evaluate(node => {
                node.value = "0";
                node.dispatchEvent(new Event("input", { bubbles: true }));
                node.dispatchEvent(new Event("change", { bubbles: true }));
                node.value = "7";
                node.dispatchEvent(new Event("input", { bubbles: true }));
                node.dispatchEvent(new Event("change", { bubbles: true }));
              });
            }
          }
          const language = page.locator("#language-select");
          if (await language.count()) {
            await language.selectOption("en");
            await language.selectOption("ja");
          }
          await page.locator("#settings-dialog form button[aria-label]").click();
          await page.locator("#settings-dialog").waitFor({ state: "hidden" });
          report.titleMenus.push({ control: item, status: "passed", details: "settings dialog, sound sliders, language" });
          continue;
        }
        const locator = item.id
          ? page.locator('[id="' + item.id + '"]')
          : page.locator("#title-screen button:visible").nth(item.index);
        await clickAndSettle(locator, page);
        await page.locator("#sub-content h1, #sub-content h2, #sub-content .game-panel").first().waitFor({ state: "visible", timeout: 10000 });
        const activeText = await page.locator("#sub-content").innerText().catch(() => "");
        if (!visibleText(activeText)) throw new Error("menu did not render content");
        report.titleMenus.push({ control: item, status: "passed", screen: safeLabel(activeText.slice(0, 120)) });
        await returnToTitle(page);
      } catch (error) {
        report.titleMenus.push({ control: item, status: "failed", error: error.message || String(error) });
        await returnToTitle(page);
      }
    }
  } finally {
    await context.close();
  }
}

function buttonDescriptor(node, index) {
  const attrs = {};
  for (const attr of node.attributes || []) {
    if (attr.name.startsWith("data-")) attrs[attr.name] = attr.value;
  }
  return {
    id: node.id || "",
    text: safeLabel(node.innerText || node.getAttribute("aria-label") || node.title || ""),
    aria: node.getAttribute("aria-label") || "",
    disabled: !!node.disabled || node.getAttribute("aria-disabled") === "true",
    index,
    attrs,
  };
}

async function locateButton(page, descriptor) {
  if (descriptor.id) return page.locator('[id="' + descriptor.id.replace(/"/g, '\\"') + '"]');
  const buttons = page.locator("#sub-content button:visible");
  return buttons.nth(descriptor.index);
}

async function startMode(page, mode) {
  const startProfile = {
    free: { season: "winter", preferredIds: ["nagaoka-sta", "niigata-sta"], type: "station" },
    flag: { season: "summer", preferredIds: ["niigata-port", "ryotsu-port", "tomakomai-port"], type: "port" },
    score: { season: "autumn", preferredIds: ["new-chitose-airport", "kushiro-airport"], type: "airport" }
  }[mode];
  await page.goto(BASE_URL, { waitUntil: "domcontentloaded", timeout: 30000 });
  await waitForApp(page);
  await page.locator('[data-mode="' + mode + '"]').click();
  const setupReport = [];
  const difficulty = page.locator("#difficulty");
  if (await difficulty.count()) {
    for (const option of await difficulty.locator("option").evaluateAll(nodes => nodes.map(node => node.value))) {
      await difficulty.selectOption(option);
      setupReport.push({ control: "difficulty", value: option });
    }
  }
  const season = page.locator("#start-season");
  for (const option of await season.locator("option").evaluateAll(nodes => nodes.map(node => node.value))) {
    await season.selectOption(option);
    setupReport.push({ control: "start-season", value: option });
  }
  const money = page.locator("#starting-money");
  if (await money.count()) {
    const options = await money.locator("option").evaluateAll(nodes => nodes.map(node => node.value));
    for (const option of options) {
      await money.selectOption(option);
      setupReport.push({ control: "starting-money", value: option });
    }
    if (options.length) await money.selectOption(mode === "free" ? options[0] : options[options.length - 1]);
  }
  if (await difficulty.count()) await difficulty.selectOption("easy");
  await season.selectOption(startProfile.season);
  setupReport.push({ control: "start-season-selected", value: startProfile.season });
  await page.locator("#common-next").click();
  await page.locator("#start-location-random").waitFor({ state: "visible", timeout: 15000 });
  const startNode = await page.evaluate(async profile => {
    const [nodes] = await Promise.all([transportNodesReady, transportServicesReady]);
    const hasService = node => getTimetableServicesForNode(node.id).length > 0;
    const preferred = nodes.find(node => profile.preferredIds.includes(node.id) && hasService(node)) ||
      nodes.find(node => node.type === profile.type && hasService(node)) ||
      nodes.find(node => node.type === profile.type) ||
      nodes.find(node => ["station", "port", "airport", "destination"].includes(node.type));
    if (!preferred) throw new Error("テスト用の開始地点が見つかりません");
    chooseStartNode(preferred);
    return { id: preferred.id, name: preferred.name, type: preferred.type };
  }, startProfile);
  setupReport.push({ control: "start-location-selected", value: startNode.id, name: startNode.name, type: startNode.type });
  await page.locator("#mode-next").waitFor({ state: "visible", timeout: 15000 });
  if (mode === "flag") {
    const type = page.locator("#flag-type");
    for (const option of await type.locator("option").evaluateAll(nodes => nodes.map(node => node.value))) {
      await type.selectOption(option);
      setupReport.push({ control: "flag-type", value: option });
      if (option === "continuous") {
        const count = page.locator("#flag-count");
        for (const value of await count.locator("option").evaluateAll(nodes => nodes.map(node => node.value))) {
          await count.selectOption(value);
          setupReport.push({ control: "flag-count", value });
        }
      }
    }
    await type.selectOption("single");
  }
  if (mode === "score") {
    const days = page.locator("#trip-days");
    for (const option of await days.locator("option").evaluateAll(nodes => nodes.map(node => node.value))) {
      await days.selectOption(option);
      setupReport.push({ control: "trip-days", value: option });
    }
    await days.selectOption("3");
  }
  await page.locator("#mode-next").click();
  await page.locator("#begin-trip").click();
  await page.locator(".station-hero").waitFor({ state: "visible", timeout: 30000 });
  const baseline = await page.evaluate(() => Object.fromEntries(
    Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i))
      .filter(key => key !== null)
      .map(key => [key, localStorage.getItem(key)])
  ));
  return { storage: baseline, setupReport, startNode, season: startProfile.season };
}

async function verifyTransferSearch(page, startNode) {
  const target = await page.evaluate(async originId => {
    await Promise.all([transportNodesReady, transportServicesReady]);
    const services = getTimetableServices();
    const service = services.find(item => {
      const index = item.stops.indexOf(originId);
      return index >= 0 && index < item.stops.length - 1 &&
        ["rail", "shinkansen", "bus", "ferry", "flight"].includes(serviceMode(item));
    });
    if (!service) throw new Error("乗換検索QA: 出発地点から利用できる便がありません");
    const index = service.stops.indexOf(originId);
    const node = transportNodes.find(item => item.id === service.stops[index + 1]);
    if (!node) throw new Error("乗換検索QA: 次の停車拠点が見つかりません");
    return { id: node.id, name: node.name };
  }, startNode.id);

  await dismissStampNoticeIfPresent(page);
  await page.locator("#open-transfer-guide").click();
  await page.locator("#transfer-destination-search").fill(target.name);
  const suggestion = page.locator("#transfer-destination-search-suggestions [data-node-id='" + target.id + "']");
  await suggestion.waitFor({ state: "visible", timeout: 10000 });
  await suggestion.click();
  await page.locator("#transfer-search").click();
  await page.locator("#transfer-results .transfer-route-card").first().waitFor({ state: "visible", timeout: 15000 });
  const count = await page.locator("#transfer-results .transfer-route-card").count();
  if (!count) throw new Error("乗換検索QA: 検索結果が0件です");
  return { destination: target.name, routes: count };
}

async function restoreBaseline(page, baseline) {
  await page.goto(BASE_URL, { waitUntil: "domcontentloaded", timeout: 20000 }).catch(() => {});
  await page.evaluate(values => {
    localStorage.clear();
    for (const [key, value] of Object.entries(values)) localStorage.setItem(key, value);
  }, baseline);
  await page.reload({ waitUntil: "domcontentloaded", timeout: 20000 });
  await page.locator("#resume-button").waitFor({ state: "visible", timeout: 12000 });
  await page.locator("#resume-button").click();
  await page.locator(".station-hero").waitFor({ state: "visible", timeout: 15000 });
}

async function currentScreenSignature(page) {
  const snapshot = await page.evaluate(() => {
    const root = document.querySelector("#sub-content");
    if (!root) return { title: "", text: "", buttons: [] };
    const title = root.querySelector("h1,h2,.game-topbar h1")?.textContent || "";
    const text = (root.innerText || "").replace(/\\s+/g, " ").trim().slice(0, 420);
    const buttons = Array.from(root.querySelectorAll("button"))
      .filter(node => node.getClientRects().length)
      .map(node => ({
        id: node.id || "",
        text: (node.innerText || node.getAttribute("aria-label") || "").replace(/\\s+/g, " ").trim().slice(0, 60),
        disabled: !!node.disabled,
      }));
    return { title, text, buttons };
  });
  return JSON.stringify(snapshot);
}


async function navigationFingerprint(page) {
  return page.evaluate(() => {
    const root = document.querySelector("#sub-content");
    if (!root) return "";
    const title = root.querySelector("h1,h2,.game-topbar h1")?.textContent?.trim() || "";
    const buttons = Array.from(root.querySelectorAll("button"))
      .filter(node => node.getClientRects().length)
      .map(node => [node.id || "", (node.innerText || node.getAttribute("aria-label") || "").replace(/\\s+/g, " ").trim(), !!node.disabled]);
    return JSON.stringify({ title, buttons });
  });
}

async function playUntilTerminal(page, mode, deadline = Date.now() + PLAYTHROUGH_TIMEOUT_MS) {
  const actions = [];
  let stalled = 0;
  let terminal = "not-reached-within-time-budget";
  while (Date.now() < deadline) {
    const state = await page.evaluate(() => {
      let saved = null;
      try { saved = JSON.parse(localStorage.getItem("tabisuru-current-trip-v1") || "null"); } catch (_) {}
      const game = saved?.game || {};
      return {
        money: Number(game.money),
        stamina: Number(game.stamina),
        fullness: Number(game.fullness),
        fullnessMax: Number(game.fullnessMax) || 10,
        minutes: Number(game.minutes) || 0,
        gameOver: !!game.gameOver,
        flagCompleted: !!game.flagCompleted,
        scoreFinished: !!game.scoreFinished,
        scoreStatus: game.scoreStatus || null,
        mode: saved?.mode || null,
      };
    });
    const body = await page.locator("#sub-content").innerText().catch(() => "");
    if (state.money <= 0) { terminal = "money-depleted"; break; }
    if (state.gameOver || state.stamina <= 0 || /ゲームオーバー|GAME OVER|体力が尽きた/.test(body)) { terminal = "game-over"; break; }
    if (state.flagCompleted || /すべての目的地を制覇|CHALLENGE CLEAR/.test(body)) { terminal = "game-clear"; break; }
    if ((mode === "score" && state.scoreFinished) || /TIME UP|スコアアタック終了/.test(body)) { terminal = "game-clear"; break; }
    if (/旅行お疲れさまでした|TRIP FINISHED/.test(body)) { terminal = "game-clear"; break; }

    try {
      if (await page.locator(".travel-animation").isVisible().catch(() => false)) {
        await page.locator(".station-hero").waitFor({ state: "visible", timeout: 10000 });
        actions.push("transport-animation-completed");
        stalled = 0;
        continue;
      }
      if (await page.locator("#confirm-visit").isVisible().catch(() => false)) {
        await page.locator("#confirm-visit").click();
        await page.waitForTimeout(500);
        actions.push("visit-attraction");
        stalled = 0;
        continue;
      }
      if (await page.locator("#place-back").isVisible().catch(() => false)) {
        await page.locator("#place-back").click();
        actions.push("return-from-place");
        stalled = 0;
        continue;
      }
      if (await page.locator(".town-game-topbar").isVisible().catch(() => false)) {
        const currentHour = Math.floor((state.minutes % 1440) / 60);
        const needsMeal = Number.isFinite(state.fullness) && state.fullness <= Math.max(3, state.fullnessMax * 0.4);
        if (needsMeal) {
          const restaurantTab = page.locator('[data-category="飲食店"]');
          if (await restaurantTab.isVisible().catch(() => false)) {
            await restaurantTab.click();
            const restaurant = page.locator('.place-card[data-place-category="飲食店"] [data-visit]:not([disabled])').first();
            if (await restaurant.isVisible().catch(() => false)) {
              await restaurant.click();
              const meal = page.locator('[data-meal]:not([disabled])').first();
              if (await meal.isVisible().catch(() => false)) {
                await meal.click();
                await page.locator(".sleep-result").waitFor({ state: "visible", timeout: 15000 });
                actions.push("meal");
                const back = page.locator("#game-back");
                if (await back.isVisible().catch(() => false)) await back.click();
                stalled = 0;
                continue;
              }
              await page.locator("#game-back").click().catch(() => {});
            }
          }
        }
        const lodgingTime = currentHour >= 16 || currentHour < 2;
        if (lodgingTime && (mode === "score" || state.stamina < 85)) {
          const lodgingTab = page.locator('[data-category="宿泊施設"]');
          if (await lodgingTab.isVisible().catch(() => false)) {
            await lodgingTab.click();
            const lodging = page.locator('.place-card[data-place-category="宿泊施設"] [data-visit]:not([disabled])').first();
            if (await lodging.isVisible().catch(() => false)) {
              await lodging.click();
              const checkIn = page.locator("#confirm-sleep");
              if (await checkIn.isVisible().catch(() => false) && await checkIn.isEnabled()) {
                await checkIn.click();
                await page.locator(".sleep-result, #money-gameover-home, #exhaustion-home, #score-result-home").first().waitFor({ state: "visible", timeout: 30000 });
                actions.push("lodging");
                if (await page.locator(".sleep-result").isVisible().catch(() => false)) {
                  const back = page.locator("#game-back");
                  if (await back.isVisible().catch(() => false)) await back.click();
                }
                stalled = 0;
                continue;
              }
              await page.locator("#game-back").click().catch(() => {});
            }
          }
        }
        if (mode === "flag") {
          const flagTargetIndex = await page.evaluate(() => {
            try {
              const saved = JSON.parse(localStorage.getItem("tabisuru-current-trip-v1") || "null");
              const game = saved?.game || {};
              const completed = new Set(game.flagCompletedTargets || []);
              const target = (game.flagTargets || []).find(item => !completed.has(item.id));
              if (!target) return -1;
              return getTownPlaces().findIndex(place => place.id === target.id);
            } catch (_) { return -1; }
          });
          if (flagTargetIndex >= 0) {
            const targetButton = page.locator('[data-visit="' + flagTargetIndex + '"]');
            if (await targetButton.isVisible().catch(() => false) && await targetButton.isEnabled()) {
              await targetButton.click();
              actions.push("open-flag-target");
              stalled = 0;
              continue;
            }
          }
        }
        const safeIndex = await page.locator('.place-card[data-place-category="観光地"] [data-visit]:not([disabled])').evaluateAll(nodes =>
          nodes.findIndex(node => !/競馬|競輪|競艇|宝くじ|賭け|賭博|ギャンブル|カジノ|lottery|casino|gambling|betting/i.test(node.closest(".place-card")?.innerText || ""))
        );
        if (safeIndex >= 0) {
          await page.locator('.place-card[data-place-category="観光地"] [data-visit]:not([disabled])').nth(safeIndex).click();
          await page.waitForTimeout(350);
          actions.push("open-attraction");
          stalled = 0;
          continue;
        }
        const back = page.locator("#town-to-station");
        if (await back.isVisible().catch(() => false)) {
          await back.click();
          actions.push("town-to-station");
          stalled = 0;
          continue;
        }
      }
      // Handle basic needs before boarding another service.
      if (await page.locator(".station-hero").isVisible().catch(() => false)) {
        const currentHour = Math.floor((state.minutes % 1440) / 60);
        const needsMeal = Number.isFinite(state.fullness) && state.fullness <= Math.max(3, state.fullnessMax * 0.4);
        const lodgingTime = currentHour >= 16 || currentHour < 2;
        if (needsMeal || (lodgingTime && (mode === "score" || state.stamina < 85))) {
          const town = page.locator("#go-town");
          if (await town.isVisible().catch(() => false)) {
            await town.click();
            actions.push("station-to-town-for-needs");
            stalled = 0;
            continue;
          }
        }
        if (state.stamina < 75 && await page.locator("#town-rest").isVisible().catch(() => false)) {
          await page.locator("#town-rest").click();
          const restButton = page.locator("[data-rest]:not([disabled])").first();
          if (await restButton.isVisible().catch(() => false)) {
            await restButton.click();
            await page.locator(".sleep-result").waitFor({ state: "visible", timeout: 12000 });
            actions.push("rest");
            const back = page.locator("#game-back");
            if (await back.isVisible().catch(() => false)) await back.click();
            stalled = 0;
            continue;
          }
        }
      }
      const visibleModeButtons = page.locator("[data-transport-mode]:visible");
      const boardingAlreadyOpen = await visibleModeButtons.count() > 0;
      const openBoarding = page.locator("#open-boarding");
      if (boardingAlreadyOpen || (await openBoarding.isVisible().catch(() => false) && await openBoarding.isEnabled().catch(() => false))) {
        if (!boardingAlreadyOpen) {
          await openBoarding.click();
          await page.locator("[data-transport-mode]:visible").first().waitFor({ state: "visible", timeout: 10000 });
        }
        const modes = await page.locator("[data-transport-mode]:visible").evaluateAll(nodes => nodes.map(node => node.dataset.transportMode));
        let boarded = false;
        for (const transportMode of modes) {
          await page.locator('[data-transport-mode="' + transportMode + '"]').click();
          const journey = page.locator("[data-boarding-journey]:visible").first();
          if (await journey.isVisible().catch(() => false)) {
            if (mode === "flag") {
              const targetNodeId = await page.evaluate(() => {
                try {
                  const saved = JSON.parse(localStorage.getItem("tabisuru-current-trip-v1") || "null");
                  const game = saved?.game || {};
                  const completed = new Set(game.flagCompletedTargets || []);
                  return (game.flagTargets || []).find(item => !completed.has(item.id))?.nodeId || null;
                } catch (_) { return null; }
              });
              const destination = page.locator("#boarding-destination-0");
              if (targetNodeId && await destination.count()) {
                await page.evaluate(targetId => {
                  const select = document.querySelector("#boarding-destination-0");
                  const target = transportNodes.find(node => node.id === targetId);
                  if (!select || !target) return;
                  const options = Array.from(select.options).filter(option => option.value);
                  let best = null;
                  let bestDistance = Infinity;
                  for (const option of options) {
                    const node = transportNodes.find(item => item.id === option.value);
                    if (!node) continue;
                    const distance = distanceKm(node, target);
                    if (distance < bestDistance) { bestDistance = distance; best = option.value; }
                  }
                  if (best) {
                    select.value = best;
                    select.dispatchEvent(new Event("change", { bubbles: true }));
                  }
                }, targetNodeId);
              }
            }
            await journey.click();
            const confirm = page.locator("#confirm-board");
            if (await confirm.isVisible().catch(() => false) && await confirm.isEnabled()) {
              await confirm.click();
              await page.locator(".station-hero").waitFor({ state: "visible", timeout: 30000 });
              actions.push("board-" + transportMode);
              boarded = true;
              break;
            }
          }
          const back = page.locator("#game-back");
          if (await back.isVisible().catch(() => false)) {
            await clickAndSettle(back, page);
            if (!(await page.locator("[data-transport-mode]:visible").count())) {
              const reopen = page.locator("#open-boarding");
              if (await reopen.isVisible().catch(() => false) && await reopen.isEnabled().catch(() => false)) {
                await reopen.click();
                await page.locator("[data-transport-mode]:visible").first().waitFor({ state: "visible", timeout: 8000 }).catch(() => {});
              }
            }
          }
        }
        if (boarded) { stalled = 0; continue; }
      }
      if (await page.locator(".station-hero").isVisible().catch(() => false)) {
        const currentHour = Math.floor((state.minutes % 1440) / 60);
        const needsMeal = Number.isFinite(state.fullness) && state.fullness <= Math.max(3, state.fullnessMax * 0.4);
        if (needsMeal || ((currentHour >= 16 || currentHour < 2) && (mode === "score" || state.stamina < 85))) {
          const town = page.locator("#go-town");
          if (await town.isVisible().catch(() => false)) {
            await town.click();
            actions.push("station-to-town-for-needs");
            stalled = 0;
            continue;
          }
        }
      }
      if (await page.locator("#town-rest").isVisible().catch(() => false) && state.stamina < 75) {
        await page.locator("#town-rest").click();
        const restButton = page.locator("[data-rest]:not([disabled])").first();
        if (await restButton.isVisible().catch(() => false)) {
          await restButton.click();
          await page.locator(".sleep-result").waitFor({ state: "visible", timeout: 12000 });
          actions.push("rest");
          const back = page.locator("#game-back");
          if (await back.isVisible().catch(() => false)) await back.click();
          stalled = 0;
          continue;
        }
      }
      if (await page.locator(".station-hero").isVisible().catch(() => false) &&
          !(await page.locator("[data-transport-mode]:visible").count())) {
        const town = page.locator("#go-town");
        if (await town.isVisible().catch(() => false)) {
          await town.click();
          actions.push("station-to-town");
          stalled = 0;
          continue;
        }
      }
      if (await page.locator("#game-back").isVisible().catch(() => false)) {
        const beforeBack = await navigationFingerprint(page);
        const beforeScreen = await currentScreenSignature(page);
        await clickAndSettle(page.locator("#game-back"), page);
        const afterBack = await navigationFingerprint(page);
        const backStillVisible = await page.locator("#game-back").isVisible().catch(() => false);
        if (afterBack === beforeBack && backStillVisible) {
          const screen = JSON.parse(beforeScreen);
          actions.push("game-back-no-change:" + safeLabel(screen.title) + ":" + afterBack.slice(0, 500));
          stalled++;
          if (stalled >= 3) {
            const screenshot = path.join(RESULTS, mode + "-playthrough-stalled.png");
            await page.screenshot({ path: screenshot, fullPage: true }).catch(() => {});
            report.errors.push({ mode, type: "BACK_BUTTON_NO_CHANGE", screen: safeLabel(screen.title), screenshot: path.basename(screenshot) });
            break;
          }
        } else {
          actions.push("game-back");
          stalled = 0;
        }
        continue;
      }
      stalled++;
      if (stalled >= 3) break;
      await page.waitForTimeout(500);
    } catch (error) {
      actions.push("action-error:" + (error.message || String(error)).slice(0, 120));
      stalled++;
      if (stalled >= 3) break;
    }
  }
  return { terminal, actions, actionCount: actions.length, stalled };
}

async function returnToTitleAfterTerminal(page) {
  const resultButton = page.locator(
    "#money-gameover-home, #exhaustion-home, #flag-result-home, #score-result-home, #free-trip-finished-home"
  ).first();
  await resultButton.waitFor({ state: "visible", timeout: 15000 });
  await resultButton.click();
  await page.locator("#title-screen").waitFor({ state: "visible", timeout: 15000 });
  return true;
}

async function repeatPlaythroughs(page, mode, baseline) {
  const deadline = Date.now() + PLAYTHROUGH_TIMEOUT_MS;
  const runs = [];
  let lastTerminal = "not-reached-within-time-budget";
  let stopReason = "time-budget";

  // Continue until the time budget is exhausted. There is deliberately no
  // fixed play-count limit: every natural terminal result starts a fresh,
  // isolated run from the same clean baseline.
  while (Date.now() < deadline) {
    const run = await playUntilTerminal(page, mode, deadline);
    const reachedTerminal = ["money-depleted", "game-over", "game-clear"].includes(run.terminal);
    if (reachedTerminal) {
      try {
        run.returnedToTitle = await returnToTitleAfterTerminal(page);
      } catch (error) {
        run.returnedToTitle = false;
        run.titleReturnError = (error.message || String(error)).slice(0, 180);
      }
    } else {
      run.returnedToTitle = false;
    }
    runs.push(run);
    if (!reachedTerminal || !run.returnedToTitle) {
      stopReason = run.returnedToTitle === false && reachedTerminal
        ? "terminal-result-did-not-return-to-title"
        : run.stalled >= 3 ? "playthrough-stalled" : "time-budget-before-terminal";
      break;
    }
    lastTerminal = run.terminal;
    if (Date.now() >= deadline) break;
    try {
      await restoreBaseline(page, baseline);
    } catch (error) {
      stopReason = "restart-failed: " + (error.message || String(error)).slice(0, 180);
      break;
    }
  }

  const completedTerminalRuns = runs.filter(run =>
    ["money-depleted", "game-over", "game-clear"].includes(run.terminal) && run.returnedToTitle === true
  ).length;
  return {
    runs,
    runCount: runs.length,
    completedTerminalRuns,
    restartCount: Math.max(0, runs.length - 1),
    terminal: lastTerminal,
    stopReason,
    actionCount: runs.reduce((sum, run) => sum + run.actionCount, 0),
    repeated: completedTerminalRuns >= 2,
  };
}

async function exploreMode(browser, mode) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  const modeReport = {
    mode,
    startNode: null,
    startSeason: null,
    startedAt: new Date().toISOString(),
    controls: [],
    screens: [],
    skipped: [],
    status: "running",
    terminal: "not-reached",
  };
  report.modes.push(modeReport);
  page.on("dialog", async dialog => {
    modeReport.skipped.push({ type: "dialog", kind: dialog.type(), message: safeLabel(dialog.message()) });
    if (dialog.type() === "confirm") await dialog.dismiss(); else await dialog.accept();
  });
  page.on("pageerror", error => report.pageErrors.push({ mode, message: error.message }));
  page.on("console", msg => { if (msg.type() === "error") report.consoleErrors.push({ mode, message: msg.text() }); });
  page.on("requestfailed", request => {
    const reason = request.failure()?.errorText || "";
    if (!reason.includes("ERR_ABORTED")) report.failedRequests.push({ mode, url: request.url(), reason });
  });

  try {
    const started = await startMode(page, mode);
    const baseline = started.storage;
    modeReport.setupControls = started.setupReport;
    modeReport.startNode = started.startNode;
    modeReport.startSeason = started.season;
    if (mode === "free") {
      modeReport.transferSearch = await verifyTransferSearch(page, started.startNode);
    }
    await page.locator("#back-home").click();
    await page.locator("#game-menu-dialog").waitFor({ state: "visible", timeout: 5000 });
    if (mode === "free" && await page.locator("#free-trip-end").isVisible().catch(() => false)) {
      await page.locator("#free-trip-end").click();
      modeReport.skipped.push({ control: "free-trip-end", reason: "confirmation is intentionally cancelled to preserve the isolated playthrough" });
      // Cancelling the end-trip confirmation leaves the menu closed; reopen it explicitly.
      await page.locator("#game-menu-dialog").waitFor({ state: "hidden", timeout: 5000 });
      await page.locator("#back-home").click();
      await page.locator("#game-menu-dialog").waitFor({ state: "visible", timeout: 5000 });
    }
    // Never click the page's #back-home button while the game-menu dialog is open:
    // the modal correctly intercepts pointer events. Close it through its own control.
    await page.locator("#game-menu-close").click();
    await page.locator("#game-menu-dialog").waitFor({ state: "hidden", timeout: 5000 });
    await page.locator("#back-home").click();
    await page.locator("#game-menu-dialog").waitFor({ state: "visible", timeout: 5000 });
    await page.locator("#game-menu-return").click();
    modeReport.skipped.push({ control: "game-menu-return", reason: "confirmation is intentionally cancelled to preserve the isolated playthrough" });
    // The dialog handler dismisses the confirmation; close the menu explicitly if it remains open.
    if (await page.locator("#game-menu-dialog").isVisible().catch(() => false)) {
      await page.locator("#game-menu-close").click();
      await page.locator("#game-menu-dialog").waitFor({ state: "hidden", timeout: 5000 });
    }
    modeReport.gameMenu = "opened, close tested, return confirmation cancelled";
    const deadline = Date.now() + MODE_TIMEOUT_MS;
    const queue = [{ path: [], depth: 0 }];
    const visitedScreens = new Set();
    const visitedPaths = new Set();
    let executed = 0;
    let depthLimitHit = false;

    while (queue.length && Date.now() < deadline) {
      const item = queue.shift();
      const pathKey = JSON.stringify(item.path.map(step => step.id || step.text || step.index));
      if (visitedPaths.has(pathKey)) continue;
      visitedPaths.add(pathKey);

      await restoreBaseline(page, baseline);
      let pathFailed = false;
      for (const step of item.path) {
        const locator = await locateButton(page, step);
        if (!(await locator.isVisible().catch(() => false))) { pathFailed = true; break; }
        await clickAndSettle(locator, page);
      }
      if (pathFailed) {
        modeReport.skipped.push({ path: item.path, reason: "navigation path no longer available" });
        continue;
      }

      const signature = await currentScreenSignature(page);
      if (visitedScreens.has(signature)) continue;
      visitedScreens.add(signature);
      const screen = JSON.parse(signature);
      modeReport.screens.push({
        title: safeLabel(screen.title),
        buttonCount: screen.buttons.length,
        controls: screen.buttons.map(button => button.text).filter(Boolean),
      });

      const descriptors = await page.locator("#sub-content button:visible").evaluateAll(nodes =>
        nodes.map((node, index) => {
        const attrs = {};
        for (const attr of node.attributes || []) if (attr.name.startsWith("data-")) attrs[attr.name] = attr.value;
        return {
          id: node.id || "",
          text: (node.innerText || node.getAttribute("aria-label") || node.title || "").replace(/\\s+/g, " ").trim().slice(0, 100),
          context: (node.closest(".place-card, .game-panel, .route-card, article")?.innerText || "").replace(/\\s+/g, " ").trim().slice(0, 240),
          aria: node.getAttribute("aria-label") || "",
          disabled: !!node.disabled || node.getAttribute("aria-disabled") === "true",
          index,
          attrs,
        };
      })
      );
      for (const descriptor of descriptors) {
        const label = descriptor.text || descriptor.id || "unnamed button";
        if (EXCLUDED.test(label + " " + descriptor.id + " " + (descriptor.context || ""))) {
          modeReport.skipped.push({ screen: safeLabel(screen.title), control: descriptor, reason: "safety-excluded feature" });
          continue;
        }
        if (DESTRUCTIVE.test(label)) {
          modeReport.skipped.push({ screen: safeLabel(screen.title), control: descriptor, reason: "terminal/destructive control is tracked but not activated during menu crawl" });
          continue;
        }
        if (descriptor.disabled) {
          modeReport.controls.push({ screen: safeLabel(screen.title), control: descriptor, status: "disabled" });
          continue;
        }
        if (item.depth >= MAX_PATH_DEPTH) {
          depthLimitHit = true;
          modeReport.skipped.push({ screen: safeLabel(screen.title), control: descriptor, reason: "maximum navigation depth safety limit" });
          continue;
        }

        try {
          await restoreBaseline(page, baseline);
          for (const step of item.path) {
            const stepLocator = await locateButton(page, step);
            if (!(await stepLocator.isVisible().catch(() => false))) throw new Error("parent navigation control missing");
            await clickAndSettle(stepLocator, page);
          }
          const target = await locateButton(page, descriptor);
          if (!(await target.isVisible().catch(() => false))) throw new Error("button not visible");
          await clickAndSettle(target, page);
          const nextSignature = await currentScreenSignature(page);
          const next = JSON.parse(nextSignature);
          const changed = nextSignature !== signature;
          modeReport.controls.push({
            screen: safeLabel(screen.title),
            control: descriptor,
            status: "clicked",
            resultingScreen: safeLabel(next.title),
            changed,
          });
          executed++;
          if (changed && !visitedScreens.has(nextSignature)) {
            queue.push({ path: [...item.path, descriptor], depth: item.depth + 1 });
          }
        } catch (error) {
          modeReport.controls.push({ screen: safeLabel(screen.title), control: descriptor, status: "failed", error: error.message || String(error) });
          report.errors.push({ mode, screen: safeLabel(screen.title), control: label, error: error.message || String(error) });
        }
        if (Date.now() >= deadline) break;
      }
      log("[" + mode + "] screens=" + visitedScreens.size + " controls=" + executed + " queue=" + queue.length);
    }

    modeReport.coverageComplete = queue.length === 0 && !depthLimitHit;
    modeReport.unvisitedPaths = queue.length;
    modeReport.depthLimitHit = depthLimitHit;
    modeReport.status = modeReport.coverageComplete ? "coverage-complete" : "incomplete-time-budget";
    modeReport.finishedAt = new Date().toISOString();

    // A real trip action is exercised after menu exploration. It remains isolated
    // from the user's browser and the original save data.
    await restoreBaseline(page, baseline);
    const before = await page.locator(".station-hero").innerText().catch(() => "");
    const modeButtons = page.locator("[data-transport-mode]:visible");
    try {
      await page.locator("#open-boarding").click({ timeout: 5000 });
      await page.locator("[data-transport-mode]:visible").first().waitFor({ state: "visible", timeout: 10000 });
      const transportModes = await page.locator("[data-transport-mode]:visible").evaluateAll(nodes => nodes.map(node => node.dataset.transportMode));
      modeReport.transportModes = transportModes;
      await page.locator("[data-transport-mode]:visible").first().click();
      const journey = page.locator("[data-boarding-journey]:visible").first();
      await journey.waitFor({ state: "visible", timeout: 10000 });
      await journey.click();
      await page.locator("#confirm-board").click();
      await page.locator(".station-hero").waitFor({ state: "visible", timeout: 30000 });
      modeReport.actualTravel = {
        status: "passed",
        from: safeLabel(before),
        to: safeLabel(await page.locator(".station-hero").innerText().catch(() => "")),
      };
    } catch (error) {
      modeReport.actualTravel = { status: "not-completed", reason: error.message || String(error) };
    }

    const playthrough = await repeatPlaythroughs(page, mode, baseline);
    modeReport.playthrough = playthrough;
    modeReport.terminal = playthrough.terminal;
    modeReport.repeatStatus = playthrough.repeated ? "repeated" : "incomplete";
    report.terminalPlaythroughs.push({
      mode,
      runCount: playthrough.runCount,
      completedTerminalRuns: playthrough.completedTerminalRuns,
      titleReturns: playthrough.completedTerminalRuns,
      restartCount: playthrough.restartCount,
      terminal: playthrough.terminal,
      stopReason: playthrough.stopReason,
    });
    const terminal = await page.evaluate(() => {
      let save = null;
      try { save = JSON.parse(localStorage.getItem("tabisuru-current-trip-v1") || "null"); } catch (_) {}
      const game = save?.game || {};
      return { money: Number(game.money), stamina: Number(game.stamina), gameOver: !!game.gameOver, flagCompleted: !!game.flagCompleted, scoreFinished: !!game.scoreFinished, mode: save?.mode || null };
    });
    modeReport.terminalState = terminal;
  } catch (error) {
    modeReport.status = "failed";
    modeReport.error = error.message || String(error);
    report.errors.push({ mode, error: modeReport.error });
  } finally {
    modeReport.finishedAt = modeReport.finishedAt || new Date().toISOString();
    await context.close().catch(() => {});
  }
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  try {
    await checkTitleMenus(browser);
    for (const mode of ["free", "flag", "score"]) {
      await exploreMode(browser, mode);
    }
  } finally {
    await browser.close();
  }

  report.finishedAt = new Date().toISOString();
  report.summary = {
    titleMenuControls: report.titleMenus.length,
    modes: report.modes.length,
    screens: report.modes.reduce((sum, mode) => sum + (mode.screens?.length || 0), 0),
    controlsClicked: report.modes.reduce((sum, mode) => sum + (mode.controls || []).filter(item => item.status === "clicked").length, 0),
    controlsFailed: report.modes.reduce((sum, mode) => sum + (mode.controls || []).filter(item => item.status === "failed").length, 0),
    skipped: report.skipped.length + report.modes.reduce((sum, mode) => sum + mode.skipped.length, 0),
    pageErrors: report.pageErrors.length,
    consoleErrors: report.consoleErrors.length,
    failedRequests: report.failedRequests.length,
    errors: report.errors.length,
    incompleteModes: report.modes.filter(mode => mode.coverageComplete !== true || mode.repeatStatus !== "repeated").map(mode => mode.mode),
    terminalModes: report.modes.map(mode => ({ mode: mode.mode, terminal: mode.terminal, completedTerminalRuns: mode.playthrough?.completedTerminalRuns || 0, restartCount: mode.playthrough?.restartCount || 0 })),
    completedPlaythroughs: report.modes.reduce((sum, mode) => sum + (mode.playthrough?.completedTerminalRuns || 0), 0),
    titleReturns: report.modes.reduce((sum, mode) => sum + (mode.playthrough?.completedTerminalRuns || 0), 0),
    restarts: report.modes.reduce((sum, mode) => sum + (mode.playthrough?.restartCount || 0), 0),
  };

  const consoleErrorGroups = new Map();
  for (const item of report.consoleErrors) {
    const key = (item.mode || "unknown") + " | " + item.message;
    const current = consoleErrorGroups.get(key) || { mode: item.mode || "unknown", message: item.message, count: 0 };
    current.count++;
    consoleErrorGroups.set(key, current);
  }
  report.summary.consoleErrorGroups = Array.from(consoleErrorGroups.values()).sort((a, b) => b.count - a.count);

  const markdown = [
    "# 旅する47 全機能プレイテスト",
    "",
    "- 開始: " + report.startedAt,
    "- 終了: " + report.finishedAt,
    "- タイトルメニュー確認: " + report.summary.titleMenuControls,
    "- 確認画面数: " + report.summary.screens,
    "- 操作したボタン: " + report.summary.controlsClicked,
    "- 操作失敗: " + report.summary.controlsFailed,
    "- 安全上または破壊的操作のためスキップ: " + report.summary.skipped,
    "- JS例外: " + report.summary.pageErrors,
    "- Console error: " + report.summary.consoleErrors,
    "- 完了した終端プレイ数: " + report.summary.completedPlaythroughs,
    "- タイトル画面まで帰還したプレイ数: " + report.summary.titleReturns,
    "- 再スタート回数: " + report.summary.restarts,
    "- 通信失敗: " + report.summary.failedRequests,
    "",
    "## モード別結果",
    ...report.modes.map(mode => "- " + mode.mode + ": " + mode.status + " / 画面 " + (mode.screens?.length || 0) + " / 操作 " + (mode.controls || []).filter(item => item.status === "clicked").length + " / 終端 " + mode.terminal + " / 完了プレイ " + (mode.playthrough?.completedTerminalRuns || 0) + " / 再スタート " + (mode.playthrough?.restartCount || 0)),
    "",
    "## Console error 詳細",
    ...(report.summary.consoleErrorGroups.length
      ? report.summary.consoleErrorGroups.slice(0, 30).map(item => "- [" + item.mode + "] " + item.count + "回: " + item.message)
      : ["- なし"]),
    "",
    "## タイトル画面",
    ...report.titleMenus.map(item => "- " + (item.control.text || item.control.id) + ": " + item.status + (item.error ? " — " + item.error : "")),
    "",
    "## スキップ項目",
    ...report.skipped.map(item => "- " + JSON.stringify(item)),
    ...report.modes.flatMap(mode => mode.skipped.map(item => "- [" + mode.mode + "] " + JSON.stringify(item))),
    "",
    "## エラー",
    ...(report.errors.length ? report.errors.map(item => "- " + JSON.stringify(item)) : ["- なし"]),
    "",
    "## 注意",
    "- このテストは各モードの隔離された一時ブラウザデータだけを使用し、利用者の実データには触れない。",
    "- 賭博・賭け・宝くじ・競馬等の機能は安全上の理由で操作対象外。",
    "- 破壊的な終了・リタイア操作はメニュー巡回中には実行せず、スキップとして記録。",
    "- 終端条件に自然到達しなかったモードは、全プレイ終了とは判定しない。",
    "- 時間制限で未巡回画面が残った場合は未完了として報告し、次回実行で継続確認する。",
  ];
  fs.writeFileSync(path.join(RESULTS, "full-coverage-qa.json"), JSON.stringify(report, null, 2));
  fs.writeFileSync(path.join(RESULTS, "full-coverage-qa.md"), markdown.join("\n"));

  const failed = report.summary.controlsFailed > 0 || report.summary.pageErrors > 0 ||
    report.summary.consoleErrors > 0 || report.summary.failedRequests > 0 ||
    report.summary.errors > 0 || report.summary.incompleteModes.length > 0;
  if (failed) process.exitCode = 1;
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
