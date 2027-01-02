import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = name => JSON.parse(fs.readFileSync(path.join(root, "data", name), "utf8"));
const appScript = fs.readFileSync(path.join(root, "script.js"), "utf8");
const scoreAttackScript = fs.readFileSync(path.join(root, "score-attack.js"), "utf8");
const nodesData = read("transport-nodes.json");
const servicesData = read("transport-services.json");
const placesData = read("places.json");
const errors = [];
const activeNodeIds = new Set(nodesData.nodes.map(node => node.id));

// 全国交通データの共通整合性チェック。直通列車など複数路線をまたぐ便は
// routeId と全停車駅の完全一致を要求せず、停車駅ID・区間所要時間を検証する。
const knownServiceKinds = new Set(["local","rapid","new-rapid","shinkansen","limited-express","sleeper-express","bus","ferry","flight","lcc","rapid-airport","walk"]);
for (const service of servicesData.services) {
  if (!knownServiceKinds.has(service.kind)) errors.push("未対応の交通種別です: " + service.id + " / " + service.kind);
  if (!Array.isArray(service.stops) || service.stops.length < 2) {
    errors.push("停車地が2か所未満です: " + service.id);
    continue;
  }
  for (const stopId of service.stops) {
    if (!activeNodeIds.has(stopId)) errors.push("存在しない停車地IDです: " + service.id + " / " + stopId);
  }
  for (let i = 1; i < service.stops.length; i++) {
    if (service.stops[i] === service.stops[i - 1]) errors.push("連続する同一停車地があります: " + service.id);
  }
  if (service.travelMinutes !== undefined &&
      (!Number.isFinite(Number(service.travelMinutes)) || Number(service.travelMinutes) <= 0)) {
    errors.push("固定所要時間が不正です: " + service.id);
  }
  if (service.travelMinutesByLeg !== undefined) {
    if (!Array.isArray(service.travelMinutesByLeg) ||
        service.travelMinutesByLeg.length !== service.stops.length - 1 ||
        service.travelMinutesByLeg.some(value => !Number.isFinite(Number(value)) || Number(value) <= 0)) {
      errors.push("区間別所要時間と停車地数が一致しません: " + service.id);
    }
  }
  if (service.fareMultiplier !== undefined &&
      (!Number.isFinite(Number(service.fareMultiplier)) || Number(service.fareMultiplier) <= 0)) {
    errors.push("運賃倍率が不正です: " + service.id);
  }
}
for (const route of nodesData.routes) {
  if (route.speedFactor !== undefined &&
      (!Number.isFinite(Number(route.speedFactor)) || Number(route.speedFactor) <= 0)) {
    errors.push("路線の速度補正値が不正です: " + route.id);
  }
}
if (!appScript.includes('if(type==="bus")return 0.65*routeFactor;') ||
    !appScript.includes('if(type==="ferry")return 0.55*routeFactor;')) {
  errors.push("バス・船の平均速度を交通機関別に補正する処理がありません");
}
if (!appScript.includes('fare=Number.isFinite(fixedBusFare)&&fixedBusFare>0?round10(fixedBusFare):Math.max(200,round10(km*12))') ||
    !appScript.includes('baseFare=Math.max(200,round10(km*(isLocalRail?24:21)*(Number(route?.fareMultiplier)||1))') ||
    !appScript.includes('fare=longDistance?round100(4000+km*22):round100(1500+km*22)') ||
    !appScript.includes('const standardFare=round100(6000+km*21)')) {
  errors.push("交通機関別の距離運賃計算が欠落または変更されています");
}
if (appScript.includes('runs=runs.filter(run=>run.stops.some((stop,index)=>stop&&index<run.stops.length-1&&getMaxServiceStopIndex(service,index,stop.departure)>index))')) {
  errors.push("時刻表キャッシュが運休中に便を恒久除外する可能性があります");
}
if (!appScript.includes("function getWeatherFieldValue(seed,dateKey,lat,lon)")) errors.push("天候が地域ごとの独立抽選のままです");
if (!appScript.includes('scope:major?"regional":"local"')) errors.push("広域・局地の気象災害スコープが設定されていません");
if (!appScript.includes('daily.scope==="regional"')) errors.push("広域気象イベントが鉄道の影響区間に反映されていません");
if (!appScript.includes('Keep the base timetable independent from transient disruptions.')) {
  errors.push("運休・運転再開後も時刻表の基礎便データを保持する処理がありません");
}
const backgroundManifest = JSON.parse(fs.readFileSync(path.join(root, "data", "backgrounds", "manifest.json"), "utf8"));
const backgroundCoverage = JSON.parse(fs.readFileSync(path.join(root, "data", "backgrounds", "coverage.json"), "utf8"));
const manifestNodeIds = backgroundManifest.hubBackgrounds.map(item => item.nodeId);
const coverageNodeIds = backgroundCoverage.entries.map(item => item.nodeId);
if (new Set(manifestNodeIds).size !== manifestNodeIds.length) errors.push("背景マニフェストの拠点IDが重複しています");
if (new Set(coverageNodeIds).size !== coverageNodeIds.length) errors.push("背景カバレッジの拠点IDが重複しています");
for (const node of nodesData.nodes) {
  if (!manifestNodeIds.includes(node.id)) errors.push("背景マニフェストに現行拠点がありません: " + node.id);
  if (!coverageNodeIds.includes(node.id)) errors.push("背景カバレッジに現行拠点がありません: " + node.id);
}
for (const id of manifestNodeIds) if (!activeNodeIds.has(id)) errors.push("背景マニフェストに削除済み拠点が残っています: " + id);
for (const id of coverageNodeIds) if (!activeNodeIds.has(id)) errors.push("背景カバレッジに削除済み拠点が残っています: " + id);
if (manifestNodeIds.length !== nodesData.nodes.length) errors.push("背景マニフェストの登録件数が現行拠点数と一致しません");
if (coverageNodeIds.length !== nodesData.nodes.length) errors.push("背景カバレッジの登録件数が現行拠点数と一致しません");
if (backgroundManifest.coverageSummary?.total !== nodesData.nodes.length) errors.push("背景マニフェスト集計件数が現行拠点数と一致しません");
if (backgroundCoverage.summary?.total !== nodesData.nodes.length) errors.push("背景カバレッジ集計件数が現行拠点数と一致しません");

const isSkiArea = place => /スキー場/.test(String(place.name || "")) ||
  String(place.category || "") === "スキー場" || place.facilityType === "ski-resort";
const isOnsen = place => !isSkiArea(place) &&
  /温泉/.test(String(place.name || "")) && !/温泉郷|温泉街|温泉地|温泉公園/.test(String(place.name || ""));
const visibleAttractions = group => (group?.attractions || []).filter(place =>
  place.category === "観光地" &&
  !isOnsen(place) &&
  !/街並み散策/.test(String(place.name || "") + " " + String(place.category || "")) &&
  place.facilityType !== "lottery-counter"
);
const restrictedVenueEntries = placesData.places.flatMap(group =>
  (group.attractions || []).filter(place =>
    place.facilityType === "lottery-counter" || place.facilityType === "racecourse" ||
    /宝くじ売り場|競馬場見学エリア/.test(String(place.name || ""))
  )
);
if (restrictedVenueEntries.length) errors.push("年齢制限のある娯楽施設が観光地データに残っています: " + restrictedVenueEntries.length);
const streetStrolls = placesData.places.flatMap(group =>
  (group.attractions || []).filter(place =>
    /街並み散策/.test(String(place.name || "") + " " + String(place.category || ""))
  )
);
if (streetStrolls.length) errors.push("街並み散策が観光地データに残っています: " + streetStrolls.length);
const zeroAttractionHubs = nodesData.nodes.filter(node =>
  visibleAttractions(placesData.places.find(group => group.nodeId === node.id)).length === 0
);
if (zeroAttractionHubs.length) errors.push("観光地0件の拠点があります: " + zeroAttractionHubs.map(node => node.id).join(", "));
if (placesData.places.length !== nodesData.nodes.length) errors.push("交通拠点と施設データ拠点の件数が一致しません");
const placeGroupNodeIds = placesData.places.map(group => group.nodeId);
if (new Set(placeGroupNodeIds).size !== placeGroupNodeIds.length) errors.push("施設データの拠点IDが重複しています");
for (const group of placesData.places) {
  if (!activeNodeIds.has(group.nodeId)) errors.push("施設データに存在しない拠点IDがあります: " + group.nodeId);
  const ids = (group.attractions || []).map(place => place.id);
  if (new Set(ids).size !== ids.length) errors.push("同一拠点内で観光地IDが重複しています: " + group.nodeId);
  for (const place of group.attractions || []) {
    if (place.missionEligible && place.category === "観光地" && !String(place.name || "").trim()) errors.push("目的地候補の観光地名が未設定です: " + group.nodeId);
  }
}
const normalizeFacilityName = value => String(value || "").normalize("NFKC").toLowerCase()
  .replace(/[・･\s　「」『』（）()［］\[\]【】]/g, "")
  .replace(/[‐‑‒–—―ー]/g, "");
const canonicalFacilityName = value => {
  const name = normalizeFacilityName(value);
  const aliases = new Map([
    ["河口湖畔", "河口湖"],
    ["江ノ島", "江の島"],
    ["ユニバーサルスタジオジャパン", "usj"]
  ]);
  return aliases.get(name) || name;
};
for (const [category, label] of [["attractions", "観光地"], ["restaurants", "飲食店"], ["lodging", "宿泊施設"]]) {
  const registered = new Map();
  for (const group of placesData.places) {
    for (const place of group[category] || []) {
      const key = canonicalFacilityName(place.name);
      if (!key) {
        errors.push(label + "名が未設定です: " + group.nodeId);
        continue;
      }
      const previous = registered.get(key);
      if (previous) errors.push(label + "が同一拠点または全国の別拠点に重複登録されています: " +
        place.name + " (" + previous + " / " + group.nodeId + ")");
      else registered.set(key, group.nodeId);
    }
  }
}
if (!appScript.includes("return attractions.concat(souvenirShops,convenienceStores,restaurants,localFood,fallbackRestaurant,lodging,onsenLodging,fallbackLodging);")) errors.push("拠点画面で登録済み観光地を全件表示する処理がありません");
if (!appScript.includes('if(state.mode==="flag"||state.mode==="score")await placesDataReady;')) errors.push("スコアアタック開始前に観光地データの読み込み完了を待機していません");
if (appScript.includes("return souvenirShops.concat(attractions,restaurants,localFood,fallbackRestaurant,lodging,onsenLodging,fallbackLodging).slice(0,24)")) errors.push("拠点画面の表示件数制限で目的地観光地が隠れる可能性があります");
if (!appScript.includes("function isTownVisibleAttraction(place)")) errors.push("目的地として選べる観光地と街歩き画面の表示判定が共通化されていません");
if (!appScript.includes("isTownVisibleAttraction(place)&&place.missionEligible")) errors.push("フラッグモードの目的地が街歩き画面に表示される観光地に限定されていません");
if (!scoreAttackScript.includes("isTownVisibleAttraction(place)&&place.missionEligible")) errors.push("スコアアタックの目的地が街歩き画面に表示される観光地に限定されていません");
const hiddenOnsenDestinationCandidates = placesData.places.flatMap(group => (group.attractions || []).filter(place => {
  const name = String(place.name || "");
  const skiArea = /スキー場/.test(name) || String(place.category || "") === "スキー場" || place.facilityType === "ski-resort";
  return place.category === "観光地" && place.missionEligible === true && !skiArea && /温泉/.test(name) && !/温泉公園/.test(name);
}));
if (hiddenOnsenDestinationCandidates.length && (!appScript.includes("const isOnsen=!isSkiArea&&/温泉/.test(name)&&!/温泉公園/.test(name);") || !appScript.includes("return !isOnsen;"))) errors.push("街歩きで宿泊施設扱いとなる温泉を目的地候補から除外できていません");
if (!appScript.includes('const isOnsen=place=>!isSkiArea(place)&&/温泉/.test(String(place.name||""))&&!/温泉公園/.test(String(place.name||""));')) errors.push("温泉街・温泉郷を温泉宿泊候補に含める判定がありません");
if (!appScript.includes('isOnsen:isOnsenLodging')) errors.push("既存の温泉宿泊施設が温泉施設として判定されません");
if (!appScript.includes('currentMinute<6*60||currentMinute+60>18*60')) errors.push("日帰り温泉の営業時間が06:00〜18:00ではありません");
if (!appScript.includes('Math.min(200,before+20)')) errors.push("日帰り温泉の体力回復量・上限が正しくありません");
if (!appScript.includes('日帰り温泉を利用する（60分・体力+20）')) errors.push("日帰り温泉の利用項目がありません");
if (!appScript.includes('function getStaminaMax(){return Math.max(100,Number(demoGame.staminaMax)||100,Number(demoGame.stamina)||0);}')) errors.push("体力上限が拡張状態に連動していません");
if (!appScript.includes('function getFullnessMax(){return Math.max(10,Number(demoGame.fullnessMax)||10,Number(demoGame.fullness)||0);}')) errors.push("満腹度上限が拡張状態に連動していません");
if (!appScript.includes('const staminaCap=recovery.premium?200:Math.max(100,before)')) errors.push("一般宿泊と特別宿泊の体力回復上限が分離されていません");
if (!appScript.includes('const fullnessCap=recovery.premium?20:Math.max(10,fullnessBefore)')) errors.push("一般宿泊と特別宿泊の満腹度回復上限が分離されていません");
if (!appScript.includes('const mealCap=premiumMeal?20:Math.max(10,demoGame.fullness);') || !appScript.includes('if(premiumMeal)demoGame.fullnessMax=20;')) errors.push("高級料理で満腹度上限20が解放されません");
if (appScript.includes('if(isTrainServiceClosedToday(current,getTimetableServices())){renderGameFrame("タクシー"')) errors.push("タクシーに鉄道の運行時間制限が残っています");
if (!appScript.includes('demoGame.stamina=Math.min(Math.max(100,before),demoGame.stamina+option.recovery)')) errors.push("通常休憩の体力回復上限が100を超えないよう制御されていません");
if (!appScript.includes('let affectedSegments=Array.isArray(disruption.affectedSegmentKeys)?disruption.affectedSegmentKeys:[];') ||
    !appScript.includes('fallback-suspension-section') ||
    !appScript.includes('return serviceMode(service)==="rail"?maxIndex:fromIndex;') ||
    !appScript.includes('getAffectedServiceSegmentIndexes(service,affectedSegments)')) {
  errors.push("鉄道の運転見合わせが当該物理区間のみに制限されていません");
}



