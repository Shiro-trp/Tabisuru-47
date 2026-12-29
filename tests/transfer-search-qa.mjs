import { chromium } from "playwright";

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:4173";
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const pageErrors = [];
page.on("pageerror", error => pageErrors.push(error.message));

try {
  await page.goto(BASE_URL, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.locator("#title-screen").waitFor({ state: "visible", timeout: 20000 });
  await page.waitForFunction(() => typeof startNewTrip === "function", { timeout: 20000 });
  await page.waitForTimeout(1000); // wait for the script's final UI event-handler registration
  const startNode = await page.evaluate(async () => {
    const [nodes] = await Promise.all([transportNodesReady, transportServicesReady, placesDataReady]);
    const node = nodes.find(item => item.id === "nagaoka-sta") || nodes.find(item => item.type === "station");
    if (!node) throw new Error("乗換検索QA: 出発駅を選択できません");
    state.mode = "free";
    state.settings = { difficulty: "easy", money: 100000, start: "manual", startNode: node, startSeason: "winter", flagType: "single", flagCount: 1, days: 5 };
    tripInProgress = true;
    demoGame.mode = "free";
    demoGame.station = {
      id: node.id, name: node.name, prefecture: node.prefecture, city: node.city || node.name,
      region: node.region || "", type: "駅", lines: node.lines || [],
      walkAreas: node.walkAreas || [], nearbyPlaces: node.nearbyPlaces || [], spots: node.spots || []
    };
    demoGame.minutes = 6 * 60;
    demoGame.startDate = seasonStartDate("winter");
    demoGame.money = 100000;
    demoGame.stamina = 100;
    demoGame.staminaMax = 100;
    demoGame.fullness = 10;
    demoGame.fullnessMax = 10;
    demoGame.gameOver = false;
    demoGame.visitedPlaces = [];
    demoGame.travelLog = [];
    renderStationScreen();
    return { id: node.id, name: node.name };
  });
  await page.locator(".station-hero").waitFor({ state: "visible", timeout: 15000 });
  const stampClose = page.locator("#stamp-notice-close");
  if (await stampClose.isVisible().catch(() => false)) await stampClose.click();
  await page.locator("#open-transfer-guide").click();
  await page.locator("#transfer-destination-search").waitFor({ state: "visible", timeout: 10000 });

  const target = await page.evaluate(originId => {
    const services = getTimetableServices();
    const service = services.find(item => {
      const index = item.stops.indexOf(originId);
      return index >= 0 && index < item.stops.length - 1 &&
        ["rail", "shinkansen", "bus", "ferry", "flight"].includes(serviceMode(item));
    });
    if (!service) throw new Error("乗換検索QA: 出発駅に利用可能な便がありません");
    const index = service.stops.indexOf(originId);
    const node = transportNodes.find(item => item.id === service.stops[index + 1]);
    if (!node) throw new Error("乗換検索QA: 目的駅が見つかりません");
    return { id: node.id, name: node.name };
  }, startNode.id);

  await page.locator("#transfer-destination-search").fill(target.name);
  const suggestion = page.locator("#transfer-destination-search-suggestions [data-node-id='" + target.id + "']");
  await suggestion.waitFor({ state: "visible", timeout: 10000 });
  await suggestion.click();
  await page.locator("#transfer-search").click();
  await page.locator("#transfer-results .transfer-route-card").first().waitFor({ state: "visible", timeout: 15000 });

  const routeCount = await page.locator("#transfer-results .transfer-route-card").count();
  if (!routeCount) throw new Error("乗換検索QA: 経路候補が表示されません");
  if (pageErrors.length) throw new Error("ブラウザ例外: " + pageErrors.join(" | "));

  console.log("PASS transfer search: " + startNode.name + " → " + target.name + " (" + routeCount + " routes)");
} catch (error) {
  console.error("FAIL transfer search:", error);
  process.exitCode = 1;
} finally {
  await browser.close();
}
