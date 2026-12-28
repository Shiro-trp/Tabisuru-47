import { chromium } from "playwright";

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:4173";
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 375, height: 812 }, serviceWorkers: "block" });
const page = await context.newPage();

try {
  await page.goto(BASE_URL, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.locator("#title-screen").waitFor({ state: "visible", timeout: 20000 });
  await page.evaluate(async () => {
    await souvenirDataReady;
    demoGame.station = transportNodes.find(node => node.id === "niigata-sta");
    demoGame.money = 50000;
    const shop = getTownPlaces().find(place => place.category === "お土産ショップ");
    if (!shop) throw new Error("新潟駅のお土産ショップが取得できません");
    await renderSouvenirShop(shop);
  });
  await page.locator(".souvenir-shop-item").first().waitFor({ state: "visible", timeout: 10000 });
  const layout = await page.locator(".souvenir-shop-item").first().evaluate(card => {
    const info = card.querySelector(".souvenir-shop-info").getBoundingClientRect();
    const button = card.querySelector(".souvenir-buy-button").getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();
    return {
      viewportWidth: document.documentElement.clientWidth,
      documentWidth: document.documentElement.scrollWidth,
      cardRight: cardRect.right,
      infoWidth: info.width,
      buttonLeft: button.left,
      buttonRight: button.right,
      buttonWidth: button.width
    };
  });
  if (layout.documentWidth > layout.viewportWidth + 1 ||
      layout.cardRight > layout.viewportWidth + 1 ||
      layout.infoWidth < 180 ||
      layout.buttonRight > layout.viewportWidth + 1 ||
      layout.buttonWidth < 150) {
    throw new Error("お土産ショップのスマホ表示が崩れています: " + JSON.stringify(layout));
  }
  console.log("お土産ショップのスマホレイアウトQAに合格: " + JSON.stringify(layout));
} finally {
  await browser.close();
}
