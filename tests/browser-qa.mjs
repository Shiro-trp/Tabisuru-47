import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const baseURL = process.env.BASE_URL || "http://127.0.0.1:4173";
const outputDir = path.resolve("test-results");
fs.mkdirSync(outputDir, { recursive: true });

const report = {
  startedAt: new Date().toISOString(),
  baseURL,
  checks: [],
  pageErrors: [],
  consoleErrors: [],
  failedRequests: [],
  testErrors: [],
  recoveryEvents: [],
  repairs: [],
};

async function safeAction(label, action) {
  try { const result = await action(); consecutiveErrors = 0; return result; }
  catch (error) {
    consecutiveErrors++;
    const entry = { label, message: error.message || String(error), consecutiveErrors, at: new Date().toISOString() };
    report.testErrors.push({ type: 'RECOVERABLE_ACTION', ...entry });
    const screenshot = path.join(outputDir, 'error-' + report.testErrors.length + '.png');
    await page.screenshot({ path: screenshot, fullPage: true }).catch(() => {});
    entry.screenshot = path.basename(screenshot);
    if (consecutiveErrors >= 3) {
      report.recoveryEvents.push({ type: 'RELOAD', reason: '3 consecutive action errors', label });
      await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 15000 }).catch(e => report.testErrors.push({ type: 'RECOVERY_FAILED', message: e.message }));
      consecutiveErrors = 0;
    }
    return undefined;
  }
}
let consecutiveErrors = 0;

function check(name, passed, details = "") {
  report.checks.push({ name, passed, details });
  console.log(`${passed ? "PASS" : "FAIL"}: ${name}${details ? " — " + details : ""}`);
  // Assertions are accumulated instead of aborting the entire playthrough.

}

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 1,
  reducedMotion: "reduce",
  // The app registers a service worker that may reload the page on first control.
  // Browser QA validates the app UI itself, so keep the test context deterministic.
  serviceWorkers: "block",
});
const page = await context.newPage();
// Keep accidental locator actions from consuming Playwright's 30-second default.
// Explicit waitFor calls can still specify longer timeouts for page transitions.
page.setDefaultTimeout(3000);

await page.addInitScript(() => {
  // Provide a harmless Service Worker stub: Playwright blocks real workers in this
  // isolated context, while the app can still complete its registration path.
  Object.defineProperty(navigator, "serviceWorker", {
    configurable: true,
    value: {
      register: async () => ({ update: async () => {}, addEventListener: () => {} }),
      addEventListener: () => {},
    },
  });
});

page.on("pageerror", error => report.pageErrors.push(error.message));
page.on("console", message => {
  if (message.type() === "error") report.consoleErrors.push(message.text());
});
page.on("requestfailed", request => {
  const failure = request.failure()?.errorText || "";
  if (!failure.includes("ERR_ABORTED")) {
    report.failedRequests.push({ url: request.url(), failure });
  }
});

