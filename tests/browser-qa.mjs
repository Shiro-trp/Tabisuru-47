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
};

function check(name, passed, details = "") {
  report.checks.push({ name, passed, details });
  console.log(`${passed ? "PASS" : "FAIL"}: ${name}${details ? " — " + details : ""}`);
  if (!passed) throw new Error(`Browser QA failed: ${name}${details ? " — " + details : ""}`);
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
  // Randomly awarded stamp notices are legitimate modal UI; dismiss them before continuing.
  const stampNotice = page.locator("#stamp-notice-overlay");
  if (await stampNotice.isVisible().catch(() => false)) {
    await page.locator("#stamp-notice-close").click();
    await stampNotice.waitFor({ state: "hidden" });
  }

  // Timetable screen
  await page.locator("#open-timetable").click();
  await page.locator(".departure-board-title").waitFor({ state: "visible", timeout: 30000 });
  check("時刻表画面を開ける", await page.locator(".departure-board-title").innerText().then(v => v.includes("発車案内") || v.toLowerCase().includes("departure")));
  await page.locator("#game-back").click();
  await page.locator(".station-hero").waitFor({ state: "visible" });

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
  await page.screenshot({ path: path.join(outputDir, "failure.png"), fullPage: true }).catch(() => {});
  console.error(report.fatalError);
  process.exitCode = 1;
} finally {
  report.finishedAt = new Date().toISOString();
  report.summary = {
    passed: report.checks.filter(item => item.passed).length,
    failed: report.checks.filter(item => !item.passed).length + (report.fatalError ? 1 : 0),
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
    "## Page errors",
    ...(report.pageErrors.length ? report.pageErrors.map(item => `- ${item}`) : ["- None"]),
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