const passesData = read("passes.json");
const passNodeById = new Map(nodesData.nodes.map(node => [node.id, node]));
const jrEligibleKinds = new Set(["local", "rapid", "new-rapid", "rapid-airport"]);
if (!appScript.includes('function isJrPassEligibleService(service)') ||
    !appScript.includes('["local","rapid","new-rapid","rapid-airport"].includes(String(service?.kind||""))')) {
  errors.push("JRパスの対象列車種別が普通・快速系に限定されていません");
}
if (!appScript.includes('if(["rail","shinkansen"].includes(type)&&route?.operatorType==="jr")')) {
  errors.push("JRパスがJR運営路線以外にも適用される可能性があります");
}
if (!appScript.includes("function getJrPassCoverageRatio(service,company,contextNodes,fromIndex,toIndex)") ||
    !appScript.includes("route.jrCompanySegments?.[index]??route.jrCompany") ||
    !appScript.includes("coverage.includes(company)?1/coverage.length:0")) {
  errors.push("JR会社別の区間カバレッジ判定がありません");
}
const validJrCompanies = new Set(["JR北海道", "JR東日本", "JR東海", "JR西日本", "JR四国", "JR九州"]);
for (const route of nodesData.routes) {
  if (route.operatorType !== "jr") continue;
  if (!validJrCompanies.has(route.jrCompany) ||
      !Array.isArray(route.jrCompanySegments) ||
      route.jrCompanySegments.length !== route.stops.length - 1) {
    errors.push("JR路線の会社別対象区間データが不足しています: " + route.id);
    continue;
  }
  for (const segment of route.jrCompanySegments) {
    const companies = Array.isArray(segment) ? segment : [segment];
    if (!companies.length || companies.some(company => !validJrCompanies.has(company))) {
      errors.push("JR路線の区間事業者データが不正です: " + route.id);
    }
  }
}
for (const id of ["myoko-haneuma", "nihonkai-hisui", "sendai-airport-line", "ashio-railway", "enoden", "haneda-access", "chubu-airport-access", "ise-access", "wakayama-koyasan-cable"]) {
  const route = nodesData.routes.find(item => item.id === id);
  if (route?.operatorType === "jr") errors.push("JRパス対象外の私鉄・第三セクター路線がJR扱いです: " + id);
}
const setoOhashi = nodesData.routes.find(route => route.id === "seto-ohashi");
if (!Array.isArray(setoOhashi?.jrCompanySegments?.[0]) ||
    setoOhashi.jrCompanySegments[0].length !== 2) {
  errors.push("瀬戸大橋線のJR西日本・JR四国の会社別区間配分がありません");
}
if (!appScript.includes('p.purchaseNodeIds.includes(n.id)') ||
    !appScript.includes('p.purchaseNodeId===n.id') ||
    appScript.includes("const largePrefectures=") ||
    appScript.includes("const saleCompanies=")) {
  errors.push("フリーパスの販売駅が指定駅のみに制限されていません");
}
if (appScript.includes("対象区間の特急・新幹線の乗車運賃も対象")) {
  errors.push("JRパスの説明が対象列車ルールと一致していません");
}
if (!passesData.rules?.jr?.includes("普通・快速") ||
    !passesData.rules?.jr?.includes("特急") ||
    !passesData.rules?.jr?.includes("新幹線") ||
    !passesData.rules?.prefecture?.includes("第三セクター")) {
  errors.push("フリーパスの対象範囲説明が最新ルールと一致していません");
}
for (const pass of passesData.jrPasses || []) {
  for (const id of pass.purchaseNodeIds || []) {
    const node = passNodeById.get(id);
    if (!node || node.type !== "station") errors.push("JRパスの販売駅が現行の駅拠点ではありません: " + pass.company + " / " + id);
  }
  for (const days of [1, 3, 5]) {
    if (!(Number(pass.prices?.[days]) > 0)) errors.push("JRパスの料金設定が不足しています: " + pass.company + " / " + days + "日");
  }
}
if ((passesData.prefecturePasses || []).length !== 47) errors.push("都道府県ワンデーパスが47都道府県分そろっていません");
for (const pass of passesData.prefecturePasses || []) {
  const node = passNodeById.get(pass.purchaseNodeId);
  if (!node || node.type !== "station" || node.prefecture !== pass.prefecture) {
    errors.push("都道府県パスの販売駅が該当都道府県の駅ではありません: " + pass.prefecture);
  }
  if (!(Number(pass.price) > 0)) errors.push("都道府県パスの価格が不正です: " + pass.prefecture);
}

const curatedKoshinetsuDescriptionIds = [
  "attr-186udji",
  "attr-19erjqu",
  "attr-tu75sy",
  "attr-1j9vx62",
  "attr-131jeyb",
  "attr-1nxyzsf",
  "attr-ue9357",
  "attr-7xodcz",
  "attr-gpobpb",
  "attr-14d95p3",
  "attr-1nejo4h",
  "attr-ofsqkn",
  "attr-3lhdb2",
  "attr-1k2i3tr",
  "attr-qjtwcq",
  "attr-vphx1p",
  "attr-1qjieel",
  "attr-1mwxzzd",
  "attr-3tovyc",
  "attr-1c4ghb0",
  "attr-zh9bbr",
  "attr-yp0d7l",
  "attr-ro3d8z",
  "attr-1pznukh",
  "attr-1vvtao0",
  "attr-ly4fun",
  "attr-1sxtt8n",
  "attr-1kswjdd",
  "attr-11h3o1x",
  "attr-yf0duw",
  "attr-1fb213m",
  "attr-ybr5ea",
  "attr-vcs1xh",
  "attr-1p4gzvz",
  "attr-sow1b0",
  "attr-1c2tdhr",
  "attr-1iqsqhh",
  "attr-1yu5kbw",
  "attr-aqh375",
  "attr-1r50sdg",
  "attr-1j2suc",
  "attr-3jstpm",
  "attr-18lveod"
];
const genericDescriptionPattern = /地域の見どころ|現地の交通や案内に従って|周辺の観光スポット|地域を代表する観光地/;
const attractionById = new Map(placesData.places.flatMap(group => (group.attractions || []).map(place => [place.id, place])));
for (const id of curatedKoshinetsuDescriptionIds) {
  const place = attractionById.get(id);
  if (!place || !String(place.description || "").trim() || genericDescriptionPattern.test(place.description)) {
    errors.push("甲信越地域の観光説明文が未整備または汎用文です: " + id);
  }
}


const convenienceStoreGroups = placesData.places.filter(group => Array.isArray(group.convenienceStores) && group.convenienceStores.length);
const requiredConvenienceNodeIds = new Set(
  backgroundCoverage.entries
    .filter(entry => String(entry.artFamily || "").includes("urban-fabric"))
    .map(entry => entry.nodeId)
);
for (const node of nodesData.nodes) {
  if (node.type === "station" && (node.lines || []).some(line => line.includes("新幹線"))) {
    requiredConvenienceNodeIds.add(node.id);
  }
}
const convenienceStoreNodeIds = new Set(convenienceStoreGroups.map(group => group.nodeId));
for (const nodeId of requiredConvenienceNodeIds) {
  if (!convenienceStoreNodeIds.has(nodeId)) errors.push("都市景観拠点または新幹線駅に24時間コンビニがありません: " + nodeId);
}
for (const group of convenienceStoreGroups) {
  if (group.convenienceStores.length !== 1) errors.push("拠点のコンビニ登録数が1件ではありません: " + group.nodeId);
  for (const store of group.convenienceStores) {
    if (store.facilityType !== "convenience-store" || store.openingTime !== "00:00" ||
        store.closingTime !== "24:00" || store.openingHours !== "24時間営業" ||
        (store.closedWeekdays || []).length) errors.push("コンビニの24時間営業設定が不正です: " + group.nodeId);
  }
}
if (!appScript.includes('place.category==="コンビニ"||place.category==="お土産ショップ")?getPlaceOpeningStatus(place):null')) errors.push("コンビニの営業時間判定が拠点画面に反映されていません");
if (!appScript.includes('function renderConvenienceStore(place)') ||
    !appScript.includes('fullness:2}') || !appScript.includes('fullness:4}') || !appScript.includes('fullness:7}') ||
    !appScript.includes('function isPremiumMeal(place,item)') ||
    !appScript.includes('demoGame.staminaMax=200;demoGame.fullnessMax=20;')) {
  errors.push("コンビニ購入またはプレミアム施設の回復上限処理が不足しています");
}

const weekdayFields = ["closedWeekdays", "weeklyClosedDays"];


const intentionallyRemovedStations = ["大津港駅","南羽咋駅","木造駅","鰺ケ沢駅","深浦駅","岩館駅","相知駅","多久駅","船岡（宮城）駅","大草駅","肥前古賀駅","高田（長崎）駅","湯江駅","中山香駅","豊前善光寺駅","豊後荻駅","滝水駅","湯之元駅","櫛ヶ浜駅","佃駅"];
const intentionallyKeptStations = ["小海駅","下仁田駅","那須烏山駅"];
for (const name of intentionallyRemovedStations) if (nodesData.nodes.some(node => node.name === name)) errors.push("削除済み駅が残っています: " + name);
for (const name of intentionallyKeptStations) if (!nodesData.nodes.some(node => node.name === name)) errors.push("保持対象駅がありません: " + name);
const validNodeIds = new Set(nodesData.nodes.map(node => node.id));
for (const route of nodesData.routes) for (const stopId of route.stops || []) if (!validNodeIds.has(stopId)) errors.push("路線に存在しない拠点ID: " + route.id + " / " + stopId);
for (const service of servicesData.services) for (const stopId of service.stops || []) if (!validNodeIds.has(stopId)) errors.push("運行サービスに存在しない拠点ID: " + service.id + " / " + stopId);
if (!appScript.includes("const operatingDate=afterMidnightOfOvernight?new Date(arrivalDate.getTime()-86400000):arrivalDate;")) errors.push("深夜営業店の定休日判定が営業日の曜日に連動していません");
if (!appScript.includes('place.category==="飲食店"||place.category==="コンビニ"||place.category==="お土産ショップ")?getPlaceOpeningStatus(place):null')) errors.push("飲食店・土産店の営業時間判定が拠点画面に反映されていません");
if (!appScript.includes("!getMealOpeningStatus(place,item.time).available")) errors.push("食事終了時刻が閉店時刻を超えない制御がありません");
const validSeasons = new Set(["spring", "summer", "autumn", "winter"]);
for (const group of placesData.places) for (const place of group.attractions || []) {
  if (place.availableSeasons !== undefined && (!Array.isArray(place.availableSeasons) || !place.availableSeasons.length || place.availableSeasons.some(season => !validSeasons.has(season)))) errors.push("季節営業データが不正: " + place.name);
  if (place.availableMonths !== undefined && (!Array.isArray(place.availableMonths) || !place.availableMonths.length || place.availableMonths.some(month => !Number.isInteger(month) || month < 1 || month > 12))) errors.push("季節営業月データが不正: " + place.name);
  const restrictedSeason = (Array.isArray(place.availableSeasons) && place.availableSeasons.length < 4) || (Array.isArray(place.availableMonths) && place.availableMonths.length < 12);
  if (restrictedSeason && !place.seasonNote && !place.seasonalOpeningLabel) errors.push("季節営業の説明が不足: " + place.name);
}

