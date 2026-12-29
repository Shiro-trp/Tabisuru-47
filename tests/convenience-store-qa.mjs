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
  const stampClose = page.locator("#stamp-notice-close");
  if (await stampClose.isVisible().catch(() => false)) await stampClose.click();
  await page.evaluate(async () => { await placesDataReady; });
  await page.locator("#go-town").click();
  await page.locator('[data-category="コンビニ"]').waitFor({ state: "visible", timeout: 10000 }).catch(async error => {
    console.error("Town screen:", await page.locator("#sub-content").innerText().catch(() => "no sub-content"));
    console.error("Page errors:", pageErrors);
    throw error;
  });

  const store = await page.evaluate(() => {
    demoGame.fullness = 4;
    const places = getTownPlaces();
    const index = places.findIndex(item => item.category === "コンビニ");
    const place = places[index];
    if (!place) throw new Error("新潟駅周辺のコンビニがありません");
    return { id: place.id, name: place.name, opening: place.openingHours, index };
  });
  if (store.opening !== "24時間営業") throw new Error("コンビニが24時間営業ではありません");
  await page.locator('[data-category="コンビニ"]').click();
  await page.locator('[data-visit="' + store.index + '"]').click();
  await page.locator('[data-convenience-item="0"]').waitFor({ state: "visible", timeout: 10000 });
  await page.locator('[data-convenience-item="0"]').click();
  const snackFullness = await page.evaluate(() => demoGame.fullness);
  if (snackFullness !== 6) throw new Error("お菓子の回復量が+2ではありません: " + snackFullness);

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

  const lodging = await page.evaluate(() => {
    const node = transportNodes.find(item => item.id === "echigoyuzawa-sta");
    if (!node) throw new Error("越後湯沢駅が見つかりません");
    demoGame.station = node;
    demoGame.minutes = 18 * 60;
    demoGame.money = 100000;
    demoGame.stamina = 100;
    demoGame.staminaMax = 100;
    demoGame.fullness = 10;
    demoGame.fullnessMax = 10;
    demoGame.fullnessElapsedMinutes = 0;
    const place = getTownPlaces().find(item => item.category === "宿泊施設" && getLodgingRecovery(item).premium);
    if (!place) throw new Error("温泉宿泊施設が見つかりません");
    renderLodgingScreen(place);
    return place.name;
  });
  await page.locator("#sleep-wake-time").selectOption("1320");
  await page.locator("#confirm-sleep").click();
  await page.locator(".sleep-result").waitFor({ state: "visible", timeout: 15000 });
  const lodgingCaps = await page.evaluate(() => ({ stamina: demoGame.stamina, staminaMax: getStaminaMax(), fullness: demoGame.fullness, fullnessMax: getFullnessMax() }));
  if (lodgingCaps.stamina <= 100 || lodgingCaps.staminaMax !== 200 || lodgingCaps.fullnessMax !== 20 || lodgingCaps.fullness <= 10) {
    throw new Error("温泉宿泊後の回復上限が200/20に拡張されません: " + JSON.stringify(lodgingCaps));
  }
  if (pageErrors.length) throw new Error("ブラウザ例外: " + pageErrors.join(" | "));

  console.log("PASS convenience stores: " + start.name + " / " + store.name + "; snacks +2, rice ball +4, bento +7; premium meal and onsen lodging caps " + JSON.stringify(lodgingCaps));
} catch (error) {
  console.error("FAIL convenience store and recovery caps:", error);
  process.exitCode = 1;
} finally {
  await browser.close();
}
