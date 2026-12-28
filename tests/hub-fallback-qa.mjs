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
    const fallbackHubs = transportNodes.filter(node => {
      const group = placeDataByNodeId[node.id];
      return !group || !(group.restaurants || []).length || !(group.lodging || []).length;
    });
    if (!fallbackHubs.length) throw new Error("飲食店・宿泊施設のフォールバック対象がありません。テスト対象を確認してください");
    const results = fallbackHubs.map(station => {
      demoGame.station = station;
      const places = getTownPlaces();
      const restaurants = places.filter(place => place.category === "飲食店");
      const lodging = places.filter(place => place.category === "宿泊施設");
      const menu = restaurants.length
        ? getMealMenuForCuisine(restaurants[0].cuisine, restaurants[0].signatureDish, restaurants[0])
        : [];
      return {
        id: station.id,
        name: station.name,
        restaurantCount: restaurants.length,
        restaurantName: restaurants[0]?.name || "",
        signatureDish: restaurants[0]?.signatureDish || "",
        lodgingCount: lodging.length,
        mealOptions: menu.length
      };
    });
    return { count: fallbackHubs.length, results };
  });
  const failures = result.results.filter(item =>
    item.restaurantCount < 1 || !item.restaurantName || !item.signatureDish ||
    item.lodgingCount < 1 || item.mealOptions < 1
  );
  if (failures.length) throw new Error("施設未登録項目の飲食・宿泊フォールバックに問題があります: " + JSON.stringify(failures));

  console.log("拠点フォールバックテストに合格: " + JSON.stringify(result));
} finally {
  await context.close();
  await browser.close();
}