for (const group of placesData.places) for (const place of group.attractions || []) for (const field of weekdayFields) {
  if (place[field] !== undefined && (!Array.isArray(place[field]) || place[field].some(day => !Number.isInteger(day) || day < 0 || day > 6))) errors.push("休業曜日データが不正: " + place.name + " / " + field);
}
for (const group of placesData.places) for (const collection of [group.lodging || [], group.restaurants || [], group.souvenirShops || []]) for (const place of collection) for (const field of weekdayFields) {
  if (place[field] !== undefined && (!Array.isArray(place[field]) || place[field].some(day => !Number.isInteger(day) || day < 0 || day > 6))) errors.push("休業曜日データが不正: " + place.name + " / " + field);
}
const museumPattern = /(美術館|博物館|資料館|記念館|文学館|科学館|郷土館|歴史館|展示館)/;
const outdoorPattern = /(公園|城跡|城址|遊歩道|海岸|砂浜|海水浴|展望台|山頂|滝|湖畔|高原|自然公園|岬|砂丘|湿原|渓谷|牧場|花畑|登山道|史跡|遺跡|古墳|灯台|橋|河川敷|散策路|庭園|桜|紅葉|景勝地|景観)/;
for (const group of placesData.places) {
 for (const place of group.attractions || []) {
  if (!place.openingTime || !place.closingTime || !place.openingHours) errors.push("観光施設の営業時間が未設定: " + place.name);
  if (!(place.openingTime === "00:00" && place.closingTime === "24:00") && !(place.closedWeekdays || []).length && !/(神社|神宮|寺|寺院|大社)/.test(String(place.name || ""))) errors.push("屋内観光施設の定休日が未設定: " + place.name);
  if (museumPattern.test(String(place.name || "") + " " + String(place.category || "")) && !(place.closedWeekdays || []).includes(1)) errors.push("美術館・博物館の月曜休館設定がありません: " + place.name);
  if (outdoorPattern.test(String(place.name || "")) && !museumPattern.test(String(place.name || "") + " " + String(place.category || "")) && !place.eventSchedule && !(place.openingTime === "00:00" && place.closingTime === "24:00")) errors.push("屋外施設が24時間設定ではありません: " + place.name);
 }
 for (const place of group.restaurants || []) if (!place.openingTime || !place.closingTime || !place.openingHours || !Array.isArray(place.closedWeekdays)) errors.push("飲食店の営業時間・定休日が未設定: " + place.name);
 const restaurantDays=(group.restaurants||[]).flatMap(place=>(place.closedWeekdays||[]).map(day=>({name:place.name,day})));
 const restaurantDayCounts=new Map();
 for(const entry of restaurantDays){restaurantDayCounts.set(entry.day,(restaurantDayCounts.get(entry.day)||0)+1);}
 if((group.restaurants||[]).length>1&&[...restaurantDayCounts.values()].some(count=>count>1)&& (group.restaurants||[]).length<=7) errors.push("複数飲食店の定休日が重複しています: "+group.nodeId);
 if((group.restaurants||[]).length>1&&Array.from({length:7},(_,day)=>day).some(day=>(group.restaurants||[]).every(place=>(place.closedWeekdays||[]).includes(day)))) errors.push("同一拠点で全飲食店が休業する曜日があります: "+group.nodeId);
}

const unique = (values, label) => {
  const seen = new Set();
  for (const value of values) {
    if (!value || seen.has(value)) errors.push(label + " が重複または未設定: " + String(value));
    seen.add(value);
  }
};
const nodeIds = new Set(nodesData.nodes.map(node => node.id));
const routeMap = new Map(nodesData.routes.map(route => [route.id, route]));
const nodeMap = new Map(nodesData.nodes.map(node => [node.id, node]));
const routeServices = new Map();
for (const service of servicesData.services) {
  if (!routeServices.has(service.routeId)) routeServices.set(service.routeId, []);
  routeServices.get(service.routeId).push(service);
}
for (const route of nodesData.routes) {
  const related = routeServices.get(route.id) || [];
  const directions = new Set(related.map(service => service.direction));
  if (!related.length) errors.push("運行サービスのない路線があります: " + route.id);
  if (!([...directions].some(direction => ["out", "down"].includes(direction)) &&
        [...directions].some(direction => ["back", "up"].includes(direction)))) {
    errors.push("上下方向の運行サービスがそろっていません: " + route.id);
  }
}
const shinkansenServices = servicesData.services.filter(service => service.kind === "shinkansen");
const validShinkansenTiers = new Set(["fast", "semi-fast", "all-stop", "short-turn"]);
for (const service of shinkansenServices) {
  if (!validShinkansenTiers.has(service.shinkansenType)) errors.push("新幹線の速達区分が未設定または不正: " + service.id);
}
for (const token of ['tier==="fast"?1.3', 'tier==="semi-fast"?1.1', 'tier==="all-stop"||tier==="short-turn"', 'service.kind==="new-rapid"', '["rapid","rapid-airport"].includes(service.kind)']) {
  if (!appScript.includes(token)) errors.push("列車種別の料金・速度区分が実装されていません: " + token);
}


unique(nodesData.nodes.map(node => node.id), "交通拠点ID");
unique(nodesData.routes.map(route => route.id), "路線ID");
unique(servicesData.services.map(service => service.id), "運行サービスID");

if (nodesData.nodes.length > 600) errors.push("交通拠点数が上限600を超過: " + nodesData.nodes.length);

for (const node of nodesData.nodes) {
  if (!Number.isFinite(node.lat) || !Number.isFinite(node.lon)) {
    errors.push("座標が不正: " + node.id);
  }
}
for (const route of nodesData.routes) {
  for (const stopId of route.stops || []) {
    if (!nodeIds.has(stopId)) errors.push("路線の未登録拠点: " + route.id + " / " + stopId);
  }
}
for (const service of servicesData.services) {
  if (!routeMap.has(service.routeId)) errors.push("路線未登録: " + service.id + " / " + service.routeId);
  if (!Array.isArray(service.stops) || service.stops.length < 2) {
    errors.push("停車拠点不足: " + service.id);
    continue;
  }
  for (const stopId of service.stops) {
    if (!nodeIds.has(stopId)) errors.push("運行サービスの未登録拠点: " + service.id + " / " + stopId);
  }
}

// Route direction is checked only when a service is a monotonic subsequence of its
// route and both directions have a clear, opposing majority. Circular and through
// services that intentionally extend beyond a simplified route are excluded.
const trendByService = new Map();
const routeDirectionStats = new Map();
for (const service of servicesData.services) {
  const route = routeMap.get(service.routeId);
  if (!route || !Array.isArray(service.stops)) continue;
  const indexes = service.stops.map(id => route.stops.indexOf(id));
  if (indexes.some(index => index < 0)) continue;
  const deltas = indexes.slice(1).map((index, i) => index - indexes[i]).filter(delta => delta !== 0);
  const trend = deltas.length && deltas.every(delta => delta > 0)
    ? "increasing"
    : deltas.length && deltas.every(delta => delta < 0)
      ? "decreasing"
      : "mixed";
  if (trend === "mixed") continue;
  const direction = ["out", "down"].includes(service.direction)
    ? "out"
    : ["back", "up"].includes(service.direction)
      ? "back"
      : null;
  if (!direction) continue;
  trendByService.set(service.id, trend);
  if (!routeDirectionStats.has(service.routeId)) {
    routeDirectionStats.set(service.routeId, {
      out: { increasing: 0, decreasing: 0 },
      back: { increasing: 0, decreasing: 0 }
    });
  }
  routeDirectionStats.get(service.routeId)[direction][trend]++;
}
for (const [routeId, stats] of routeDirectionStats) {
  const outTotal = stats.out.increasing + stats.out.decreasing;
  const backTotal = stats.back.increasing + stats.back.decreasing;
  if (!outTotal || !backTotal) continue;
  const outTrend = stats.out.increasing >= stats.out.decreasing ? "increasing" : "decreasing";
  const backTrend = stats.back.increasing >= stats.back.decreasing ? "increasing" : "decreasing";
  const outConfidence = Math.max(stats.out.increasing, stats.out.decreasing) / outTotal;
  const backConfidence = Math.max(stats.back.increasing, stats.back.decreasing) / backTotal;
  const opposite = outTrend !== backTrend;
  if (!opposite || outConfidence < 0.6 || backConfidence < 0.6) continue;
  for (const service of servicesData.services.filter(item => item.routeId === routeId)) {
    const trend = trendByService.get(service.id);
    if (!trend) continue;
    const direction = ["out", "down"].includes(service.direction) ? "out" : "back";
    const expected = direction === "out" ? outTrend : backTrend;
    if (trend !== expected) {
      errors.push("路線方向と運行方向が不一致: " + service.id + " / " + service.name);
    }
  }
}

unique(placesData.places.map(group => group.nodeId), "施設データ拠点ID");

for (const group of placesData.places) {
  const maizuruRoute = routeMap.get("fukuchiyama-maizuru-line");
const maizuruOut = servicesData.services.find(service => service.id === "fukuchiyama-maizuru-out");
const maizuruBack = servicesData.services.find(service => service.id === "fukuchiyama-maizuru-back");
if (!nodeIds.has("ayabe-sta")) errors.push("舞鶴線の綾部駅がありません");
if (!placesData.places.some(group => group.nodeId === "ayabe-sta" && (group.attractions || []).some(place => place.id === "attr-ayabe-gunze-square"))) errors.push("綾部駅の観光地登録がありません");
if (maizuruRoute?.stops?.join("|") !== "rail-1161514|ayabe-sta|nishi-maizuru-sta|higashi-maizuru-sta") errors.push("舞鶴線の駅順が不正です");
for (const service of [maizuruOut, maizuruBack]) {
  if (!service || service.kind !== "local" || service.mode !== "rail" || service.stops.some(id => !maizuruRoute.stops.includes(id))) errors.push("舞鶴線の列車設定が不正です");
}
if (nodesData.routes.find(route => route.id === "miyazu-line-game")?.operatorType !== "third-sector") errors.push("京都丹後鉄道の事業者区分が不正です");

const attractionCount = (group.attractions || []).filter(item => item.category === "観光地").length;
  if (attractionCount > 3) errors.push("観光地が拠点上限3件を超過: " + group.nodeId + " / " + attractionCount);
  if ((group.lodging || []).length > 2) errors.push("宿泊施設が拠点上限2件を超過: " + group.nodeId + " / " + group.lodging.length);
  if ((group.restaurants || []).length > 3) errors.push("飲食店が拠点上限3件を超過: " + group.nodeId + " / " + group.restaurants.length);
  const cuisines = (group.restaurants || []).map(item => String(item.cuisine || "").trim()).filter(Boolean);
  if (new Set(cuisines).size !== cuisines.length) errors.push("飲食店ジャンルが拠点内で重複: " + group.nodeId + " / " + cuisines.join(", "));
}

