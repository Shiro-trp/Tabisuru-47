import { chromium } from "playwright";

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:4173";
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  serviceWorkers: "block"
});
const page = await context.newPage();
page.setDefaultTimeout(10000);

try {
  await page.goto(BASE_URL, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.locator("#title-screen").waitFor({ state: "visible", timeout: 20000 });
  const result = await page.evaluate(async () => {
    await Promise.all([transportNodesReady, transportServicesReady]);
    const station = transportNodes.find(node => node.id === "nagaoka-sta");
    if (!station) throw new Error("長岡駅のテスト拠点がありません");
    const stationServices = getTimetableServicesForNode(station.id);
    if (!stationServices.some(service => isBoardingChoiceMatch(service, "rail"))) {
      throw new Error("長岡駅に在来線のテスト便がありません");
    }
    demoGame.station = {
      id: station.id,
      name: station.name,
      prefecture: station.prefecture,
      city: station.city,
      region: station.region,
      type: station.type
    };
    const dayStart = Math.floor(demoGame.minutes / 1440) * 1440;
    demoGame.minutes = dayStart + 1439;
    const displayEnd = getTrainServiceDisplayEnd(station, stationServices);
    const expectedEnd = dayStart + 1440;
    renderBoardingScreen("rail");
    return { stationId: station.id, displayEnd, expectedEnd };
  });

  const screenText = await page.locator("#sub-content").innerText();
  if (result.displayEnd !== result.expectedEnd) {
    throw new Error("列車表示上限が当日24:00ではありません: " + result.displayEnd);
  }
  if (!screenText.includes("本日の電車は終了しました。")) {
    throw new Error("終電後の終了メッセージが表示されません: " + screenText);
  }
  const departureRows = await page.locator(".line-departure-item, .line-departure-next, .departure-board-row").count();
  if (departureRows !== 0) {
    throw new Error("終電後に翌日以降の列車・発車行が表示されています: " + departureRows);
  }
  console.log("終電後表示テストに合格: " + result.stationId + " / 当日24:00で表示を終了");
} finally {
  await context.close();
  await browser.close();
}
