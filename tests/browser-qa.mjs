import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const baseURL = process.env.BASE_URL || "http://127.0.0.1:4173";
const outputDir = path.resolve("test-results");
fs.mkdirSync(outputDir, { recursive: true });

const report = {
  startedAt: new Date().toISOString(),
  baseURL,
  sessions: [],
  checks: [],
  pageErrors: [],
  consoleErrors: [],
  failedRequests: [],
  testErrors: [],
  recoveryEvents: [],
  repairs: [],
};

function check(name, passed, details = "", session = "global") {
  report.checks.push({ session, name, passed: !!passed, details: String(details || "") });
  console.log((passed ? "PASS" : "FAIL") + " [" + session + "] " + name + (details ? " — " + details : ""));
}

async function runSession(browser, config) {
  const sessionReport = {
    id: config.id,
    viewport: config.viewport,
    startedAt: new Date().toISOString(),
    steps: [],
    recovered: 0,
  };
  report.sessions.push(sessionReport);
  const context = await browser.newContext({
    viewport: config.viewport,
    deviceScaleFactor: 1,
    reducedMotion: "no-preference",
    serviceWorkers: "block",
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "serviceWorker", {
      configurable: true,
      value: {
        register: async () => ({ update: async () => {}, addEventListener: () => {} }),
        addEventListener: () => {},
      },
    });
  });
  page.on("pageerror", error => report.pageErrors.push({ session: config.id, message: error.message }));
  page.on("console", message => {
    if (message.type() === "error") report.consoleErrors.push({ session: config.id, message: message.text() });
  });
  page.on("requestfailed", request => {
    const failure = request.failure()?.errorText || "";
    if (!failure.includes("ERR_ABORTED")) {
      report.failedRequests.push({ session: config.id, url: request.url(), failure });
    }
  });

  async function recover(label) {
    sessionReport.recovered++;
    const event = { session: config.id, step: label, at: new Date().toISOString(), action: "reload-and-restore" };
    report.recoveryEvents.push(event);
    try {
      await page.goto(baseURL, { waitUntil: "domcontentloaded", timeout: 20000 });
      const resume = page.locator("#resume-button");
      if (await resume.isVisible({ timeout: 4000 }).catch(() => false)) {
        await resume.click({ timeout: 4000 });
        await page.locator(".station-hero").waitFor({ state: "visible", timeout: 12000 });
        event.result = "saved trip restored";
        return true;
      }
      event.result = "title screen restored; no saved trip";
      return true;
    } catch (error) {
      event.result = "recovery failed: " + (error.message || String(error));
      return false;
    }
  }

  async function dismissStampNoticeIfPresent() {
    const close = page.locator("#stamp-notice-close");
    if (await close.isVisible().catch(() => false)) {
      await close.click({ timeout: 3000 }).catch(() => {});
      await page.locator("#stamp-notice-overlay").waitFor({ state: "hidden", timeout: 3000 }).catch(() => {});
    }
  }

  async function step(name, action, options = {}) {
    const entry = { name, startedAt: new Date().toISOString(), status: "running" };
    sessionReport.steps.push(entry);
    try {
      await dismissStampNoticeIfPresent();
      const result = await action();
      await page.waitForTimeout(120);
      await dismissStampNoticeIfPresent();
      entry.status = "passed";
      entry.finishedAt = new Date().toISOString();
      if (options.check !== false) check(name, true, options.details || "", config.id);
      return result;
    } catch (error) {
      entry.status = "failed";
      entry.error = error.message || String(error);
      entry.finishedAt = new Date().toISOString();
      report.testErrors.push({ type: "STEP_ERROR", session: config.id, step: name, message: entry.error });
      check(name, false, entry.error, config.id);
      const screenshot = path.join(outputDir, config.id + "-" + sessionReport.steps.length + "-error.png");
      await page.screenshot({ path: screenshot, fullPage: true }).catch(() => {});
      entry.screenshot = path.basename(screenshot);
      await recover(name);
      return undefined;
    }
  }

  try {
    // Load the app stylesheet before checking weather CSS; about:blank has no app styles.
    await page.goto(baseURL, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.locator("#title-screen").waitFor({ state: "visible", timeout: 15000 });

    await step("特急列車の物理区間連動と座席クラス", async () => {
      const result = await page.evaluate(async () => {
        await Promise.all([transportNodesReady, transportServicesReady]);
        const express = getTimetableServices().find(service => service.id === "limited-azusa-down");
        if (!express) throw new Error("特急あずさのテスト便が見つかりません");
        const path = getRailPhysicalPathForService(express);
        const segment = [path[1], path[2]].sort().join("|");
        const affectedIndexes = getAffectedServiceSegmentIndexes(express, [segment]);
        const local = getTimetableServices().find(service => service.id === "chuo-hachioji-takao-section-out");
        if (!local) throw new Error("中央線の区間普通列車が見つかりません");
        const localPath = getRailPhysicalPathForService(local);
        const dateKey = gameDateKey();
        const canonical = value => {
          const forward = value.join(">");
          const reverse = value.slice().reverse().join(">");
          return forward < reverse ? forward : reverse;
        };
        const sharedSegment = ["hachioji-sta", "takao-sta"].sort().join("|");
        const sourceCacheKey = dateKey + "|rail:" + canonical(path);
        transportDisruptionCache.set(sourceCacheKey, {
          status: "suspended", delayMinutes: 0, region: "関東", weather: "rain",
          cause: "QA regression", routeId: express.routeId,
          affectedSegmentKeys: [sharedSegment]
        });
        const expressState = getServiceDisruption(express, dateKey);
        const localState = getServiceDisruption(local, dateKey);
        transportDisruptionCache.clear();
        const green = getTransportSeatOptions({ mode: "shinkansen", kind: "shinkansen" }, 10000);
        const ferry = getTransportSeatOptions({ mode: "ferry", kind: "ferry" }, 10000);
        const flight = getTransportSeatOptions({ mode: "flight", kind: "flight" }, 10000);
        const lcc = getTransportSeatOptions({ mode: "flight", kind: "flight", airline: "LCC" }, 10000);
        return {
          expressStops: express.stops,
          physicalPath: path,
          localPhysicalPath: localPath,
          affectedIndexes,
          sharedStatus: [expressState?.status, localState?.status],
          sharedSections: [expressState?.affectedSegmentKeys, localState?.affectedSegmentKeys],
          green: green.map(item => ({ id: item.id, surcharge: item.surcharge, fatigue: item.fatigue })),
          ferry: ferry.map(item => item.id),
          flight: flight.map(item => item.id),
          lcc: lcc.map(item => item.id),
          localFatigue: getTransportFatigueBase({ mode: "rail", kind: "local" }),
          expressFatigue: getTransportFatigueBase({ mode: "rail", kind: "limited-express" }),
          shinkansenFatigue: getTransportFatigueBase({ mode: "shinkansen", kind: "shinkansen" }),
          ferryFatigue: getTransportFatigueBase({ mode: "ferry", kind: "ferry" })
        };
      });
      if (!result.physicalPath.includes("takao-sta") || result.affectedIndexes[0] !== 1) {
        throw new Error("特急が通過する中間駅の線路障害を停車駅間へ投影できません: " + JSON.stringify(result));
      }
      if (result.sharedStatus[0] !== "suspended" || result.sharedStatus[1] !== "suspended" ||
          !result.sharedSections[1]?.includes("hachioji-sta|takao-sta")) {
        throw new Error("特急と普通列車の共用区間で運休状態が一致しません: " + JSON.stringify(result));
      }
      if (!result.green.some(item => item.id === "green" && item.surcharge > 0 && item.fatigue < 1)) {
        throw new Error("グリーン車の追加料金・疲労軽減が設定されていません");
      }
      if (!result.ferry.includes("second") || !result.ferry.includes("first") || !result.ferry.includes("suite") ||
          !result.flight.includes("economy") || !result.flight.includes("business") || !result.flight.includes("first") ||
          result.lcc.length !== 1 || result.lcc[0] !== "economy") {
        throw new Error("船・航空便の座席クラス設定が不正です: " + JSON.stringify(result));
      }
      if (!(result.localFatigue > result.expressFatigue &&
            result.expressFatigue > result.shinkansenFatigue &&
            result.shinkansenFatigue > result.ferryFatigue)) {
        throw new Error("交通手段別の疲労係数が想定順になっていません: " + JSON.stringify(result));
      }
    });

    await step("雨・雪の不均一な降り方", async () => {
      const result = await page.evaluate(() => {
        const scene = document.createElement("div");
        const weather = document.createElement("div");
        weather.className = "hub-illustration-weather";
        scene.append(weather);
        document.body.append(scene);
        const cases = ["rain","heavyRain","snow","heavySnow"];
        const styles = cases.map(kind => {
          scene.className = "hub-scene-illustrated";
          scene.dataset.weather = kind;
          const style = getComputedStyle(weather);
          return {kind, images: style.backgroundImage, size: style.backgroundSize, animation: style.animationName, duration: style.animationDuration, opacity: style.opacity};
        });
        scene.remove();
        return styles;
      });
      if (result.some(item => item.images === "none" || item.animation === "none")) {
        throw new Error("雨雪の複数レイヤーまたは動きが不足しています: " + JSON.stringify(result));
      }
      if (result[0].duration === result[1].duration || result[2].duration === result[3].duration ||
          Number(result[0].opacity) >= Number(result[1].opacity) || Number(result[2].opacity) >= Number(result[3].opacity)) {
        throw new Error("通常と強い雨雪の密度・速度に差がありません");
      }
    });

    await step("時間帯別背景の光演出", async () => {
      const result = await page.evaluate(() => {
        const scene = document.createElement("div");
        scene.className = "hub-scene-illustrated";
        scene.dataset.artFamily = "major-city-urban-fabric";
        const art = document.createElement("div");
        art.className = "hub-illustration-art";
        const atmosphere = document.createElement("div");
        atmosphere.className = "hub-illustration-atmosphere";
        scene.append(art, atmosphere);
        document.body.append(scene);
        const classes = ["time-dawn","time-morning","time-day","time-evening","time-dusk","time-night"];
        const styles = classes.map(name => {
          scene.className = "hub-scene-illustrated " + name;
          return { name, atmosphere: getComputedStyle(atmosphere).backgroundImage, artFilter: getComputedStyle(art).filter };
        });
        scene.remove();
        return styles;
      });
      if (result.length !== 6 || result.some(item => item.atmosphere === "none")) {
        throw new Error("時間帯別の背景演出が不足しています: " + JSON.stringify(result));
      }
      if (new Set(result.map(item => item.atmosphere)).size < 5) {
        throw new Error("時間帯ごとの光表現に十分な差がありません");
      }
    });

    await step("トップページとタイトル画面", async () => {
      const response = await page.goto(baseURL, { waitUntil: "domcontentloaded", timeout: 30000 });
      if (!response || !response.ok()) throw new Error("HTTP " + (response?.status() || "no response"));
      await page.locator("#title-screen").waitFor({ state: "visible", timeout: 15000 });
      if (await page.locator(".game-title").count() !== 1) throw new Error("タイトル要素が見つかりません");
      sessionReport.titleBackgrounds = [];
      for (const season of ["spring", "summer", "autumn", "winter"]) {
        await page.evaluate(expectedSeason => {
          localStorage.setItem("tabisuru-title-background-queue-v1", JSON.stringify([expectedSeason]));
          if (typeof window.setSeasonalBackground !== "function") throw new Error("季節背景の切替関数が見つかりません");
          window.setSeasonalBackground();
        }, season);
        await page.waitForFunction(expectedSeason => {
          const image = document.querySelector("#title-background-image");
          const rect = image?.getBoundingClientRect();
          return !!image && image.complete && image.naturalWidth > 0 &&
            image.dataset.season === expectedSeason &&
            Number.parseFloat(getComputedStyle(image).opacity) >= 0.95 &&
            !!rect && rect.width > 0 && rect.height > 0;
        }, season, { timeout: 12000 }).catch(async () => {
          const details = await page.locator("#title-background-image").evaluate(image => {
            const rect = image.getBoundingClientRect();
            return {
              src: image.getAttribute("src"),
              complete: image.complete,
              naturalWidth: image.naturalWidth,
              actualSeason: image.dataset.season,
              opacity: getComputedStyle(image).opacity,
              width: rect.width,
              height: rect.height
            };
          }).catch(() => ({}));
          throw new Error("タイトル背景が表示されていません: " + JSON.stringify({ expectedSeason: season, ...details }));
        });
        const titleBackground = await page.locator("#title-background-image").evaluate(image => ({
          season: image.dataset.season,
          src: image.currentSrc,
          naturalWidth: image.naturalWidth,
          naturalHeight: image.naturalHeight,
          opacity: getComputedStyle(image).opacity
        }));
        if (season === "autumn" && !titleBackground.src.includes("/assets/backgrounds/autumn.jpg")) {
          throw new Error("秋のタイトル背景にautumn.jpgが使われていません: " + titleBackground.src);
        }
        sessionReport.titleBackgrounds.push(titleBackground);
      }
    });

    if (config.id === "mobile-a") {
      await step("全国拠点の背景割当とご当地ランドマーク", async () => {
        const audit = await page.evaluate(async () => {
          await Promise.all([loadHubCoverageIndex(), loadHubIllustrationManifest(), transportNodesReady]);
          const entries = Array.from(hubCoverageIndex.values());
          const nodeById = new Map(transportNodes.map(node => [node.id, node]));
          const missingNodes = [];
          const missingScenes = [];
          const familyMismatches = [];
          const families = new Set();
          const ruralVariants = new Set();
          const sceneAssets = new Set();
          const portGroundAudit = { portCount: 0, missingQuays: [], missingBuildings: [], floatingBuildingBases: [] };
          const transportTypeAudit = { airportCount: 0, portCount: 0, airportAsPort: [], portAsAirport: [] };
          const majorRiverHubIds = new Set(["niigata-sta", "nagaoka-sta"]);
          const incorrectRiverHighlights = [];
          const tokyoLandmarkExpectations = { "tokyo-sta": "tokyo-station-building", "asakusa-sta": "tokyo-skytree", "hamamatsucho-sta": "tokyo-tower" };
          const incorrectTokyoLandmarks = [];
          const clippedLandmarkLayers = [];
          for (const entry of entries) {
            const node = nodeById.get(entry.nodeId);
            if (!node) { missingNodes.push(entry.nodeId); continue; }
            const wrapper = document.createElement("div");
            wrapper.innerHTML = getHubSceneryMarkup(node, "sunny");
            const scene = wrapper.querySelector(".hub-scene-illustrated, .hub-scene-new");
            if (!scene) { missingScenes.push(entry.nodeId); continue; }
            const backgroundGroup = getHubBackgroundGroup(node);
            const transportForeground = wrapper.querySelector(".hub-transport-foreground");
            if (entry.hubType === "airport") {
              transportTypeAudit.airportCount++;
              if (backgroundGroup !== "airport" ||
                  !transportForeground?.classList.contains("transport-airport") ||
                  transportForeground.classList.contains("transport-port") ||
                  wrapper.querySelector(".transport-port, [data-port-ground-contact]")) {
                transportTypeAudit.airportAsPort.push({ id: entry.nodeId, group: backgroundGroup, foreground: transportForeground?.getAttribute("class") || "" });
              }
            } else if (entry.hubType === "port") {
              transportTypeAudit.portCount++;
              if (backgroundGroup !== "port" ||
                  !transportForeground?.classList.contains("transport-port") ||
                  transportForeground.classList.contains("transport-airport") ||
                  !wrapper.querySelector("[data-port-ground-contact]")) {
                transportTypeAudit.portAsAirport.push({ id: entry.nodeId, group: backgroundGroup, foreground: transportForeground?.getAttribute("class") || "" });
              }
            }
            const hasMajorRiver = !!wrapper.querySelector("[data-major-river-hub]");
            if (majorRiverHubIds.has(entry.nodeId) !== hasMajorRiver) incorrectRiverHighlights.push(entry.nodeId);
            const expectedTokyoLandmark = tokyoLandmarkExpectations[entry.nodeId];
            if (expectedTokyoLandmark) {
              const actual = scene.dataset.landmarkType;
              const count = wrapper.querySelectorAll("[data-landmark-overlay]").length;
              if (actual !== expectedTokyoLandmark || count !== 1) incorrectTokyoLandmarks.push({ id: entry.nodeId, actual, count });
            }
            for (const layer of wrapper.querySelectorAll("svg.hub-illustration-landmark-layer")) {
              if (layer.getAttribute("preserveAspectRatio") !== "xMidYMid meet" || layer.getAttribute("viewBox") !== "0 0 1200 400") {
                clippedLandmarkLayers.push(entry.nodeId);
              }
            }
            if (entry.hubType === "port") {
              portGroundAudit.portCount++;
              const quay = wrapper.querySelector("[data-port-ground-contact]");
              if (!quay) portGroundAudit.missingQuays.push(entry.nodeId);
              const portBuildings = Array.from(wrapper.querySelectorAll("[data-port-building]"));
              if (portBuildings.length < 5) portGroundAudit.missingBuildings.push({ id: entry.nodeId, count: portBuildings.length });
              if (portBuildings.some(building => Number(building.dataset.baseY) !== 318)) {
                portGroundAudit.floatingBuildingBases.push(entry.nodeId);
              }
            }
            families.add(scene.dataset.artFamily || "");
            if (scene.dataset.ruralVariant !== undefined && scene.dataset.ruralVariant !== "") ruralVariants.add(scene.dataset.ruralVariant);
            if (scene.dataset.backgroundAsset) sceneAssets.add(scene.dataset.backgroundAsset);
            if (scene.dataset.hubId !== entry.nodeId || scene.dataset.artFamily !== entry.artFamily) {
              familyMismatches.push({ id: entry.nodeId, expected: entry.artFamily, actual: scene.dataset.artFamily || "" });
            }
          }
          const missingAssets = [];
          for (const asset of sceneAssets) {
            const response = await fetch(asset);
            if (!response.ok) missingAssets.push({ asset, status: response.status });
          }
          const localIds = Object.keys(HUB_LOCAL_SCENES);
          const missingLandmarkMappings = localIds.filter(id => !HUB_LOCAL_LANDMARK_TYPES[id]);
          const missingLandmarkArtwork = localIds.filter(id => {
            const node = nodeById.get(id);
            if (!node) return true;
            const wrapper = document.createElement("div");
            wrapper.innerHTML = getHubSceneryMarkup(node, "sunny");
            const scene = wrapper.querySelector(".hub-scene-illustrated, .hub-scene-new");
            const hasLandmarkLayer=!!wrapper.querySelector("svg.hub-illustration-landmark-layer [data-landmark-overlay], svg.hub-landscape-svg g[transform]");
            const depths=Array.from(wrapper.querySelectorAll("svg.hub-illustration-landmark-layer")).map(layer=>layer.dataset.landmarkLayer);
            const needsBoth=scene?.dataset.landmarkDepth==="mixed";
            return !scene || !scene.dataset.landmarkType || !hasLandmarkLayer ||
              (needsBoth && (!depths.includes("far") || !depths.includes("near"))) ||
              (!needsBoth && !depths.includes(scene.dataset.landmarkDepth));
          });
          return {
            hubCount: entries.length,
            expectedHubCount: transportNodes.length,
            uniqueArtFamilies: families.size,
            missingNodes,
            missingScenes,
            familyMismatches,
            localLandmarkCount: localIds.length,
            ruralVariantCount: ruralVariants.size,
            missingLandmarkMappings,
            missingLandmarkArtwork,
            missingAssets,
            portGroundAudit,
            transportTypeAudit,
            incorrectRiverHighlights,
            incorrectTokyoLandmarks,
            clippedLandmarkLayers
          };
        });
        sessionReport.backgroundAudit = audit;
        if (audit.hubCount !== audit.expectedHubCount || audit.missingNodes.length || audit.missingScenes.length ||
            audit.familyMismatches.length || audit.missingLandmarkMappings.length ||
            audit.missingLandmarkArtwork.length || audit.missingAssets.length || audit.ruralVariantCount < 4 ||
            audit.incorrectRiverHighlights.length || audit.incorrectTokyoLandmarks.length || audit.clippedLandmarkLayers.length ||
            audit.transportTypeAudit.airportCount !== 16 || audit.transportTypeAudit.portCount !== 66 ||
            audit.transportTypeAudit.airportAsPort.length || audit.transportTypeAudit.portAsAirport.length ||
            audit.portGroundAudit.portCount !== 66 || audit.portGroundAudit.missingQuays.length ||
            audit.portGroundAudit.missingBuildings.length || audit.portGroundAudit.floatingBuildingBases.length) {
          throw new Error("全国背景監査に不一致があります: " + JSON.stringify(audit));
        }
      });
    }

    await step("設定画面と言語切替", async () => {
      await page.locator("#settings-open").click();
      await page.locator("#settings-dialog").waitFor({ state: "visible" });
      await page.locator("#language-select").selectOption("en");
      const title = await page.locator(".game-title").innerText();
      if (!title.includes("47")) throw new Error("英語タイトル表示を確認できません");
      await page.locator("#language-select").selectOption("ja");
      await page.locator("#settings-dialog form button[aria-label]").click();
      await page.locator("#settings-dialog").waitFor({ state: "hidden" });
    });

    await step("フリーモード開始と拠点表示", async () => {
      await page.locator('[data-mode="free"]').click();
      await page.locator("#common-next").click();
      await page.locator("#start-location-random").waitFor({ state: "visible", timeout: 15000 });
      if (config.startNodeId) {
        await page.evaluate(async (nodeId) => {
          const nodes = await transportNodesReady;
          const node = nodes.find(item => item.id === nodeId);
          if (!node) throw new Error("指定した開始地点がありません: " + nodeId);
          chooseStartNode(node);
        }, config.startNodeId);
      } else {
        await page.locator("#start-location-random").click();
      }
      await page.locator("#mode-next").click();
      await page.locator("#begin-trip").click();
      await page.locator(".station-hero").waitFor({ state: "visible", timeout: 30000 });
      const initialStampNotice = page.locator("#stamp-notice-close");
      if (await initialStampNotice.isVisible().catch(() => false)) {
        await initialStampNotice.click();
        await page.locator("#stamp-notice-overlay").waitFor({ state: "hidden", timeout: 5000 });
      }
      await page.waitForFunction(() => {
        const scene = document.querySelector(".station-hero .hub-scene-image");
        if (!scene || !scene.dataset.artFamily || scene.dataset.artFamily === "legacy-fallback") return false;
        if (scene.classList.contains("hub-scene-illustrated")) {
          const art = scene.querySelector(".hub-illustration-art");
          return !!art && getComputedStyle(art).backgroundImage !== "none" && !!scene.dataset.backgroundAsset;
        }
        return scene.classList.contains("hub-scene-canvas-ready");
      }, null, { timeout: 20000 });
      const background = await page.locator(".station-hero .hub-scene-image").evaluate(scene => {
        const canvas = scene.querySelector("canvas.hub-landscape-canvas");
        const art = scene.querySelector(".hub-illustration-art");
        const illustrated = scene.classList.contains("hub-scene-illustrated");
        return {
          hubId: scene.dataset.hubId || "",
          artFamily: scene.dataset.artFamily || "",
          terrain: scene.dataset.terrain || "",
          landmarkType: scene.dataset.landmarkType || "",
          canvasReady: scene.classList.contains("hub-scene-canvas-ready"),
          illustrated,
          backgroundAsset: scene.dataset.backgroundAsset || "",
          backgroundImage: art ? getComputedStyle(art).backgroundImage : "",
          rendered: illustrated ? !!art && getComputedStyle(art).backgroundImage !== "none" : scene.classList.contains("hub-scene-canvas-ready"),
          overlayCount: scene.querySelectorAll("[data-landmark-overlay]").length,
          canvasWidth: canvas?.width || 0,
          canvasHeight: canvas?.height || 0,
          canvasVisible: !!canvas && getComputedStyle(canvas).display !== "none" &&
            canvas.getBoundingClientRect().width > 0 && canvas.getBoundingClientRect().height > 0
        };
      });
      if (!background.rendered || background.artFamily === "legacy-fallback") {
        throw new Error("拠点固有の背景分類またはCanvas描画を確認できません: " + JSON.stringify(background));
      }
      if (config.startNodeId === "niigata-sta" && background.landmarkType !== "bridge-bandai") {
        throw new Error("新潟駅の萬代橋シルエットが割り当てられていません: " + JSON.stringify(background));
      }
      if (config.startNodeId === "nagaoka-sta" && background.landmarkType !== "shinano-river-hills") {
        throw new Error("長岡駅の信濃川・東山背景が割り当てられていません: " + JSON.stringify(background));
      }
      if (!background.illustrated && (background.canvasWidth !== 1200 || background.canvasHeight !== 420 || !background.canvasVisible)) {
        throw new Error("拠点背景Canvasが画面に表示されていません: " + JSON.stringify(background));
      }
      sessionReport.hubBackground = background;
      await page.screenshot({ path: path.join(outputDir, config.id + "-hub-background.png") });
      const station = (await page.locator(".station-name-weather-place strong").innerText()).trim();
      if (!station) throw new Error("拠点名が空です");
      sessionReport.initialStation = station;
    });

    await step("隔離セーブの保存と再開", async () => {
      const saved = await page.evaluate(() => {
        const raw = localStorage.getItem("tabisuru-current-trip-v1");
        if (!raw) return null;
        const data = JSON.parse(raw);
        return { version: data.version, station: data.game?.station?.name };
      });
      if (saved?.version !== 1 || !saved.station) throw new Error("隔離セーブが見つかりません: " + JSON.stringify(saved));
      sessionReport.savedStation = saved.station;
      await page.reload({ waitUntil: "domcontentloaded" });
      await page.locator("#resume-button").waitFor({ state: "visible", timeout: 15000 });
      await page.locator("#resume-button").click();
      await page.locator(".station-hero").waitFor({ state: "visible", timeout: 15000 });
      const resumed = (await page.locator(".station-name-weather-place strong").innerText()).trim();
      if (resumed !== saved.station) throw new Error("保存地点と再開地点が一致しません");
    });

    await step("時刻表画面の表示", async () => {
      await page.locator("#open-timetable").click();
      await page.locator(".departure-board-title, .route-line-card, .game-panel").first().waitFor({ state: "visible", timeout: 10000 });
      const visible = await page.locator(".departure-board-title, .route-line-card, .game-panel").count();
      if (!visible) throw new Error("時刻表の画面要素がありません");
      await page.locator("#game-back").click();
      await page.locator(".station-hero").waitFor({ state: "visible", timeout: 10000 });
    });

    await step("交通機関選択と移動", async () => {
      const before = (await page.locator(".station-name-weather-place strong").innerText()).trim();
      await page.locator("#open-boarding").click();
      await page.locator("[data-transport-mode]").first().waitFor({ state: "visible", timeout: 15000 });
      const modes = await page.locator("[data-transport-mode]").evaluateAll(nodes => nodes.map(node => node.dataset.transportMode));
      if (!modes.length) throw new Error("利用可能な交通機関がありません");
      if (config.requiredMode && !modes.includes(config.requiredMode)) {
        throw new Error("指定交通機関 " + config.requiredMode + " が開始地点で利用できません。利用可能: " + modes.join(", "));
      }
      sessionReport.availableTransportModes = modes;
      sessionReport.checkedTransportModes = [];
      const orderedModes = config.requiredMode ? [config.requiredMode] : modes;
      for (const mode of orderedModes) {
        await page.locator(".travel-loading-overlay").waitFor({ state: "hidden", timeout: 20000 }).catch(() => {});
        await page.locator('[data-transport-mode="' + mode + '"]').click();
        await page.locator(".game-topbar h1, .line-departure-groups, .game-panel").first().waitFor({ state: "visible", timeout: 10000 });
        await page.locator(".travel-loading-overlay").waitFor({ state: "hidden", timeout: 20000 }).catch(() => {});
        sessionReport.checkedTransportModes.push(mode);
        await page.locator("#game-back").click();
        await page.locator("[data-transport-mode]").first().waitFor({ state: "visible", timeout: 10000 });
        await page.locator(".travel-loading-overlay").waitFor({ state: "hidden", timeout: 20000 }).catch(() => {});
      }
      let moved = false;
      for (const mode of orderedModes) {
        try {
          await page.locator(".travel-loading-overlay").waitFor({ state: "hidden", timeout: 20000 }).catch(() => {});
          await page.locator('[data-transport-mode="' + mode + '"]').click();
          await page.locator(".travel-loading-overlay").waitFor({ state: "hidden", timeout: 20000 }).catch(() => {});
          const candidate = page.locator("[data-boarding-journey]").first();
          if (!(await candidate.count()) || !(await candidate.isVisible())) continue;
          const select = page.locator("#boarding-destination-0");
          if (!(await select.count()) || !(await select.locator("option").count())) continue;
          if (config.requiredMode === "walk" && mode === "walk" && ["kobe-sta", "sannomiya-bus-terminal"].includes(config.startNodeId)) {
            const boardingLabel = await candidate.innerText();
            if (!boardingLabel.includes("徒歩連絡を開始")) throw new Error("徒歩連絡の便選択ボタンがありません: " + boardingLabel);
          }
          await candidate.click();
          if (config.requiredMode === "walk" && mode === "walk" && ["kobe-sta", "sannomiya-bus-terminal"].includes(config.startNodeId)) {
            const confirmText = await page.locator("#confirm-board").innerText();
            if (!confirmText.includes("徒歩連絡を開始")) throw new Error("徒歩連絡専用の開始ボタンがありません: " + confirmText);
            if (await page.locator("#travel-seat-class").count()) throw new Error("徒歩連絡に座席選択が表示されています");
          }
          await page.locator("#confirm-board").click();
          if (config.requiredMode === "walk" && mode === "walk" && ["kobe-sta", "sannomiya-bus-terminal"].includes(config.startNodeId)) {
            await page.locator(".travel-animation").waitFor({ state: "visible", timeout: 3000 }).catch(() => {});
            const animationState = await page.evaluate(() => ({
              title: document.querySelector(".game-topbar h1")?.textContent || "",
              className: document.querySelector(".travel-animation")?.className || "",
              confirmStillVisible: !!document.querySelector("#confirm-board")
            }));
            if (!animationState.className.includes("travel-animation--walk")) {
              throw new Error("三宮の徒歩連絡演出が表示されていません: " + JSON.stringify(animationState));
            }
            if (!(await page.locator(".walk-animation-person").count()) || !(await page.locator(".walk-animation-footsteps").count())) {
              throw new Error("三宮の徒歩連絡アニメーション素材が不足しています");
            }
          }
          await page.locator(".travel-loading-overlay").waitFor({ state: "hidden", timeout: 30000 }).catch(() => {});
          await page.locator(".station-hero").waitFor({ state: "visible", timeout: 30000 });
          const after = (await page.locator(".station-name-weather-place strong").innerText()).trim();
          if (config.requiredMode === "walk" && mode === "walk") {
            const expectedDestination = config.startNodeId === "kobe-sta" ? "神姫バス神戸三宮バスターミナル" : "三宮駅";
            if (after !== expectedDestination) throw new Error("三宮徒歩連絡の到着拠点が不正です: " + after);
          }
          if (after && before && after !== before) {
            moved = true;
            sessionReport.transportMode = mode;
            sessionReport.destination = after;
            break;
          }
        } catch (error) {
          report.testErrors.push({ type: "TRANSPORT_CANDIDATE_ERROR", session: config.id, mode, message: error.message || String(error) });
          const back = page.locator("#game-back");
          if (await back.isVisible().catch(() => false)) await back.click().catch(() => {});
          await page.locator("#open-boarding").click().catch(() => {});
        }
      }
      if (!moved) throw new Error("交通機関の選択後に拠点変更を確認できません");
      if (config.requiredMode && sessionReport.transportMode !== config.requiredMode) {
        throw new Error("指定交通機関 " + config.requiredMode + " での移動を確認できませんでした。実際の移動: " + (sessionReport.transportMode || "なし"));
      }
    });

    await step("全国天気と地方・都道府県表示", async () => {
      await page.locator("#open-national-weather-name").click();
      await page.locator("#weather-japan-map").waitFor({ state: "visible", timeout: 15000 });
      if (!(await page.locator(".weather-map-region").count())) throw new Error("地方カードがありません");
      await page.locator(".weather-map-region").first().click();
      await page.locator(".weather-map-prefecture").first().waitFor({ state: "visible", timeout: 10000 });
      await page.locator("#game-back").click();
      await page.locator("#weather-japan-map").waitFor({ state: "visible", timeout: 10000 });
      await page.locator("#game-back").click();
      await page.locator(".station-hero").waitFor({ state: "visible", timeout: 10000 });
    });

    await step("空路・航路マップ", async () => {
      await page.locator("#open-map").click();
      await page.locator("#map-air").waitFor({ state: "visible", timeout: 10000 });
      await page.locator("#map-air").click();
      const airTitle = await page.locator(".game-topbar h1").innerText();
      if (!(airTitle.includes("空路") || airTitle.toLowerCase().includes("air"))) throw new Error("空路マップのタイトルが不正です");
      await page.locator("#map-back-types").click();
      await page.locator("#map-sea").click();
      const seaTitle = await page.locator(".game-topbar h1").innerText();
      if (!(seaTitle.includes("航路") || seaTitle.toLowerCase().includes("sea"))) throw new Error("航路マップのタイトルが不正です");
      await page.locator("#map-back-types").click();
      await page.locator("#game-back").click();
      await page.locator(".station-hero").waitFor({ state: "visible", timeout: 10000 });
    });

    await step("街・宿泊施設画面", async () => {
      await page.locator("#go-town").click();
      await page.locator(".game-topbar h1").waitFor({ state: "visible", timeout: 15000 });
      await page.locator('[data-category="宿泊施設"]').click();
      const lodging = page.locator('.place-card[data-place-category="宿泊施設"]').first();
      if (await lodging.count()) {
        await lodging.locator("[data-visit]").click();
        await page.locator(".game-topbar h1, .game-panel").first().waitFor({ state: "visible", timeout: 10000 });
        await page.locator("#place-back").click();
      } else {
        sessionReport.notes = (sessionReport.notes || []).concat("この拠点に宿泊施設なし");
      }
      await page.locator("#town-to-station").click();
      await page.locator(".station-hero").waitFor({ state: "visible", timeout: 10000 });
    });

    await step("お土産図鑑", async () => {
      await page.locator("#open-souvenir-collection").click();
      await page.locator("#souvenir-prefecture-filter").waitFor({ state: "visible", timeout: 15000 });
      if (!(await page.locator(".souvenir-card").count())) throw new Error("お土産カードがありません");
      await page.locator("#game-back").click();
      await page.locator(".station-hero").waitFor({ state: "visible", timeout: 10000 });
    });
  } finally {
    sessionReport.finishedAt = new Date().toISOString();
    sessionReport.passedSteps = sessionReport.steps.filter(item => item.status === "passed").length;
    sessionReport.failedSteps = sessionReport.steps.filter(item => item.status === "failed").length;
    await context.close().catch(() => {});
  }
}