const attractionIds = [];
for (const group of placesData.places) {
  const hub = nodeMap.get(group.nodeId);
  if (!hub) {
    errors.push("施設データの拠点未登録: " + group.nodeId);
    continue;
  }
  for (const attraction of group.attractions || []) {
    attractionIds.push(attraction.id);
    // A station-based attraction should name the station represented by its own hub.
    // Parenthetical disambiguators such as 観音寺（香川） are normalized.
    const accessStation = String(attraction.access || "").match(/^(.+?駅)から/);
    if (hub.type === "station" && accessStation) {
      const normalize = value => String(value).replace(/（[^）]*）/g, "").replaceAll(" ", "");
      if (normalize(accessStation[1]) !== normalize(hub.name)) {
        errors.push("観光地のアクセス駅と登録拠点が不一致: " + attraction.name + " / " + hub.name + " / " + accessStation[1]);
      }
    }
  }
}
unique(attractionIds, "観光・体験ID");

const busServices = servicesData.services.filter(service => service.kind === "bus");
for (const service of busServices) {
  if (!Number.isInteger(service.startMinute) || !Number.isInteger(service.endMinute) ||
      service.startMinute < 0 || service.startMinute >= service.endMinute || service.endMinute > 1439) {
    errors.push("バスの始発・最終時刻が未設定または不正: " + service.id);
  }
}
for (const routeId of ["ainokaze-toyama", "oito"]) {
  for (const direction of ["out", "back"]) {
    const schedule = servicesData.routeSchedules[routeId + "_" + direction];
    if (!Array.isArray(schedule?.sections) || !schedule.sections.length) errors.push("区間別運行間隔が未設定: " + routeId + "_" + direction);
    else for (const section of schedule.sections) {
      if (!Number.isFinite(section.baseIntervalMinutes) || section.baseIntervalMinutes <= 0 ||
          !nodesData.nodes.some(node => node.id === section.from) || !nodesData.nodes.some(node => node.id === section.to)) {
        errors.push("区間運行間隔が不正: " + routeId + " / " + section.from + "-" + section.to);
      }
    }
  }
}
for (const id of ["oito-matsumoto-shinano-omachi-out", "oito-shinano-omachi-matsumoto-back"]) {
  const service = servicesData.services.find(item => item.id === id);
  if (!service || service.intervalMinutes !== 60 || !service.stops.includes("shinano-omachi-sta") ||
      (id.endsWith("-out") && (service.startMinute !== 356 || service.endMinute !== 1387)) ||
      (id.endsWith("-back") && (service.startMinute !== 330 || service.endMinute !== 1313))) errors.push("大糸線の信濃大町行短区間列車・始終発時刻が不正: " + id);
}
for (const id of ["ainokaze-takaoka-toyama", "ainokaze-toyama-uozu", "ainokaze-uozu-toyama", "ainokaze-toyama-takaoka", "ainokaze-uozu-itoigawa", "ainokaze-itoigawa-uozu"]) {
  const service = servicesData.services.find(item => item.id === id);
  if (!service || service.intervalMinutes !== (id.includes("takaoka-toyama") || id.includes("toyama-uozu") || id.includes("uozu-toyama") || id.includes("toyama-takaoka") ? 30 : 60)) {
    errors.push("あいの風とやま鉄道の区間列車がありません: " + id);
  }
}
for (const id of ["oito-west-out-local", "oito-west-back-local"]) {
  const service = servicesData.services.find(item => item.id === id);
  if (!service || service.intervalMinutes !== 120) errors.push("大糸線の南小谷〜糸魚川区間の運行間隔が不正: " + id);
}
const serviceStopIds = new Set(servicesData.services.flatMap(service => service.stops || []));

const koboroNode = nodeMap.get("koboro-sta");
const muroranRoute = routeMap.get("hokkaido-muroran");
if (!koboroNode || koboroNode.name !== "小幌駅" || koboroNode.prefecture !== "北海道" || koboroNode.city !== "豊浦町") errors.push("小幌駅の交通拠点登録が不正です");
if (!muroranRoute || muroranRoute.stops.indexOf("koboro-sta") !== muroranRoute.stops.indexOf("oshimambe-sta") + 1) errors.push("小幌駅が室蘭本線の長万部〜登別間にありません");
for (const id of ["hokkaido-muroran-out-local", "hokkaido-muroran-back-local"]) {
  const service = servicesData.services.find(item => item.id === id);
  if (!service || !(service.stops || []).includes("koboro-sta")) errors.push("小幌駅を通る室蘭本線普通列車がありません: " + id);
  if (service && id.endsWith("out-local") && service.stops.indexOf("koboro-sta") !== service.stops.indexOf("oshimambe-sta") + 1) errors.push("長万部方面からの小幌駅の停車順が不正です");
  if (service && id.endsWith("back-local") && service.stops.indexOf("koboro-sta") !== service.stops.indexOf("noboribetsu-sta") + 1) errors.push("登別方面からの小幌駅の停車順が不正です");
}
const sotaroNode = nodeMap.get("rail-1190706");
if (!sotaroNode || sotaroNode.name !== "宗太郎駅" || sotaroNode.type !== "station") {
  errors.push("秘境駅ミッション候補の宗太郎駅が交通拠点データから欠落しています");
}

for (const node of nodesData.nodes) {
  if (!serviceStopIds.has(node.id)) errors.push("運行サービスに接続されていない拠点: " + node.id + " / " + node.name);
}
const imabariWestbound = servicesData.services.find(item => item.id === "yosan-line-west-short-back");
const imabariEastbound = servicesData.services.find(item => item.id === "yosan-line-west-short-out");
if (!imabariWestbound || imabariWestbound.direction !== "out" ||
    imabariWestbound.stops[imabariWestbound.stops.indexOf("imabari-sta") + 1] !== "matsuyama-sta") {
  errors.push("今治駅の松山方面列車の方向設定が不正です");
}
if (!imabariEastbound || imabariEastbound.direction !== "back" ||
    imabariEastbound.stops[imabariEastbound.stops.indexOf("imabari-sta") + 1] !== "rail-1180633") {
  errors.push("今治駅の伊予西条方面列車の方向設定が不正です");
}

const iidaRoute = routeMap.get("iida-line");
if (!iidaRoute || iidaRoute.stops.at(-1) !== "okaya-sta") {
  errors.push("飯田線の路線終端に岡谷駅がありません");
}
const iidaNorthbound = servicesData.services.some(service =>
  service.routeId === "iida-line" && service.direction === "out" &&
  service.stops.includes("iida-sta") && service.stops.indexOf("iida-sta") < service.stops.length - 1 &&
  service.stops.slice(service.stops.indexOf("iida-sta") + 1).includes("komagane-sta")
);
const iidaSouthbound = servicesData.services.some(service =>
  service.routeId === "iida-line" && service.direction === "back" &&
  service.stops.includes("iida-sta") && service.stops.indexOf("iida-sta") < service.stops.length - 1 &&
  service.stops.slice(service.stops.indexOf("iida-sta") + 1).includes("tenryukyo-sta")
);
if (!iidaNorthbound || !iidaSouthbound) errors.push("飯田駅の岡谷方面・豊橋方面の普通列車が両方向そろっていません");
if (JSON.stringify(iidaRoute?.directionLabels) !== JSON.stringify({ out: "下り", back: "上り" })) errors.push("飯田線の方向表示がJRの実際の方向と一致していません");
// The route-specific labels are already asserted above using the current JR direction mapping.
if (!appScript.includes("function getRouteDirectionLabel") || !appScript.includes("getServiceDirectionLabel(first.service)")) errors.push("路線別の上り・下り表示設定が乗車画面に反映されていません");

const hohiOut = servicesData.services.some(service => service.routeId === "hohi-line" && service.direction === "out" && service.stops.indexOf("aso-sta") >= 0 && service.stops.indexOf("rail-1192329") > service.stops.indexOf("aso-sta"));
const hohiBack = servicesData.services.some(service => service.routeId === "hohi-line" && service.direction === "back" && service.stops.indexOf("rail-1192329") >= 0 && service.stops.indexOf("aso-sta") > service.stops.indexOf("rail-1192329"));
if (!hohiOut || !hohiBack) errors.push("豊肥本線の阿蘇〜三重町間に上下列車がそろっていません");

for (const id of ["nagasaki-line-out-local-pref-1", "nagasaki-line-back-local-pref-2", "nagasaki-line-out-local-pref-1-mirror", "nagasaki-line-back-local-pref-2-mirror"]) {
  const service = servicesData.services.find(item => item.id === id);
  if (!service?.stops?.includes("rail-1190512") || !service.stops.includes("rail-1190516")) errors.push("長崎本線の江北〜肥前浜間の停車駅が不足しています: " + id);
}
const convenienceSection = appScript.slice(appScript.indexOf("function renderConvenienceStore"), appScript.indexOf("function renderMealScreen"));
if (!convenienceSection.includes("Math.max(10,demoGame.fullness)") || convenienceSection.includes("Math.min(getFullnessMax(),before+item.fullness)")) errors.push("コンビニの通常回復が拡張済み満腹度上限を使っています");
for (const id of ["limited-thunderbird-down", "limited-thunderbird-up"]) {
  const service = servicesData.services.find(item => item.id === id);
  const route = service && routeMap.get(service.routeId);
  if (!service || service.routeId !== "jr-kosei-tokaido-sanyo" || !route || !service.stops.every(stopId => route.stops.includes(stopId))) {
    errors.push("サンダーバードの路線参照が不正: " + id);
  }
}

// Airport network policy: local airports connect to their nearest regional hub
// plus the appropriate Tokyo/Kansai gateway. Kushiro and Kagoshima retain both
// long-distance gateways as explicit exceptions.
const expectedAirportPartners = {
  "niigata-airport": ["sendai-airport", "kansai-airport"],
  "kushiro-airport": ["new-chitose-airport", "haneda-airport", "kansai-airport"],
  "aomori-airport": ["new-chitose-airport", "kansai-airport"],
  "komatsu-airport": ["chubu-airport", "haneda-airport"],
  "yonago-airport": ["hiroshima-airport", "haneda-airport"],
  "kochi-airport": ["hiroshima-airport", "haneda-airport"],
  "kagoshima-airport": ["fukuoka-airport", "haneda-airport", "kansai-airport"]
};
const airportFlightRoutes = nodesData.routes.filter(route => route.type === "flight");
for (const [airportId, expectedPartners] of Object.entries(expectedAirportPartners)) {
  const actualPartners = airportFlightRoutes
    .filter(route => (route.stops || []).includes(airportId))
    .map(route => route.stops.find(stopId => stopId !== airportId))
    .sort();
  if (JSON.stringify(actualPartners) !== JSON.stringify([...expectedPartners].sort())) {
    errors.push("地方空港の航空路線構成が不正: " + airportId + " / " + actualPartners.join(","));
  }
}
const chinaShikokuAirports = nodesData.nodes.filter(node =>
  node.type === "airport" && ["中国", "四国"].includes(node.region)
).map(node => node.id).sort();
if (JSON.stringify(chinaShikokuAirports) !== JSON.stringify(["hiroshima-airport", "kochi-airport", "yonago-airport"].sort())) {
  errors.push("中国・四国地方の空港構成が不正です");
}
if (nodesData.routes.some(route => route.type === "flight" && route.stops.includes("narita-airport") && route.stops.includes("haneda-airport"))) {
  errors.push("羽田空港と成田空港の間に不要な直行便があります");
}
if (nodesData.nodes.some(node => node.id === "matsuyama-airport" || /松山空港/.test(node.name))) {
  errors.push("削除対象の松山空港が残っています");
}
const kochiAirportBus = servicesData.services.filter(service => service.routeId === "kochi-airport-bus");
if (kochiAirportBus.length !== 2 ||
    !kochiAirportBus.some(service => service.direction === "out" && service.stops.join(",") === "kochi-sta,kochi-airport" && service.travelMinutes === 25 && service.fixedFare === 1000 && service.startMinute === 375 && service.endMinute === 1080) ||
    !kochiAirportBus.some(service => service.direction === "back" && service.stops.join(",") === "kochi-airport,kochi-sta" && service.travelMinutes === 25 && service.fixedFare === 1000 && service.startMinute === 480 && service.endMinute === 1175)) {
  errors.push("高知駅〜高知龍馬空港の往復バスが不正です");
}
const towadaAccess = placesData.places.find(group => group.nodeId === "shichinohe-towada-sta");
if (!towadaAccess || !(towadaAccess.attractions || []).some(place => place.id === "attr-shichinohe-towada-oirase")) {
  errors.push("七戸十和田駅の十和田湖・奥入瀬観光アクセスがありません");
}

