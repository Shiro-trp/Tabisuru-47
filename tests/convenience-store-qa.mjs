import { chromium } from "playwright";

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:4173";
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const pageErrors = [];
page.on("pageerror", error => pageErrors.push(error.message));

try {
  await page.goto(BASE_URL, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.locator("#title-screen").waitFor({ state: "visible", timeout: 20000 });
  await page.locator('[data-mode="free"]').click();
  await page.locator("#start-season").selectOption("winter");
  await page.locator("#common-next").click();
  await page.locator("#start-location-random").waitFor({ state: "visible", timeout: 15000 });
  const start = await page.evaluate(async () => {
    const [nodes] = await Promise.all([transportNodesReady, transportServicesReady, placesDataReady]);
    const node = nodes.find(item => item.id === "niigata-sta");
    if (!node) throw new Error("新潟駅が見つかりません");
    chooseStartNode(node);
    return { id: node.id, name: node.name };
  });
  await page.locator("#mode-next").click();
  await page.locator("#begin-trip").click();
  await page.locator(".station-hero").waitFor({ state: "visible", timeout: 30000 });
  await page.locator("#go-town").click();
  await page.locator('[data-category="コンビニ"]').waitFor({ state: "visible", timeout: 10000 });

  const store = await page.evaluate(() => {
    const place = getTownPlaces().find(item => item.category === "コンビニ");
    if (!place) throw new Error("新潟駅周辺のコンビニがありません");
    return { id: place.id, name: place.name, opening: place.openingHours };
  });
  if (store.opening !== "24時間営業") throw new Error("コンビニが24時間営業ではありません");

  const purchase = async (index, initial, expected, cap) => {
    await page.evaluate(({ index, initial, cap }) => {
      const place = getTownPlaces().find(item => item.category === "コンビニ");
      demoGame.fullness = initial;
      demoGame.fullnessMax = cap;
      renderConvenienceStore(place);
    }, { index, initial, cap });
    await page.locator('[data-convenience-item="' + index + '"]').click();
    const actual = await page.evaluate(() => demoGame.fullness);
    if (actual !== expected) throw new Error("コンビニ商品 " + index + " の満腹度回復が不正: " + actual + " (expected " + expected + ")");
  };
  await purchase(0, 4, 6, 10);
  await purchase(1, 4, 8, 10);
  await purchase(2, 3, 10, 10);

  const premium = await page.evaluate(() => {
    demoGame.startDate = new Date(Date.UTC(2026, 11, 29));
    demoGame.minutes = 12 * 60;
    const place = getTownPlaces().find(item => item.category === "飲食店" &&
      (item.menuItems || []).some(menu => Number(menu.price) >= 2600) &&
      getMealOpeningStatus(item, 60).available);
    if (!place) throw new Error("高級メニューのある飲食店がありません");
    demoGame.money = 100000;
    demoGame.fullness = 9;
    demoGame.fullnessMax = 10;
    renderMealScreen(place);
    const index = getMealMenuForCuisine(place.cuisine, place.signatureDish || "", place).findIndex(item => isPremiumMeal(place, item));
    if (index < 0) throw new Error("高級メニューを判定できません");
    return { place: place.name, index };
  });
  await page.locator('[data-meal="' + premium.index + '"]').click();
  const capState = await page.evaluate(() => ({ fullness: demoGame.fullness, max: getFullnessMax() }));
  if (capState.fullness <= 10 || capState.max !== 20) throw new Error("高級料理の満腹度上限が20に拡張されません: " + JSON.stringify(capState));
  if (pageErrors.length) throw new Error("ブラウザ例外: " + pageErrors.join(" | "));

  console.log("PASS convenience stores: " + start.name + " / " + store.name + "; snacks +2, rice ball +4, bento +7; premium meal cap " + capState.max);
} catch (error) {
  console.error("FAIL convenience store and recovery caps:", error);
  process.exitCode = 1;
} finally {
  await browser.close();
}