try {
  const response = await page.goto(baseURL, { waitUntil: "domcontentloaded", timeout: 60000 });
  check("ゲームのトップページを開ける", !!response && response.ok(), `HTTP ${response?.status()}`);
  await page.locator("#title-screen").waitFor({ state: "visible", timeout: 30000 });
  check("タイトル画面が表示される", await page.locator(".game-title").count() === 1);

  // Settings and language switch
  await page.locator("#settings-open").click();
  await page.locator("#settings-dialog").waitFor({ state: "visible" });
  check("設定ダイアログを開ける", await page.locator("#language-select").count() === 1);
  await page.locator("#language-select").selectOption("en");
  check("英語表示へ切り替えられる", await page.locator(".game-title").innerText().then(v => v.includes("47")));
  await page.locator("#language-select").selectOption("ja");
  await page.locator("#settings-dialog form button[aria-label]").click();
  await page.locator("#settings-dialog").waitFor({ state: "hidden" });

  // Start a clean Free Travel session. The isolated browser context prevents
  // test data from touching a player's real local save.
  await page.locator('[data-mode="free"]').click();
  await page.locator("#common-next").waitFor({ state: "visible" });
  await page.locator("#common-next").click();
  await page.locator("#start-location-random").waitFor({ state: "visible", timeout: 30000 });
  await page.locator("#start-location-random").click();
  await page.locator("#mode-next").waitFor({ state: "visible" });
  await page.locator("#mode-next").click();
  await page.locator("#begin-trip").waitFor({ state: "visible" });
  await page.locator("#begin-trip").click();
  await page.locator(".station-hero").waitFor({ state: "visible", timeout: 60000 });
  check("フリーモードで旅行を開始できる", await page.locator("#open-boarding").count() === 1);
  check("拠点名と天気が表示される", await page.locator("#open-national-weather-name").innerText().then(v => v.trim().length > 0));

  // Save/resume is tested only in this brand-new, isolated browser context.
  const initialStation = await page.locator("#open-national-weather-name").innerText();
  const isolatedSave = await page.evaluate(() => {
    const raw = localStorage.getItem("tabisuru-current-trip-v1");
    if (!raw) return null;
    const data = JSON.parse(raw);
    return { version: data.version, station: data.game?.station?.name };
  });
  check("隔離領域に旅行データが保存される", isolatedSave?.version === 1 && !!isolatedSave.station, JSON.stringify(isolatedSave));
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator("#resume-button").waitFor({ state: "visible", timeout: 30000 });
  await page.locator("#resume-button").click();
  await page.locator(".station-hero").waitFor({ state: "visible", timeout: 30000 });
  check("隔離領域の保存データから旅行を再開できる",
    await page.locator("#open-national-weather-name").innerText().then(v => v.includes(isolatedSave.station)),
    initialStation.trim());
  // Randomly awarded stamp notices are legitimate modal UI; dismiss them before continuing.
  const stampNotice = page.locator("#stamp-notice-overlay");
  if (await stampNotice.isVisible().catch(() => false)) {
    await page.locator("#stamp-notice-close").click();
    await stampNotice.waitFor({ state: "hidden" });
  }

  // Timetable screen
  await page.locator("#open-timetable").click();
  await safeAction("時刻表の表示待ち", () => page.locator(".departure-board-title, .route-line-card").first().waitFor({ state: "visible", timeout: 5000 }));
  check("時刻表画面を開ける", await page.locator(".departure-board-title, .route-line-card").count() > 0);
  const timetableHasDepartures = await page.locator(".line-departure-time, .line-departure-item").count() > 0;
  const timetableEmptyState = await page.locator(".game-panel").filter({ hasText: /本日の列車は終了しました|移動できる交通機関がありません|路線がありません|運行していません/ }).count() > 0;
  const timetableHasRouteCards = await page.locator(".route-line-card").count() > 0;
  check("時刻表に発着時刻または妥当な運行なし案内が表示される",
    timetableHasDepartures || timetableEmptyState || (!timetableHasRouteCards && await page.locator(".game-panel").count() > 0),
    timetableHasDepartures ? "発着時刻あり" : timetableEmptyState ? "運行なし案内あり" : "利用可能路線なし");
  await page.locator("#game-back").click();
  await page.locator(".station-hero").waitFor({ state: "visible" });

  // Capture the station while the station screen is still visible.
  // The station-name element is not present inside the boarding dialog.
  const stationBeforeBoarding = await page.locator("#open-national-weather-name").innerText().catch(() => "");
  // Test an actual available transport candidate and complete one journey.
  await page.locator("#open-boarding").click();
  await page.locator("[data-transport-mode]").first().waitFor({ state: "visible", timeout: 30000 });
  const availableModes = await page.locator("[data-transport-mode]").evaluateAll(nodes => nodes.map(n => n.dataset.transportMode));
  check("利用可能な交通機関の候補が表示される", availableModes.length > 0, availableModes.join(", "));
  let completedJourney = false;
  for (const mode of availableModes) {
    await page.locator(`[data-transport-mode="${mode}"]`).click();
    const candidate = page.locator("[data-boarding-journey]").first();
    if (await candidate.count() && await candidate.isVisible()) {
      const destinationSelect = page.locator("#boarding-destination-0");
      if (await destinationSelect.count()) {
        const options = await destinationSelect.locator("option").count();
        if (options > 0) {
          const before = stationBeforeBoarding.trim();
          await candidate.click();
          await page.locator("#confirm-board").waitFor({ state: "visible", timeout: 20000 });
          await page.locator("#confirm-board").click();
          await page.locator(".station-hero").waitFor({ state: "visible", timeout: 60000 });
          const after = await page.locator("#open-national-weather-name").innerText().catch(() => "");
          completedJourney = !!after.trim() && !!before && after.trim() !== before.trim();
          if (completedJourney) break;
        }
      }
    }
    if (!completedJourney) {
      const back = page.locator("#game-back");
      if (await back.count()) await back.click();
      await page.locator("[data-transport-mode]").first().waitFor({ state: "visible", timeout: 15000 }).catch(() => {});
    }
  }
  check("利用可能な交通機関を選択して実際に移動できる", completedJourney);
  if (!completedJourney) {
    const back = page.locator("#game-back");
    if (await back.count()) await back.click().catch(() => {});
    await page.locator(".station-hero").waitFor({ state: "visible", timeout: 15000 }).catch(() => {});
  }

  // National weather map and drill-down
  await page.locator("#open-national-weather-name").click();
  await page.locator("#weather-japan-map").waitFor({ state: "visible", timeout: 30000 });
  check("全国の天気画面を開ける", await page.locator(".weather-map-region").count() > 0);
  await page.locator(".weather-map-region").first().click();
  await page.locator(".weather-map-prefecture").first().waitFor({ state: "visible" });
  check("地方から都道府県の天気へ進める", await page.locator(".weather-map-prefecture").count() > 0);
  await page.locator("#game-back").click();
  await page.locator("#weather-japan-map").waitFor({ state: "visible" });
  await page.locator("#game-back").click();
  await page.locator(".station-hero").waitFor({ state: "visible" });

  // Network map and transport category navigation
  await page.locator("#open-map").click();
  await page.locator("#map-air").waitFor({ state: "visible" });
  await page.locator("#map-air").click();
  await page.locator(".game-topbar h1").waitFor({ state: "visible" });
  check("空路マップへ進める", await page.locator(".game-topbar h1").innerText().then(v => v.includes("空路") || v.toLowerCase().includes("air")));
  await page.locator("#map-back-types").click();
  await page.locator("#map-sea").click();
  await page.locator(".game-topbar h1").waitFor({ state: "visible" });
  check("航路マップへ進める", await page.locator(".game-topbar h1").innerText().then(v => v.includes("航路") || v.toLowerCase().includes("sea")));
  await page.locator("#map-back-types").click();
  await page.locator(".game-topbar h1").waitFor({ state: "visible" });
  check("交通マップの種類へ戻れる", await page.locator("#map-land").count() === 1);
  await page.locator("#game-back").click();
  await page.locator(".station-hero").waitFor({ state: "visible" });

  // Town and collection screens
  await page.locator("#go-town").click();
  await page.locator(".game-topbar h1").waitFor({ state: "visible", timeout: 30000 });
  check("街の画面を開ける", await page.locator(".game-topbar h1").count() === 1);

  // Lodging inspection only; do not complete a paid stay or touch gambling facilities.
  await page.locator('[data-category="宿泊施設"]').click();
  const lodgingCard = page.locator('.place-card[data-place-category="宿泊施設"]').first();
  if (await lodgingCard.count()) {
    await lodgingCard.locator("[data-visit]").click();
    await page.locator(".game-topbar h1, .game-panel").first().waitFor({ state: "visible", timeout: 20000 });
    check("宿泊施設の基本画面を開ける",
      await page.locator("text=チェックイン").count() > 0 || await page.locator("text=宿泊").count() > 0);
    await page.locator("#place-back").click();
    await lodgingCard.waitFor({ state: "visible", timeout: 15000 });
  } else {
    check("宿泊施設の基本画面を開ける", false, "この拠点に宿泊施設がありません");
  }

  await page.locator("#town-to-station").click();
  await page.locator(".station-hero").waitFor({ state: "visible" });

  await page.locator("#open-souvenir-collection").click();
  await page.locator("#souvenir-prefecture-filter").waitFor({ state: "visible", timeout: 30000 });
  check("お土産図鑑を開ける", await page.locator(".souvenir-card").count() > 0);
  await page.locator("#game-back").click();
  await page.locator(".station-hero").waitFor({ state: "visible" });

  check("JavaScriptの実行時例外がない", report.pageErrors.length === 0, report.pageErrors.join(" | "));
  check("ブラウザのコンソールエラーがない", report.consoleErrors.length === 0, report.consoleErrors.join(" | "));
  check("ブラウザの致命的な読み込み失敗がない", report.failedRequests.length === 0, JSON.stringify(report.failedRequests));
} catch (error) {
  report.fatalError = error?.stack || String(error);
  report.testErrors.push({ type: "HARNESS_FATAL", message: error?.message || String(error) });
  await page.screenshot({ path: path.join(outputDir, "failure.png"), fullPage: true }).catch(() => {});
  console.error(report.fatalError);
  process.exitCode = 1;
} finally {
  report.finishedAt = new Date().toISOString();
  report.summary = {
    passed: report.checks.filter(item => item.passed).length,
    failed: report.checks.filter(item => !item.passed).length + report.testErrors.length,
  };
  fs.writeFileSync(path.join(outputDir, "browser-qa.json"), JSON.stringify(report, null, 2));
  fs.writeFileSync(path.join(outputDir, "browser-qa.md"), [
    "# 旅する47 Browser QA",
    "",
    `- Started: ${report.startedAt}`,
    `- Finished: ${report.finishedAt}`,
    `- Passed: ${report.summary.passed}`,
    `- Failed: ${report.summary.failed}`,
    "",
    "## Checks",
    ...report.checks.map(item => `- [${item.passed ? "x" : " "}] ${item.name}${item.details ? " — " + item.details : ""}`),
    "",
    "## Game JavaScript runtime errors",
    ...(report.pageErrors.length ? report.pageErrors.map(item => `- ${item}`) : ["- None"]),
    "",
    "## Test harness errors",
    ...(report.testErrors.length ? report.testErrors.map(item => `- [${item.type}] ${item.message}`) : ["- None"]),
    "",
    "## Recovery events",
    ...(report.recoveryEvents.length ? report.recoveryEvents.map(item => "- " + JSON.stringify(item)) : ["- None"]),
    "",
    "## 修正・変更内容レポート",
    ...(report.repairs.length ? report.repairs.map(item => "- " + item) : ["- このQA実行ではゲーム本体の自動修正は行っていません。検出事項はエラー・チェック欄に記録しています。"]),
    "",
    "## Console errors",
    ...(report.consoleErrors.length ? report.consoleErrors.map(item => `- ${item}`) : ["- None"]),
    "",
    "## Failed requests",
    ...(report.failedRequests.length ? report.failedRequests.map(item => `- ${item.url}: ${item.failure}`) : ["- None"]),
    "",
    report.fatalError ? `## Fatal error\n\n${report.fatalError}` : "",
  ].join("\n"));
  await browser.close();
}