const expectedHubs = {
  "別府温泉": "beppu-sta",
  "鳴門の渦潮": "naruto-sta",
  "酸ヶ湯温泉": "aomori-sta",
  "東京タワー": "hamamatsucho-sta",
  "東京スカイツリー": "asakusa-sta",
  "熊野速玉大社": "rail-1151041",
  "厚岸味覚ターミナル・コンキリエ": "akkeshi-sta",
  "米沢城址・上杉神社": "yonezawa-sta",
  "志波彦神社・鹽竈神社": "shiogama-sta",
  "荒船風穴": "shimonita-sta",
  "我孫子市鳥の博物館・手賀沼": "abiko-sta",
  "那智の滝・熊野那智大社": "rail-1163907",
  "マイントピア別子・別子銅山": "rail-1180631",
  "高野山・金剛峯寺": "rail-3200742",
  "メッツァビレッジ・宮沢湖": "hanno-sta",
  "あつみ温泉街・温海川": "rail-1121425",
  "燕三条地場産センター": "tsubamesanjo-sta",
  "沼津港・港周辺散策": "rail-1150104"
};
for (const [name, expectedNodeId] of Object.entries(expectedHubs)) {
  const matches = placesData.places.flatMap(group =>
    (group.attractions || []).filter(item => item.name === name).map(item => group.nodeId)
  );
  if (matches.length !== 1 || matches[0] !== expectedNodeId) {
    errors.push("観光地の登録先が不正: " + name + " / expected=" + expectedNodeId + " / actual=" + matches.join(","));
  }
}
const duplicateHoryuji = placesData.places.some(group =>
  (group.attractions || []).some(item => item.name === "法隆寺地域の仏教建造物")
);
if (duplicateHoryuji) errors.push("重複していた法隆寺地域の観光地データが残っています");

// Ainokaze-toyama station order and local-train headway regression checks.
const ainokazeRoute = routeMap.get("ainokaze-toyama");
const expectedAinokazeRoute = [
  "kurikara-sta", "takaoka-sta", "toyama-sta",
  "rail-9942514", "rail-9942516", "rail-9942520", "itoigawa-sta"
];
if (!ainokazeRoute || JSON.stringify(ainokazeRoute.stops) !== JSON.stringify(expectedAinokazeRoute)) {
  errors.push("あいの風とやま鉄道の富山〜糸魚川間の駅順が不正です");
}
const ainokazeExpectedServices = {
  "ainokaze-toyama-out-local": expectedAinokazeRoute,
  "ainokaze-toyama-back-local": [...expectedAinokazeRoute].reverse(),
  "ainokaze-uozu-itoigawa": ["rail-9942516", "rail-9942520", "itoigawa-sta"],
  "ainokaze-itoigawa-uozu": ["itoigawa-sta", "rail-9942520", "rail-9942516"]
};
for (const [serviceId, expectedStops] of Object.entries(ainokazeExpectedServices)) {
  const service = servicesData.services.find(item => item.id === serviceId);
  if (!service || JSON.stringify(service.stops) !== JSON.stringify(expectedStops)) {
    errors.push("あいの風とやま鉄道の停車駅順が不正: " + serviceId);
  }
}
const excessiveLocalHeadways = servicesData.services.filter(service =>
  service.kind === "local" && !Array.isArray(service.departureTimes) && Number(service.intervalMinutes) > 120
);
if (excessiveLocalHeadways.length) {
  errors.push("普通列車に120分を超える運行間隔があります: " +
    excessiveLocalHeadways.map(service => service.id + "(" + service.intervalMinutes + "分)").join(", "));
}


const sagaTakeoRoute = routeMap.get("nagasaki-sasebo-direct");
const expectedSagaTakeoStops = [
  "tosu-sta", "shin-tosu-sta", "rail-1190504",
  "saga-sta", "rail-1190512", "takeo-onsen-sta"
];
if (!sagaTakeoRoute || JSON.stringify(sagaTakeoRoute.stops) !== JSON.stringify(expectedSagaTakeoStops)) {
  errors.push("佐賀駅〜武雄温泉駅の長崎本線・佐世保線連絡経路が不正です");
}
for (const [serviceId, expectedStops] of Object.entries({
  "nagasaki-local-down": expectedSagaTakeoStops,
  "nagasaki-local-up": [...expectedSagaTakeoStops].reverse()
})) {
  const service = servicesData.services.find(item => item.id === serviceId);
  if (!service || service.routeId !== "nagasaki-sasebo-direct" ||
      JSON.stringify(service.stops) !== JSON.stringify(expectedStops)) {
    errors.push("佐賀〜武雄温泉の直通普通列車が不正です: " + serviceId);
  }
}
const kohokuStation = nodesData.nodes.find(node => node.id === "rail-1190512");
if (!kohokuStation || !(kohokuStation.lines || []).includes("佐世保線")) {
  errors.push("江北駅の佐世保線接続表記が不正です");
}


for (const required of [
  "function getRailPhysicalPathForService",
  "function getAffectedServiceSegmentIndexes",
  "function getTransportSeatOptions",
  "function getTransportFatigueBase",
  "function renderStationScreen(){",
  "travel.fatigueMultiplier",
  'id:"green"',
  'id:"suite"',
  'id:"business"',
  'id:"first"'
]) {
  if (!appScript.includes(required)) errors.push("交通・座席機能の実装が不足しています: " + required);
}

const namerikawaNode = nodesData.nodes.find(node => node.id === "rail-9942514" && node.name === "滑川駅");
const ainokazeRouteForNamerikawa = nodesData.routes.find(route => route.id === "ainokaze-toyama");
const namerikawaPlace = placesData.places.find(group => group.nodeId === "rail-9942514");
if (!namerikawaNode || !namerikawaNode.lines?.includes("あいの風とやま鉄道")) errors.push("滑川駅の交通拠点・路線登録がありません");
if (!ainokazeRouteForNamerikawa || ainokazeRouteForNamerikawa.stops.indexOf("rail-9942514") !== ainokazeRouteForNamerikawa.stops.indexOf("toyama-sta") + 1 || ainokazeRouteForNamerikawa.stops.indexOf("rail-9942516") !== ainokazeRouteForNamerikawa.stops.indexOf("rail-9942514") + 1) errors.push("あいの風とやま鉄道線の富山〜滑川〜魚津の駅順が不正です");
if (!namerikawaPlace) errors.push("滑川駅の観光・施設データがありません");
for (const service of servicesData.services.filter(item => item.routeId === "ainokaze-toyama" && item.stops.includes("toyama-sta") && item.stops.includes("rail-9942516"))) {
  const toyamaIndex = service.stops.indexOf("toyama-sta");
  const uozuIndex = service.stops.indexOf("rail-9942516");
  const namerikawaIndex = service.stops.indexOf("rail-9942514");
  if (namerikawaIndex < 0 || !(toyamaIndex < namerikawaIndex && namerikawaIndex < uozuIndex) && !(uozuIndex < namerikawaIndex && namerikawaIndex < toyamaIndex)) {
    errors.push("滑川駅が停車駅に含まれていません: " + service.id);
  }
}

const layoutCss = fs.readFileSync(path.join(root, "style.css"), "utf8");
const appHtml = fs.readFileSync(path.join(root, "index.html"), "utf8");
for (const [label, condition] of [
  ["横方向の画面はみ出し対策", /html,body\s*\{[^}]*overflow-x:hidden/s.test(layoutCss)],
  ["ピンチズームのアクセシビリティ維持", /touch-action:pan-x pan-y pinch-zoom/.test(layoutCss)],
  ["ボタンのダブルタップ拡大抑制", /button,a,\[role="button"\]\s*\{[^}]*touch-action:manipulation/s.test(layoutCss)],
  ["入力欄の自動ズーム抑制", /input,select,textarea\s*\{[^}]*font-size:16px/s.test(layoutCss)],
  ["狭い画面向けレイアウト", /@media\(max-width:380px\)/.test(layoutCss)],
  ["表示バージョン1.8.8", /id="app-version">v1.8.9/.test(appHtml)]
]) {
  if (!condition) errors.push("画面レイアウト回帰チェックに失敗: " + label);
}


const kiseiServices = servicesData.services.filter(service => service.routeId === "mie-kisei-line" && service.kind === "local");
const byServiceId = id => servicesData.services.find(service => service.id === id);
const expectedKisei = [
  ["mie-kisei-line-out-local", ["rail-1150818","tsu-sta","rail-1151008","rail-1151021","rail-1151025","rail-1151034","rail-1151041"], ["06:08","15:14","17:58"]],
  ["mie-kisei-line-back-local", ["rail-1151041","rail-1151034","rail-1151025","rail-1151021","rail-1151008","tsu-sta","rail-1150818"], ["15:31"]],
  ["wakayama-kisei-line-out-local", ["wakayama-sta","rail-1163938","rail-1163929"], null],
  ["wakayama-kisei-line-back-local", ["rail-1163929","rail-1163938","wakayama-sta"], null],
  ["wakayama-kisei-tanabe-shingu-out-local", ["rail-1163929","rail-1163926","rail-1163907","rail-1151041"], ["06:24","07:51","10:45","13:42","16:51","19:08","20:35"]],
  ["wakayama-kisei-shingu-tanabe-back-local", ["rail-1151041","rail-1163907","rail-1163926","rail-1163929"], ["06:46","09:42","11:44","12:57","15:50","17:09","19:03"]]
];
for (const [id, expectedStops, expectedDepartures] of expectedKisei) {
  const service = byServiceId(id);
  if (!service) { errors.push("紀勢本線の普通列車サービスがありません: " + id); continue; }
  if (JSON.stringify(service.stops) !== JSON.stringify(expectedStops)) errors.push("紀勢本線の普通列車の停車順が不正です: " + id);
  if (expectedDepartures && JSON.stringify(service.departureTimes) !== JSON.stringify(expectedDepartures)) errors.push("紀勢本線の普通列車の発車時刻が不正です: " + id);
}
for (const id of ["mie-kisei-line-short-out","mie-kisei-line-short-out-mirror","wakayama-kisei-line-short-out","wakayama-kisei-line-short-out-mirror"]) {
  if (byServiceId(id)) errors.push("紀勢本線の重複する短区間普通列車が残っています: " + id);
}
if (!kiseiServices.some(service => service.stops?.includes("rail-1163929") && service.stops?.includes("wakayama-sta"))) errors.push("紀伊田辺駅と和歌山駅の普通列車接続がありません");
if (!kiseiServices.some(service => service.stops?.[0] === "rail-1163929" && service.stops?.at(-1) === "rail-1151041")) errors.push("紀伊田辺駅から新宮駅への普通列車接続がありません");


const staminaLogic = appScript.slice(appScript.indexOf("const previousStaminaLoad="), appScript.indexOf("const staminaLoss=Math.floor(staminaLoad)", appScript.indexOf("const previousStaminaLoad=")));
if (!staminaLogic.includes("newStaminaLoad*(1+0.5*emptyHungerRatio)")) errors.push("満腹度0の体力消耗1.5倍計算がありません");
if (!staminaLogic.includes("progressUntilEmpty")) errors.push("満腹度が途中で0になった場合の体力消耗割合計算がありません");
if (!staminaLogic.includes("fullnessBefore<=0")) errors.push("開始時点で満腹度0の場合の体力消耗計算がありません");

const attractionCount = placesData.places.reduce((sum, group) => sum + (group.attractions || []).length, 0);
console.log("全国データ整合性チェック:");
console.log("- 交通拠点: " + nodesData.nodes.length);
console.log("- 路線: " + nodesData.routes.length);
console.log("- 運行サービス: " + servicesData.services.length);
console.log("- 施設登録拠点: " + placesData.places.length);
console.log("- 観光・体験スポット: " + attractionCount);
console.log("- 観光地0件の拠点: " + zeroAttractionHubs.length);
console.log("- 季節営業スポット: " + placesData.places.flatMap(group => group.attractions || []).filter(place => place.availableMonths || place.availableSeasons?.length < 4 || place.seasonalOpeningLabel).length);
console.log("- 施設上限・飲食店ジャンル重複チェック: 拠点ごとに検査");
console.log("- 秘境駅候補（宗太郎駅・小幌駅）: " + (sotaroNode && koboroNode ? "保持" : "要確認"));
console.log("- 小幌駅の施設データ拠点: " + (placesData.places.some(group => group.nodeId === "koboro-sta") ? "登録" : "未登録"));
console.log("- 街並み散策データ: " + streetStrolls.length);
console.log("- 方向検査対象: " + trendByService.size + " サービス");

