import { chromium } from "playwright";

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:4173";
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ serviceWorkers: "block" });
const page = await context.newPage();

try {
  await page.goto(BASE_URL, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.locator("#title-screen").waitFor({ state: "visible", timeout: 20000 });
  await page.evaluate(() => {
    demoGame.station = transportNodes.find(node => node.id === "niitsu-sta") || transportNodes[0];
    demoGame.minutes = 6 * 60;
    demoGame.stamina = 100;
    demoGame.staminaLoad = 0;
    demoGame.fullness = 10;
    demoGame.fullnessElapsedMinutes = 0;
    demoGame.gameOver = false;
    demoGame.visitedPlaces = ["qa-existing-visit"];
    demoGame.score = 1234;
    renderPastimeScreen("station");
  });
  const select = page.locator("#pastime-duration");
  await select.waitFor({ state: "visible" });
  const options = await select.locator("option").evaluateAll(items => items.map(item => Number(item.value)));
  if (options.length !== 36 || options[0] !== 5 || options.at(-1) !== 180 ||
      options.some((value, index) => value !== (index + 1) * 5)) {
    throw new Error("暇つぶしの時間選択が5分単位ではありません: " + JSON.stringify(options));
  }
  const before = await page.evaluate(() => ({
    minutes: demoGame.minutes,
    visits: [...demoGame.visitedPlaces],
    score: demoGame.score
  }));
  await select.selectOption("35");
  await page.locator("#pastime-start").click();
  await page.locator(".pastime-result").waitFor({ state: "visible", timeout: 10000 });
  const after = await page.evaluate(() => ({
    minutes: demoGame.minutes,
    visits: [...demoGame.visitedPlaces],
    score: demoGame.score,
    lastPastime: demoGame.lastPastime
  }));
  if (after.minutes - before.minutes !== 35) {
    throw new Error("選択した時間と実際の経過時間が一致しません: " + JSON.stringify({ before, after }));
  }
  if (JSON.stringify(after.visits) !== JSON.stringify(before.visits) || after.score !== before.score) {
    throw new Error("暇つぶしが観光地訪問またはスコア加算として扱われています");
  }
  if (after.lastPastime?.name !== "街並み散策" || after.lastPastime?.minutes !== 35) {
    throw new Error("暇つぶしの実行記録が正しくありません");
  }
  console.log("暇つぶし5分単位選択QAに合格: " + JSON.stringify({ optionCount: options.length, elapsed: 35 }));
} finally {
  await context.close();
  await browser.close();
}
