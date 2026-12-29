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
  await page.locator('[data-mode="free"]').click();
  await page.waitForTimeout(350);
  await page.locator("#start-season").selectOption("winter");
  await page.locator("#common-next").click();
  await page.waitForTimeout(350);
  await page.locator("#start-location-random").waitFor({ state: "visible", timeout: 15000 }).catch(async error => { console.error("Setup screen:", await page.locator("#sub-content").innerText().catch(() => "no sub-content")); throw error; });

  const startNode = await page.evaluate(async () => {
    const [nodes] = await Promise.all([transportNodesReady, transportServicesReady]);
    const hasOutgoingService = node => getTimetableServicesForNode(node.id).some(service => {
      const index = service.stops.indexOf(node.id);
      return index >= 0 && index < service.stops.length - 1;
    });
    const node = nodes.find(item => ["nagaoka-sta", "niigata-sta"].includes(item.id) && hasOutgoingService(item)) ||
      nodes.find(item => item.type === "station" && hasOutgoingService(item));
    if (!node) throw new Error("乗換検索QA: 出発駅を選択できません");
    chooseStartNode(node);
    return { id: node.id, name: node.name };
  });

  await page.locator("#mode-next").waitFor({ state: "visible", timeout: 15000 });
  await page.locator("#mode-next").click();
  await page.locator("#begin-trip").click();
  await page.locator(".station-hero").waitFor({ state: "visible", timeout: 30000 });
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