const onsenGroups = placesData.places.filter(group => (group.attractions || []).some(place => /温泉/.test(String(place.name || ""))));
for (const group of onsenGroups) {
  if (!(group.lodging || []).some(item => ["旅館", "温泉地", "温泉旅館"].includes(item.lodgingType))) {
    errors.push("温泉地に温泉旅館・旅館の宿泊施設がありません: " + group.nodeId);
  }
}
const sannomiyaWalkRoute = nodesData.routes.find(route => route.id === "sannomiya-terminal-walk");
const sannomiyaWalkServices = servicesData.services.filter(service => service.routeId === "sannomiya-terminal-walk");
if (!sannomiyaWalkRoute || sannomiyaWalkRoute.type !== "walk" ||
    JSON.stringify(sannomiyaWalkRoute.stops) !== JSON.stringify(["kobe-sta", "sannomiya-bus-terminal"])) {
  errors.push("三宮駅と神戸三宮バスターミナルの既存徒歩連絡路線が不正です");
}
if (sannomiyaWalkServices.length !== 2 ||
    !sannomiyaWalkServices.some(service => service.direction === "out" && service.stops?.[0] === "kobe-sta" && service.stops?.[1] === "sannomiya-bus-terminal") ||
    !sannomiyaWalkServices.some(service => service.direction === "back" && service.stops?.[0] === "sannomiya-bus-terminal" && service.stops?.[1] === "kobe-sta") ||
    sannomiyaWalkServices.some(service => service.mode !== "walk" || Number(service.travelMinutes) !== 5)) {
  errors.push("三宮の徒歩連絡サービスは往復各1件・所要5分である必要があります");
}
if (nodesData.routes.filter(route => route.type === "walk").some(route => route.id !== "sannomiya-terminal-walk")) {
  errors.push("三宮以外に一般徒歩移動として扱われる路線が追加されています");
}
if (!appScript.includes('fare=0;baseFare=0;fareItems=[{label:"徒歩連絡",amount:0}];')) errors.push("徒歩連絡が無料で処理されていません");
if (appScript.includes('新快速料金') || appScript.includes('快速料金')) errors.push("快速・新快速に追加料金が残っています");
if (!appScript.includes('count:5,reward:10000},{count:10,reward:25000},{count:20,reward:60000},{count:30,reward:120000},{count:47,reward:250000')) errors.push("都道府県スタンプ報酬が更新されていません");
if (!appScript.includes('THEME_STAMP_MILESTONES=[{count:3,reward:5000},{count:5,reward:15000},{count:8,reward:30000}]')) errors.push("テーマ別スタンプ報酬が更新されていません");

if (!appScript.includes('service.routeId==="sannomiya-terminal-walk"') ||
    !appScript.includes('walkingTransfer:isSannomiyaWalkingTransfer')) {
  errors.push("三宮の既存徒歩連絡に限定した専用演出がありません");
}
if (!appScript.includes('const modeOptions=[["rail","在来線"],["shinkansen","新幹線"],["bus","バス"],["ferry","フェリー"],["flight","飛行機"]]')) {
  errors.push("乗換案内に自由な徒歩移動が追加されていないことを確認できません");
}
if (!appScript.includes('filter(def=>rally.sheets.some(item=>item.id===def.id))')) errors.push("未取得テーマ別スタンプラリーが非表示になっていません");

const stampDefsStart = appScript.indexOf("const STAMP_RALLY_DEFINITIONS=") + "const STAMP_RALLY_DEFINITIONS=".length;
const stampDefsEnd = appScript.indexOf(";\nconst THEME_STAMP_MILESTONES", stampDefsStart);
try {
  const stampDefs = JSON.parse(appScript.slice(stampDefsStart, stampDefsEnd));
  for (const def of stampDefs) if ((def.targets || []).length < 8) errors.push("テーマ別スタンプラリーの対象候補が8地点未満です: " + def.id);
} catch (error) {
  errors.push("テーマ別スタンプラリーの対象候補を検査できません: " + error.message);
}

if (!appScript.includes("function createThemeStampSheet(def,nodeId,rallyState)")) errors.push("訪問地点を起点にしたテーマ別8地点シート生成処理がありません");
if (!appScript.includes("shuffleStampTargets(def.targets.filter(item=>item.id!==nodeId)).slice(0,7)")) errors.push("テーマ別スタンプラリーの残り7地点がランダム選出されていません");
if (!appScript.includes("const targetCards=sortStampTargetsByRegion(targets).map")) errors.push("テーマ別シートの対象地点が地方順で表示されていません");
if (!appScript.includes("const STAMP_PREFECTURE_NORTH_TO_SOUTH=")) errors.push("テーマ別スタンプラリーの北から南への地方順が定義されていません");
if (!appScript.includes("拠点：'+escapeGameText(hubName)")) errors.push("テーマ別スタンプラリーの対象拠点名が表示されていません");
if (!appScript.includes("const targets=sortStampTargetsByRegion(selected)")) errors.push("テーマ別シート生成時に対象地点を地方順へ並べ替えていません");

if (!appScript.includes('function showDestinationArrivalNotice(')) errors.push("目的地到着演出がありません");
if (!appScript.includes('return {mode:"flag"')) errors.push("フラッグモードの中間目的地達成通知がありません");
if (!scoreAttackScript.includes('return {mode:"score"')) errors.push("スコアアタックの目的地到着通知がありません");
for (const id of ["hot-spring-tour","castle-tour","garden-tour","heritage-tour","ramen-tour","dam-tour"]) {
  if (!appScript.includes('"id":"'+id+'"')) errors.push("テーマ別スタンプラリーの定義がありません: " + id);
}

const disruptionCardCss = fs.readFileSync(new URL("../style.css", import.meta.url), "utf8");
if (!disruptionCardCss.includes(".national-disruption-main strong{flex:1 1 auto;min-width:0;display:-webkit-box")) errors.push("運休・遅延カードの長い路線名が2行に制限されていません");
if (!disruptionCardCss.includes("-webkit-line-clamp:2")) errors.push("運休・遅延カードの路線名行数制限がありません");

if (!appScript.includes("const hasLocalDisruptions=getTransportDisruptionsForNode(currentNode).length>0")) errors.push("現在地に影響する運行情報の判定がありません");
if (!appScript.includes("(index===a||index===b)")) errors.push("運休情報が影響区間に隣接する駅へ誤って拡大表示されます");
if (!appScript.includes("const start=pathIndexes[i],end=pathIndexes[i+1],step=start<=end?1:-1;")) errors.push("上下線の逆方向で影響区間を正しく判定できません");
if (!appScript.includes("if(!from||!to)continue;")) errors.push("影響区間を特定できない路線を全線運休として表示する可能性があります");
if (!appScript.includes("hasLocalDisruptions?'game-action-card-alert':''")) errors.push("現在地に影響する場合の全国運行情報ボタン強調がありません");
if (appScript.includes("renderTransportDisruptionNotice(getCurrentNode(),true)")) errors.push("拠点画面に大きな運行情報カードが残っています");
const hubMenuCss = fs.readFileSync(new URL("../style.css", import.meta.url), "utf8");
if (!hubMenuCss.includes(".game-action-card-alert{border:2px solid #b7443f")) errors.push("現在地に影響する運行情報ボタンの赤色強調がありません");
if (!hubMenuCss.includes("white-space:nowrap;font-size:8px!important")) errors.push("目的地カードの拠点名が1行に収まる設定がありません");

const hubMenuPriority = ["open-national-disruptions","go-town","open-map","open-stamp-rally","open-mission","open-rest","open-pastime","call-taxi","open-souvenir-collection","open-passes"];
const hubMenuStart = appScript.indexOf('<div class="game-action-grid"><button class="game-action-card ');
const hubMenuEnd = appScript.indexOf("</div>');", hubMenuStart);
const hubMenuMarkup = appScript.slice(hubMenuStart, hubMenuEnd);
const hubMenuPositions = hubMenuPriority.map(id => hubMenuMarkup.indexOf('id="' + id + '"'));
if (hubMenuPositions.some((position, index) => position < 0 || (index > 0 && position < hubMenuPositions[index - 1]))) errors.push("拠点メニューが利用頻度順に並んでいません");
const hubPrimaryCss = fs.readFileSync(new URL("../style.css", import.meta.url), "utf8");
if (!hubPrimaryCss.includes(".sub-content:has(.station-hero) > .station-primary-actions{grid-template-columns:repeat(2,minmax(0,1fr))")) errors.push("乗車ボタンと時刻表ボタンが2列で配置されていません");
if (!hubPrimaryCss.includes("#open-transfer-guide{grid-column:1/-1")) errors.push("乗換案内ボタンの配置が定義されていません");

const weatherStart = appScript.indexOf("function getWeatherForRegion(");
const weatherEnd = appScript.indexOf("\\nfunction ", weatherStart + 10);
const weatherGenerator = appScript.slice(weatherStart, weatherEnd);
if (!weatherGenerator.includes("getWeatherFieldValue(String(demoGame.weatherSeed),dateKey,coordinates.lat,coordinates.lon)")) errors.push("天気予報が地域・日付・座標を使った共通の気象フィールドから生成されていません");
if (!appScript.includes('seed+"|"+dateKey+"|weather-front|"')) errors.push("天気予報の気象フィールドに日付・シードが反映されていません");
if (weatherGenerator.includes("node?.id") || weatherGenerator.includes("localOffset")) errors.push("同一地域内で拠点ごとに天気・気温が変わる処理が残っています");
if (!appScript.includes("let weatherForecastOffset=0,weatherRenderToken=0;")) errors.push("天気画面の描画世代管理がありません");
if (!appScript.includes("if(renderToken!==weatherRenderToken)return;")) errors.push("古い天気画面の非同期描画を破棄する処理がありません");
const serviceWorkerScript = fs.readFileSync(path.join(root, "sw.js"), "utf8");
const indexHtml = fs.readFileSync(path.join(root, "index.html"), "utf8");
if (!serviceWorkerScript.includes('tabisuru47-shell-v532')) errors.push("Service Workerのキャッシュ世代が更新されていません");
if (!serviceWorkerScript.includes("Promise.allSettled(APP_SHELL.map(path => cache.add(path)))")) errors.push("一部アセットのキャッシュ失敗でService Worker全体がインストール失敗する可能性があります");
if (!serviceWorkerScript.includes('caches.match(request, { ignoreSearch: true }).then(cached => cached || response)')) errors.push("HTTPエラー時にキャッシュ済みアプリ資産へフォールバックしません");
if (!indexHtml.includes("script.js?v=20270102-national-qa-fix1") || !indexHtml.includes("style.css?v=20261229-flight1")) errors.push("アプリ本体のキャッシュバスターが更新されていません");

