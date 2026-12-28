import { chromium } from "playwright";

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:4173";
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ serviceWorkers: "block" });
const page = await context.newPage();

try {
  await page.goto(BASE_URL, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.locator("#title-screen").waitFor({ state: "visible", timeout: 20000 });
  const result = await page.evaluate(async () => {
    await Promise.all([transportNodesReady, transportServicesReady, placesDataReady]);
    const station = transportNodes.find(node => node.id === "akabane-sta");
    if (!station) throw new Error("赤羽駅のテスト拠点がありません");
    if (placeDataByNodeId[station.id]) throw new Error("赤羽駅には想定外の個別施設データがあります");
    demoGame.station = station;
    const places = getTownPlaces();
    const restaurants = places.filter(place => place.category === "飲食店");
    const lodging = places.filter(place => place.category === "宿泊施設");
    const menu = restaurants.length
      ? getMealMenuForCuisine(restaurants[0].cuisine, restaurants[0].signatureDish, restaurants[0])
      : [];
    return {
      station: station.name,
      restaurantCount: restaurants.length,
      restaurantName: restaurants[0]?.name || "",
      signatureDish: restaurants[0]?.signatureDish || "",
      lodgingCount: lodging.length,
      mealOptions: menu.length
    };
  });
  if (result.restaurantCount < 1 || !result.restaurantName || !result.signatureDish) {
    throw new Error("施設データ未登録拠点に食事処がありません: " + JSON.stringify(result));
  }
  if (result.lodgingCount < 1) throw new Error("施設データ未登録拠点に宿泊施設がありません");
  if (result.mealOptions < 1) throw new Error("フォールバック食事処に注文可能なメニューがありません");
  console.log("拠点フォールバックテストに合格: " + JSON.stringify(result));
} finally {
  await context.close();
  await browser.close();
}
