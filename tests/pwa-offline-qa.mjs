import { chromium } from "playwright";

const baseURL = process.env.BASE_URL || "http://127.0.0.1:4173";
const requiredAssets = [
  "./data/transport-nodes.json?v=20261224-002",
  "./data/transport-services.json?v=20261224-002",
  "./data/passes.json?v=20261220-2",
  "./data/i18n-en.json?v=20261223-002",
  "./data/dishes.json?v=20261222-005",
  "./data/places.json?v=20261224-001",
  "./data/souvenirs.json?v=20261222-002",
  "./assets/maps/japan-prefectures.svg",
];

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  serviceWorkers: "allow",
});
const page = await context.newPage();
const pageErrors = [];
page.on("pageerror", error => pageErrors.push(error.message));

try {
  const response = await page.goto(baseURL, { waitUntil: "domcontentloaded", timeout: 30000 });
  if (!response?.ok()) throw new Error("Online startup failed: HTTP " + (response?.status() || "no response"));
  await page.locator("#title-screen").waitFor({ state: "visible", timeout: 20000 });

  await page.waitForFunction(() => !!navigator.serviceWorker?.controller, null, { timeout: 20000 });
  await page.waitForFunction(async assets => {
    const keys = await caches.keys();
    for (const key of keys) {
      const cache = await caches.open(key);
      const missing = await Promise.all(assets.map(async asset => !(await cache.match(asset, { ignoreSearch: true }))));
      if (missing.every(value => !value)) return true;
    }
    return false;
  }, requiredAssets, { timeout: 20000 });

  await context.setOffline(true);
  await page.reload({ waitUntil: "domcontentloaded", timeout: 30000 });
  await page.locator("#title-screen").waitFor({ state: "visible", timeout: 15000 });

  const offlineResults = await page.evaluate(async assets => {
    const results = [];
    for (const asset of assets) {
      try {
        const response = await fetch(asset);
        results.push({ asset, ok: response.ok, status: response.status });
      } catch (error) {
        results.push({ asset, ok: false, error: error.message || String(error) });
      }
    }
    return results;
  }, requiredAssets);

  const failed = offlineResults.filter(item => !item.ok);
  if (failed.length) throw new Error("Offline resources unavailable: " + JSON.stringify(failed));
  if (pageErrors.length) throw new Error("Page errors during offline startup: " + JSON.stringify(pageErrors));

  console.log("PASS PWA offline startup and required cached resources");
  console.log(JSON.stringify({ checkedAssets: offlineResults.length, pageErrors: pageErrors.length }, null, 2));
} finally {
  await context.close();
  await browser.close();
}