const naraRouteExpectations = {
  "nara-kintetsu-nara-line": ["namba-sta","loop-tsuruhashi","ikoma-sta","rail-3100201","kintetsu-nara-sta"],
  "nara-kintetsu-kyoto-line": ["kyoto-sta","rail-3100201"],
  "nara-kintetsu-keihanna-line": ["ikoma-sta","gakken-nara-tomigaoka-sta"],
  "nara-kintetsu-ikoma-line": ["ikoma-sta","rail-1160708"],
  "nara-kintetsu-osaka-line": ["loop-tsuruhashi","goido-sta","yamatotakada-sta","yamatoyagi-sta","rail-1163710","haibara-sta"],
  "nara-kintetsu-minamiosaka-line": ["tennoji-sta","furuichi-sta","shakudo-sta","rail-3100217"],
  "nara-kintetsu-tenri-line": ["hirahata-sta","rail-1163705"],
  "nara-kintetsu-gose-line": ["shakudo-sta","gose-sta"],
  "nara-kintetsu-tawaramoto-line": ["rail-1160708","nishi-tawaramoto-sta"]
};
if (nodesData.nodes.length > 600) errors.push("奈良県の路線追加で拠点数上限600を超えています");
const routeById = new Map(nodesData.routes.map(route => [route.id, route]));
for (const [routeId, expectedStops] of Object.entries(naraRouteExpectations)) {
  const route = routeById.get(routeId);
  if (!route || JSON.stringify(route.stops) !== JSON.stringify(expectedStops)) errors.push("奈良県の近鉄路線接続が不足または順序不正です: " + routeId);
  for (const direction of ["out","back"]) {
    const schedule = servicesData.routeSchedules[routeId + "_" + direction];
    if (!schedule || !schedule.serviceIds?.length) errors.push("奈良県の近鉄路線に運行設定がありません: " + routeId + "_" + direction);
  }
}
for (const routeId of ["nara-sakurai-line","nara-wakayama-line","nara-yoshino-line","nara-kashihara-line"]) {
  const route = routeById.get(routeId);
  if (!route || route.stops.some(id => !activeNodeIds.has(id))) errors.push("奈良県の既存路線に未登録拠点があります: " + routeId);
}
const naraTransferNodes = ["rail-3100201","ikoma-sta","rail-3100217","rail-1160708","rail-1163705","rail-1163710"];
for (const id of naraTransferNodes) {
  if (!activeNodeIds.has(id)) errors.push("奈良県の主要乗換拠点が欠落しています: " + id);
}

const routeIdsForScheduleAudit = new Set(nodesData.routes.map(route => route.id));
const serviceByIdForScheduleAudit = new Map(servicesData.services.map(service => [service.id, service]));
for (const route of nodesData.routes) {
  if (!servicesData.services.some(service => service.routeId === route.id)) {
    errors.push("運行サービスが登録されていない路線があります: " + route.id);
  }
}
for (const [scheduleKey, schedule] of Object.entries(servicesData.routeSchedules)) {
  const match = scheduleKey.match(/^(.*)_(out|back)$/);
  if (!match || !routeIdsForScheduleAudit.has(match[1])) {
    errors.push("時刻表キーが存在しない路線IDを参照しています: " + scheduleKey);
    continue;
  }
  for (const serviceId of schedule.serviceIds || []) {
    const service = serviceByIdForScheduleAudit.get(serviceId);
    if (!service) errors.push("時刻表が存在しない運行サービスIDを参照しています: " + scheduleKey + " -> " + serviceId);
    else if (service.routeId !== match[1]) errors.push("時刻表と運行サービスの路線IDが一致しません: " + scheduleKey + " -> " + serviceId);
  }
}

// 一時的な運転見合わせは再開見込み時刻以降の便を再び検索できること。
if (!appScript.includes('const scheduledMinute=stop.departure-base;') || !appScript.includes('if(scheduledMinute<Number(disruption.recoveryAt))continue;') || !appScript.includes('afterResume>=180?null')) errors.push("運転再開時刻以降の列車を再検索する処理がありません");
if (!appScript.includes('const recoveryRange=["車両故障","信号故障"].includes(cause)?60:120;') || !appScript.includes('const recoverySpan=["車両故障","信号故障"].includes(cause)?120:240;')) errors.push("鉄道トラブルの運転再開見込み時間が原因別に設定されていません");
if (!appScript.includes('...(suspended?{temporary:true,recoveryAt:weatherRecoveryAt}:{})') || !appScript.includes('%241')) errors.push("大雨・大雪などの気象による運転見合わせに4〜8時間の再開見込みがありません");
// 日帰り温泉の回復量は+20で統一する。
if (!appScript.includes("before+20") || appScript.includes("Math.max(100,before)+32")) errors.push("日帰り温泉の体力回復量が+20ではありません");

// 長距離フェリーは航行距離が長いほど疲労倍率が低下し、他の交通機関には影響しない。
if (!appScript.includes('const ferryDistanceRelief=serviceMode(service)==="ferry"?Math.max(.35,1/(1+Math.max(0,ferryDistanceKm-100)/450)):1;') || !appScript.includes('selectedSeat.fatigue*ferryDistanceRelief')) errors.push("長距離フェリーの疲労軽減処理がありません");
if (!appScript.includes("if(travel.protectStaminaOnArrival)demoGame.stamina=Math.max(1,demoGame.stamina);") || !appScript.includes('protectStaminaOnArrival:serviceMode(service)==="flight"')) errors.push("飛行機移動の到着時体力保証がありません");


const txServices = servicesData.services.filter(service => service.routeId === "tsukuba-express");
const txExpected = [
  ["tsukuba-express-out-local-moriya","local","out",["akihabara-sta","kitasenju-sta","nagareyama-otakanomori-sta","moriya-sta"]],
  ["tsukuba-express-out-local-tsukuba","local","out",["moriya-sta","tsukuba-sta"]],
  ["tsukuba-express-back-local-moriya","local","back",["tsukuba-sta","moriya-sta"]],
  ["tsukuba-express-back-local-akihabara","local","back",["moriya-sta","nagareyama-otakanomori-sta","kitasenju-sta","akihabara-sta"]],
  ["tsukuba-express-out-rapid","rapid","out",["akihabara-sta","kitasenju-sta","nagareyama-otakanomori-sta","moriya-sta","tsukuba-sta"]],
  ["tsukuba-express-back-rapid","rapid","back",["tsukuba-sta","moriya-sta","nagareyama-otakanomori-sta","kitasenju-sta","akihabara-sta"]]
];
for (const [id,kind,direction,stops] of txExpected) {
  const service=txServices.find(item=>item.id===id);
  if(!service||service.kind!==kind||service.direction!==direction||JSON.stringify(service.stops)!==JSON.stringify(stops)) errors.push("つくばエクスプレスの運行系統が不正です: "+id);
}
if(txServices.length!==6) errors.push("つくばエクスプレスの系統数が不正です");
if(txServices.some(service=>service.name.includes("流山おおたかの森駅行"))) errors.push("つくばエクスプレスに流山おおたかの森行が残っています");
if(txServices.filter(service=>service.kind==="rapid").some(service=>!((service.stops[0]==="akihabara-sta"&&service.stops.at(-1)==="tsukuba-sta")||(service.stops[0]==="tsukuba-sta"&&service.stops.at(-1)==="akihabara-sta")))) errors.push("つくばエクスプレス快速が秋葉原〜つくば直通以外に設定されています");

const shinkansen=servicesData.services.filter(service=>service.routeId==="tokaido-sanyo-shinkansen-full"&&service.kind==="shinkansen");
const expectedShinkansen={
 "nozomi-down":{stops:["tokyo-sta","shinagawa-sta","shin-yokohama-sta","nagoya-sta","kyoto-sta","shin-osaka-sta","himeji-sta","okayama-sta","hiroshima-sta","kokura-sta","hakata-sta"],interval:14,offset:0},
 "nozomi-sanyo-down":{stops:["tokyo-sta","shinagawa-sta","shin-yokohama-sta","nagoya-sta","kyoto-sta","shin-osaka-sta"],interval:14,offset:7},
 "nozomi-up":{stops:["hakata-sta","kokura-sta","hiroshima-sta","okayama-sta","himeji-sta","shin-osaka-sta","kyoto-sta","nagoya-sta","shin-yokohama-sta","shinagawa-sta","tokyo-sta"],interval:14,offset:0},
 "nozomi-tokaido-up":{stops:["shin-osaka-sta","kyoto-sta","nagoya-sta","shin-yokohama-sta","shinagawa-sta","tokyo-sta"],interval:14,offset:7}
};
for(const [id,expected] of Object.entries(expectedShinkansen)){
 const service=shinkansen.find(item=>item.id===id);
 if(!service||service.intervalMinutes!==expected.interval||service.startOffsetMinutes!==expected.offset||JSON.stringify(service.stops)!==JSON.stringify(expected.stops)) errors.push("のぞみの直通・区間・運行間隔が不正です: "+id);
}
const mizuho=servicesData.services.filter(service=>service.routeId==="kyushu-shinkansen-full"&&service.kind==="shinkansen"&&service.id.startsWith("mizuho"));
const expectedMizuho={
 "mizuho-down":{stops:["shin-osaka-sta","okayama-sta","hiroshima-sta","kokura-sta","hakata-sta","kumamoto-sta","kagoshima-chuo-sta"],interval:60,offset:0},
 "mizuho-up":{stops:["kagoshima-chuo-sta","kumamoto-sta","hakata-sta","kokura-sta","hiroshima-sta","okayama-sta","shin-osaka-sta"],interval:60,offset:0},
 "mizuho-short-down":{stops:["shin-osaka-sta","okayama-sta","hiroshima-sta","kokura-sta","hakata-sta"],interval:30,offset:15},
 "mizuho-short-up":{stops:["hakata-sta","kokura-sta","hiroshima-sta","okayama-sta","shin-osaka-sta"],interval:30,offset:15}
};
for(const [id,expected] of Object.entries(expectedMizuho)){
 const service=mizuho.find(item=>item.id===id);
 if(!service||service.intervalMinutes!==expected.interval||service.startOffsetMinutes!==expected.offset||JSON.stringify(service.stops)!==JSON.stringify(expected.stops)) errors.push("みずほの直通・区間・運行間隔が不正です: "+id);
}
function gcd(a,b){while(b){const t=a%b;a=b;b=t;}return a;}
for(const stationId of ["tokyo-sta","shin-osaka-sta","hakata-sta"]){
 const departures=shinkansen.filter(service=>service.stops?.[0]===stationId);
 for(let i=0;i<departures.length;i++)for(let j=i+1;j<departures.length;j++){
  const a=departures[i],b=departures[j],ia=Number(a.intervalMinutes),ib=Number(b.intervalMinutes);
  if(!ia||!ib)continue;
  const divisor=gcd(ia,ib),oa=Number(a.startOffsetMinutes)||0,ob=Number(b.startOffsetMinutes)||0;
  if(((oa-ob)%divisor+divisor)%divisor===0) errors.push("新幹線の同一駅発車時刻が重複する可能性があります: "+stationId+" / "+a.id+" / "+b.id);
 }
}


const tohokuShinkansen=servicesData.services.filter(service=>service.routeId==="tohoku-shinkansen-full"&&service.kind==="shinkansen");
const expectedTohoku=[
 ["yamabiko-sendai-down","東京駅発・仙台駅行（やまびこ）",["tokyo-sta","ueno-sta","omiya-sta","utsunomiya-sta","nasushiobara-sta","shin-shirakawa-sta","koriyama-sta","fukushima-sta","sendai-sta"],"down"],
 ["yamabiko-sendai-up","仙台駅発・東京駅行（やまびこ）",["sendai-sta","fukushima-sta","koriyama-sta","shin-shirakawa-sta","nasushiobara-sta","utsunomiya-sta","omiya-sta","ueno-sta","tokyo-sta"],"up"],
 ["yamabiko-down","東京駅発・盛岡駅行（やまびこ）",["tokyo-sta","ueno-sta","omiya-sta","utsunomiya-sta","nasushiobara-sta","shin-shirakawa-sta","koriyama-sta","fukushima-sta","sendai-sta","furukawa-sta","ichinoseki-sta","kitakami-sta","iwate-morioka-sta"],"down"],
 ["yamabiko-up","盛岡駅発・東京駅行（やまびこ）",["iwate-morioka-sta","kitakami-sta","ichinoseki-sta","furukawa-sta","sendai-sta","fukushima-sta","koriyama-sta","shin-shirakawa-sta","nasushiobara-sta","utsunomiya-sta","omiya-sta","ueno-sta","tokyo-sta"],"up"],
 ["nasuno-down","東京駅発・那須塩原駅行（なすの）",["tokyo-sta","omiya-sta","utsunomiya-sta","nasushiobara-sta"],"down"],
 ["nasuno-up","那須塩原駅発・東京駅行（なすの）",["nasushiobara-sta","utsunomiya-sta","omiya-sta","tokyo-sta"],"up"]
];
for(const [id,name,stops,direction] of expectedTohoku){const item=tohokuShinkansen.find(service=>service.id===id);if(!item||item.name!==name||item.direction!==direction||JSON.stringify(item.stops)!==JSON.stringify(stops))errors.push("東北新幹線の行先・停車駅が不正です: "+id);}
for(const id of ["yamabiko-down","yamabiko-up","yamabiko-sendai-down","yamabiko-sendai-up"]){const item=tohokuShinkansen.find(service=>service.id===id);if(item&&item.intervalMinutes!==30)errors.push("やまびこの運転間隔が不正です: "+id);}
for(const id of ["nasuno-down","nasuno-up"]){const item=tohokuShinkansen.find(service=>service.id===id);if(item&&(item.intervalMinutes!==15||item.stops.at(-1)!=="tokyo-sta"&&item.stops.at(-1)!=="nasushiobara-sta"))errors.push("なすのの運転間隔または終着駅が不正です: "+id);}
if(!appScript.includes('causeRoll<2?"脱線":causeRoll<37?"車両故障":causeRoll<72?"信号故障":"人身事故"'))errors.push("脱線の発生率を抑える重み付けがありません");