const browser = await chromium.launch({ headless: true });
try {
  const sessions = [
    { id: "mobile-a", viewport: { width: 390, height: 844 }, startNodeId: "nagaoka-sta" },
    { id: "mobile-b", viewport: { width: 430, height: 932 }, startNodeId: "niigata-sta" },
    { id: "desktop", viewport: { width: 1365, height: 900 }, startNodeId: "nagaoka-sta" },
    { id: "airport-flight", viewport: { width: 390, height: 844 }, startNodeId: "new-chitose-airport", requiredMode: "flight" },
    { id: "sannomiya-walk-out", viewport: { width: 390, height: 844 }, startNodeId: "kobe-sta", requiredMode: "walk" },
    { id: "sannomiya-walk-back", viewport: { width: 390, height: 844 }, startNodeId: "sannomiya-bus-terminal", requiredMode: "walk" },
  ];
  for (const config of sessions) {
    try {
      await runSession(browser, config);
    } catch (error) {
      report.testErrors.push({ type: "SESSION_FATAL", session: config.id, message: error.message || String(error) });
      check("セッションを最後まで実行", false, error.message || String(error), config.id);
    }
  }
} finally {
  await browser.close();
}

report.finishedAt = new Date().toISOString();
report.summary = {
  sessions: report.sessions.length,
  passed: report.checks.filter(item => item.passed).length,
  failed: report.checks.filter(item => !item.passed).length,
  errors: report.testErrors.length,
  pageErrors: report.pageErrors.length,
  consoleErrors: report.consoleErrors.length,
  failedRequests: report.failedRequests.length,
};
fs.writeFileSync(path.join(outputDir, "browser-qa.json"), JSON.stringify(report, null, 2));
fs.writeFileSync(path.join(outputDir, "browser-qa.md"), [
  "# 旅する47 Browser QA",
  "",
  "- Started: " + report.startedAt,
  "- Finished: " + report.finishedAt,
  "- Sessions: " + report.summary.sessions,
  "- Passed: " + report.summary.passed,
  "- Failed: " + report.summary.failed,
  "- Harness errors: " + report.summary.errors,
  "",
  "## Session results",
  ...report.sessions.map(item => "- " + item.id + ": " + item.passedSteps + "/" + item.steps.length + " passed, " + item.failedSteps + " failed, recoveries " + item.recovered + "; start " + (item.initialStation || "unknown") + "; tested modes " + (item.checkedTransportModes || []).join(", ") + "; trip " + (item.transportMode || "not completed") + " to " + (item.destination || "unknown")),
  "",
  "## Checks",
  ...report.checks.map(item => "- [" + (item.passed ? "x" : " ") + "] [" + item.session + "] " + item.name + (item.details ? " — " + item.details : "")),
  "",
  "## Test errors",
  ...(report.testErrors.length ? report.testErrors.map(item => "- [" + item.type + "] [" + (item.session || "global") + "] " + (item.step || item.mode || "") + ": " + item.message) : ["- None"]),
  "",
  "## Recovery events",
  ...(report.recoveryEvents.length ? report.recoveryEvents.map(item => "- " + JSON.stringify(item)) : ["- None"]),
  "",
  "## Game JavaScript errors",
  ...(report.pageErrors.length ? report.pageErrors.map(item => "- [" + item.session + "] " + item.message) : ["- None"]),
  "",
  "## Console errors",
  ...(report.consoleErrors.length ? report.consoleErrors.map(item => "- [" + item.session + "] " + item.message) : ["- None"]),
  "",
  "## Failed requests",
  ...(report.failedRequests.length ? report.failedRequests.map(item => "- [" + item.session + "] " + item.url + ": " + item.failure) : ["- None"]),
  "",
  "## 修正・変更内容レポート",
  ...(report.repairs.length ? report.repairs.map(item => "- " + item) : ["- この実行ではゲーム本体の自動修正は行っていません。"]),
].join("\n"));

const expectedSessionCount = 6;
if (report.summary.failed > 0 || report.summary.errors > 0 || report.summary.pageErrors > 0 || report.summary.consoleErrors > 0 || report.summary.failedRequests > 0 || report.summary.sessions !== expectedSessionCount) {
  process.exitCode = 1;
}