if (errors.length) {
  console.error("検出した問題 (" + errors.length + "件):");
  for (const error of errors) console.error("- " + error);
  const reportDir = path.join(root, "test-results");
  fs.mkdirSync(reportDir, { recursive: true });
  fs.writeFileSync(path.join(reportDir, "data-integrity-errors.txt"), errors.join("\\n") + "\\n", "utf8");
  process.exitCode = 1;
} else {
  console.log("全国のID・接続・方向・観光地配置チェックに合格しました。");
}


// v1.6.0: attraction descriptions must not retain nationwide fallback templates.
const attractionFallbackDescriptions = new Set([
  "地域の見どころ。現地の交通や案内に従って訪問しよう。",
  "地域を代表する見どころ。現地の交通・施設案内を確認して訪問しよう。",
  "地域を代表する歴史・文化遺産。現地の公開状況や案内を確認して訪問しよう。",
]);
const remainingAttractionFallbacks = (placesData.places || []).flatMap(hub => hub.attractions || []).filter(item => attractionFallbackDescriptions.has(item.description));
if (remainingAttractionFallbacks.length) throw new Error(`観光地の汎用説明文が残っています: ${remainingAttractionFallbacks.length}件`);


// Theme stamp rally arrival notifications must fire on the first sheet acquisition.
if (!appScript.includes("const rallyState=getStampRallyState();const notices=[];")) errors.push("テーマ別スタンプラリーの複数通知キューがありません");
if (!appScript.includes("if(!sheet){\n   sheet=createThemeStampSheet(def,nodeId,rallyState);\n   acquired=!!sheet;\n   if(!sheet)return;")) errors.push("テーマ別スタンプラリーの初回シート入手時に通知を作成できません");
if (!appScript.includes("demoGame.themeStampNotices.push(...notices)")) errors.push("テーマ別スタンプラリーの通知キュー保存処理がありません");
if (!appScript.includes("function renderThemeStampGlyph(id)")) errors.push("テーマ別スタンプラリーのSVGアイコン生成処理がありません");
if (!appScript.includes("renderThemeStampGlyph(def.id)")) errors.push("テーマ別スタンプラリー一覧がSVGアイコンを使用していません");
if (!appScript.includes("renderThemeStampGlyph(notice.id)")) errors.push("スタンプ獲得演出がSVGアイコンを使用していません");
if (!appScript.includes("if(demoGame.themeStampNotices?.length)renderStationScreen()")) errors.push("連続して獲得したスタンプ演出を順番に再生できません");


const nationwidePrivateRailExpectations = {
  "tokyu-toyoko-line": ["shibuya-sta","yokohama-sta"],
  "odakyu-odawara-line": ["shinjuku-sta","machida-sta","odawara-sta"],
  "keio-sagamihara-line": ["shinjuku-sta","hashimoto-kanagawa-sta"],
  "keikyu-main-line": ["shinagawa-sta","kawasaki-sta","yokohama-sta"],
  "tobu-tojo-line": ["ikebukuro-sta","kawagoe-sta"],
  "keisei-narita-line": ["narita-sta","narita-airport"],
  "meitetsu-airport-line": ["nagoya-sta","chubu-airport"],
  "aichi-loop-line": ["rail-1150219","rail-1141110"],
  "nankai-main-line": ["namba-sta","kansai-airport"],
  "hanshin-namba-kobe-line": ["namba-sta","kobe-sta"],
  "hankyu-kobe-line": ["osaka-sta","kobe-sta"],
  "fukuoka-subway-nanakuma": ["tenjin-sta","hakata-sta"]
};
const nationalPrivateRouteMap = new Map(nodesData.routes.map(route => [route.id, route]));
for (const [routeId, stops] of Object.entries(nationwidePrivateRailExpectations)) {
  const route = nationalPrivateRouteMap.get(routeId);
  if (!route || JSON.stringify(route.stops) !== JSON.stringify(stops)) errors.push("全国主要私鉄の接続が不足または順序不正です: " + routeId);
  if (route && route.operatorType !== (routeId === "aichi-loop-line" ? "third-sector" : "private")) errors.push("私鉄・第三セクター・地下鉄の事業者種別が不正です: " + routeId);
  for (const direction of ["out","back"]) {
    const schedule = servicesData.routeSchedules[routeId + "_" + direction];
    const service = servicesData.services.find(item => item.routeId === routeId && item.direction === direction);
    if (!schedule?.serviceIds?.length || !service) errors.push("全国主要私鉄の上下運行設定がありません: " + routeId + "_" + direction);
    else if (JSON.stringify(service.stops) !== JSON.stringify(direction === "back" ? [...stops].reverse() : stops)) errors.push("全国主要私鉄の運行停車駅が路線と一致しません: " + routeId + "_" + direction);
  }
}
const ginzaLine = nationalPrivateRouteMap.get("ginza-line-east");
if (!ginzaLine || JSON.stringify(ginzaLine.stops) !== JSON.stringify(["shibuya-sta","ueno-sta","asakusa-sta"])) errors.push("東京メトロ銀座線の主要駅接続が不正です");
const koyaLine = nationalPrivateRouteMap.get("wakayama-koya-line");
if (!koyaLine || JSON.stringify(koyaLine.stops) !== JSON.stringify(["namba-sta","rail-1163617","rail-3200742"])) errors.push("南海高野線の大阪側接続が不足しています");
if (nodesData.nodes.length > 600) errors.push("全国私鉄接続の追加で拠点数上限600を超えています");

const nationwideRegionalPrivateRailExpectations = {
  "tokyo-metro-hibiya": ["kitasenju-sta","ueno-sta"],
  "tobu-sano-line": ["tatebayashi-sta","sano-sta"],
  "kintetsu-nagoya-line": ["nagoya-sta","rail-1150808","tsu-sta"],
  "kintetsu-yamada-line-mie": ["tsu-sta","rail-1151008","ise-sta"],
  "kintetsu-toba-line": ["ise-sta","rail-1151211"],
  "yoro-railway-line": ["ogaki-sta","rail-1150808"],
  "chizu-express-line": ["rail-1160909","rail-1163312","chizu-sta"],
  "chikuho-electric-line": ["kurosaki-sta","nogata-sta"],
};
for (const [routeId, stops] of Object.entries(nationwideRegionalPrivateRailExpectations)) {
  const route = nationalPrivateRouteMap.get(routeId);
  if (!route || JSON.stringify(route.stops) !== JSON.stringify(stops)) errors.push("地方都市圏の私鉄・第三セクター接続が不正です: " + routeId);
  for (const direction of ["out","back"]) {
    const schedule = servicesData.routeSchedules[routeId + "_" + direction];
    const service = servicesData.services.find(item => item.routeId === routeId && item.direction === direction);
    if (!schedule?.serviceIds?.length || !service) errors.push("地方都市圏の私鉄・第三セクター運行設定がありません: " + routeId + "_" + direction);
    else if (JSON.stringify(service.stops) !== JSON.stringify(direction === "back" ? [...stops].reverse() : stops)) errors.push("地方都市圏の私鉄・第三セクター停車駅順が不正です: " + routeId + "_" + direction);
  }
}

const sakaiRoute = nodesData.routes.find(route => route.id === "sakai-line");
if (!sakaiRoute || JSON.stringify(sakaiRoute.stops) !== JSON.stringify(["yonago-sta","yonago-airport","sakaiminato-sta"])) errors.push("境線の米子空港駅停車または停車順が不正です");
const sakaiExpected = {
  "sakai-weekday-out": { direction: "out", days: [1,2,3,4,5], times: ["05:17","05:53","06:49","07:48","09:33","11:34","12:37","13:38","14:40","15:32","16:25","17:15","18:03","19:29","20:25","21:41","22:40"] },
  "sakai-weekday-back": { direction: "back", days: [1,2,3,4,5], times: ["05:35","06:15","07:13","08:05","09:18","10:27","12:33","13:35","14:37","15:53","16:42","17:31","18:22","19:13","20:22","21:28","22:36"] },
  "sakai-weekend-out": { direction: "out", days: [0,6], times: ["06:18","07:30","09:33","10:10","10:29","11:34","12:37","13:37","14:38","15:40","16:41","17:44","18:51","19:51","20:54","21:58"] },
  "sakai-weekend-back": { direction: "back", days: [0,6], times: ["06:06","07:18","08:28","10:27","11:30","12:32","13:34","13:53","14:36","15:38","16:40","17:42","18:45","19:48","20:50","21:52"] }
};
for (const [id, expected] of Object.entries(sakaiExpected)) {
  const service = servicesData.services.find(item => item.id === id);
  if (!service || service.routeId !== "sakai-line" || service.direction !== expected.direction) errors.push("境線の上下・曜日別サービスが不足しています: " + id);
  else {
    if (JSON.stringify(service.operatingDays) !== JSON.stringify(expected.days)) errors.push("境線の運行曜日が不正です: " + id);
    if (JSON.stringify(service.departureTimes) !== JSON.stringify(expected.times)) errors.push("境線の発車時刻が不正です: " + id);
    const expectedStops = expected.direction === "out" ? ["yonago-sta","yonago-airport","sakaiminato-sta"] : ["sakaiminato-sta","yonago-airport","yonago-sta"];
    if (JSON.stringify(service.stops) !== JSON.stringify(expectedStops)) errors.push("境線の停車駅順が不正です: " + id);
  }
}
const yonagoBus = nodesData.routes.find(route => route.id === "yonago-airport-sakaiminato-bus");
if (!yonagoBus || yonagoBus.type !== "bus" || JSON.stringify(yonagoBus.stops) !== JSON.stringify(["yonago-sta","yonago-airport","sakaiminato-sta"])) errors.push("米子空港アクセスバスの経路が不正です");
for (const direction of ["out","back"]) {
  const schedule = servicesData.routeSchedules["yonago-airport-sakaiminato-bus_" + direction];
  const service = servicesData.services.find(item => item.routeId === "yonago-airport-sakaiminato-bus" && item.direction === direction);
  if (!schedule?.serviceIds?.length || !service) errors.push("米子空港アクセスバスの上下運行設定がありません: " + direction);
  else if (JSON.stringify(service.stops) !== JSON.stringify(direction === "out" ? yonagoBus.stops : [...yonagoBus.stops].reverse())) errors.push("米子空港アクセスバスの停車順が不正です: " + direction);
}

if (errors.length) {
  console.error("検出した問題 (" + errors.length + "件):");
  for (const error of errors) console.error("- " + error);
  process.exitCode = 1;
}


// 観光地名に交通案内だけが登録される誤りを防ぐ。
const attractionByNodeAndId = (nodeId, id) => {
  const group = placesData.places.find(item => item.nodeId === nodeId);
  return (group?.attractions || []).find(item => item.id === id);
};
const correctedAttractions = [
  ["rail-1160909", "attr-a3ppb0", "白旗城跡"],
  ["rail-1160909", "attr-1wudzz3", "宝林寺・円心館"],
  ["rail-1170124", "attr-7dmbv0", "仁摩サンドミュージアム"],
  ["rail-1161208", "attr-1jnlvql", "大畠瀬戸・大島大橋"]
];
for (const [nodeId, id, expectedName] of correctedAttractions) {
  const place = attractionByNodeAndId(nodeId, id);
  if (!place || place.name !== expectedName || !place.description ||
      /への乗換|方面の交通拠点|アクセス$|方面フェリー/.test(place.name) ||
      /周辺を訪れた際に立ち寄りたい地域の見どころ/.test(place.description)) {
    errors.push("交通案内が観光地として残っているか、実在スポットへの置換が不完全です: " + nodeId + " / " + id);
  }
}
