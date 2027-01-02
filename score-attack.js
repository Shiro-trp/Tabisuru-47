/* Score Attack mode */
const SCORE_RECORDS_KEY = "tabisuru-score-records-v1";
const SCORE_POINTS = { attraction:10, iconicAttraction:100, destination:500, easy:500, normal:1000, hard:3000 };

function getScoreAttractionPool(){
  const pool=[];
  Object.values(placeDataByNodeId||{}).forEach(record=>{
    const node=transportNodes.find(item=>item.id===record.nodeId);
    if(!node)return;
    (record.attractions||[]).filter(place=>isTownVisibleAttraction(place)&&place.missionEligible&&isYearRoundAttraction(place)&&isMissionDestinationEligiblePlace(place)).forEach(place=>{
      pool.push({id:"visit:"+record.nodeId+":"+place.id,nodeId:record.nodeId,nodeName:node.name,city:node.city||node.name,prefecture:node.prefecture,region:node.region,name:place.name,source:place.source||"auto",lat:node.lat,lon:node.lon,availableSeasons:place.availableSeasons||null,availableMonths:place.availableMonths||null,eventSchedule:place.eventSchedule||null});
    });
  });
  return pool;
}
function pickScoreTargets(pool,count,excludeIds=[]){
  const excluded=new Set(excludeIds);
  const candidates=pool.filter(item=>!excluded.has(item.id));
  const chosen=[];
  while(chosen.length<count&&candidates.length){
    const usedPrefectures=new Set(chosen.map(item=>item.prefecture));
    const distinct=candidates.filter(item=>!usedPrefectures.has(item.prefecture));
    const pool=distinct.length?distinct:candidates;
    const selected=pool[Math.floor(Math.random()*pool.length)];
    chosen.push(selected);
    candidates.splice(candidates.findIndex(item=>item.id===selected.id),1);
  }
  return chosen;
}
function buildScoreMissionCandidates(difficulty,startNode){
  const configuredDays=Number(state.settings.days)||5;
  const remainingMinutes=Number.isFinite(demoGame.scoreDeadline)?Math.max(0,demoGame.scoreDeadline-demoGame.minutes):configuredDays*1440;
  const remainingDays=Math.max(1,Math.ceil(remainingMinutes/1440));
  const reachKm=remainingDays<=1?450:remainingDays===2?900:remainingDays<=3?1200:remainingDays<=5?2200:3200;
  const allAttractions=getScoreAttractionPool();
  const attractions=startNode&&Number.isFinite(startNode.lat)&&Number.isFinite(startNode.lon)?allAttractions.filter(item=>distanceKm(startNode,item)<=reachKm):allAttractions;
  const reachableNodes=transportNodes.filter(node=>!startNode||distanceKm(startNode,node)<=reachKm);
  const reachableNodeIds=new Set(reachableNodes.map(node=>node.id));
  const reachableModes=new Set(transportServices.filter(service=>(service.stops||[]).some(id=>reachableNodeIds.has(id))).map(service=>{
    const mode=serviceMode(service);return mode==="shinkansen"?"rail":mode;
  }).filter(mode=>["rail","bus","ferry","flight"].includes(mode)));
  const reachableRecords=Object.values(placeDataByNodeId||{}).filter(record=>reachableNodeIds.has(record.nodeId));
  const reachableLodgings=reachableRecords.flatMap(record=>record.lodging||[]);
  const lodgingTypes=new Set(reachableLodgings.map(item=>item.lodgingType).filter(Boolean));
  const candidates=[];
  const add=(type,key,target,targetCount,title,description,extra={})=>candidates.push({type,key,target,targetCount,title,description,...extra});
  const regions=[...new Set(attractions.map(item=>item.region).filter(Boolean))];
  const prefectures=[...new Set(attractions.map(item=>item.prefecture).filter(Boolean))];
  const cities=[...new Set(attractions.map(item=>item.city).filter(Boolean))];
  const iconic=attractions.filter(item=>item.source==="curated");
  const cuisineDishIds=new Map();
  reachableRecords.forEach(record=>(record.restaurants||[]).forEach(item=>{
    const cuisine=String(item.cuisine||"").trim();
    if(!cuisine)return;
    const ids=Array.isArray(item.dishIds)?item.dishIds.filter(Boolean):[];
    if(!ids.length)return;
    if(!cuisineDishIds.has(cuisine))cuisineDishIds.set(cuisine,new Set());
    ids.forEach(id=>cuisineDishIds.get(cuisine).add(id));
  }));
  const cuisinePool=[...cuisineDishIds.entries()].map(([cuisine,ids])=>[cuisine,ids.size]);
  if(difficulty==="easy"){
    regions.forEach(region=>{if(attractions.filter(item=>item.region===region).length>=3)add("region_attractions","region:"+region,region,3,region+"地方の観光地を3つ訪問",region+"地方にある対象観光地を3か所訪問しよう。");});
    prefectures.forEach(prefecture=>{if(attractions.filter(item=>item.prefecture===prefecture).length>=2)add("prefecture_attractions","prefecture:"+prefecture,prefecture,2,prefecture+"の観光地を2つ訪問",prefecture+"にある対象観光地を2か所訪問しよう。");});
    if(iconic.length)add("iconic_attractions","iconic:1","curated",1,"名所・名建築を1か所訪問","各地を代表する名所や名建築を訪れよう。");
    if(reachableModes.size)add("transport_rides","transport-rides:2",null,2,"公共交通機関を2回利用","列車・バス・船・飛行機などを合計2回利用しよう。");
    if(reachableModes.size>=2)add("transport_modes","transport-modes:2",null,2,"異なる2種類の交通機関を利用","異なる種類の公共交通機関を2種類利用しよう。");
  }
  if(difficulty==="normal"){
    regions.forEach(region=>{if(attractions.filter(item=>item.region===region).length>=5)add("region_attractions","region:"+region,region,5,region+"地方の観光地を5つ訪問",region+"地方の対象観光地を5か所訪問しよう。");});
    prefectures.forEach(prefecture=>{if(attractions.filter(item=>item.prefecture===prefecture).length>=3)add("prefecture_attractions","prefecture:"+prefecture,prefecture,3,prefecture+"の観光地を3つ訪問",prefecture+"の対象観光地を3か所訪問しよう。");});
    regions.forEach(region=>{
      const regionItems=attractions.filter(item=>item.region===region);
      if(new Set(regionItems.map(item=>item.city)).size>=2)add("region_cities","cities:"+region,region,2,region+"地方の異なる2都市を訪問",region+"地方の異なる2つの都市で観光しよう。");
      if(new Set(regionItems.map(item=>item.prefecture)).size>=2)add("different_prefectures","prefectures:"+region,region,2,region+"地方の異なる2県を訪問",region+"地方の異なる2つの都道府県で観光しよう。");
    });
    if(new Set(attractions.map(item=>item.region).filter(Boolean)).size>=2)add("different_regions","regions:2",null,2,"異なる2地方を巡る","2つの地方でそれぞれ観光地を訪問しよう。");
    if(iconic.length>=2)add("iconic_attractions","iconic:2","curated",2,"名所・名建築を2か所訪問","各地を代表する名所や名建築を2か所訪れよう。");
    cuisinePool.forEach(([cuisine,count])=>{if(count>=2)add("cuisine_visits","cuisine:"+cuisine,cuisine,2,cuisine+"を2種類楽しむ",cuisine+"を扱う飲食店で異なる料理を2種類楽しもう。");});
    if(reachableModes.size)add("transport_rides","transport-rides:4",null,4,"公共交通機関を4回利用","列車・バス・船・飛行機などを合計4回利用しよう。");
    if(reachableModes.size>=2)add("transport_modes","transport-modes:2",null,2,"異なる2種類の交通機関を利用","異なる種類の公共交通機関を2種類利用しよう。");
    if(reachableLodgings.length)add("lodging_stays","lodging-stays:1",null,1,"宿泊施設に1回宿泊","旅の途中で宿泊施設を1回利用しよう。");
    if(lodgingTypes.size>=2)add("lodging_types","lodging-types:2",null,2,"異なる2種類の宿に宿泊","異なる種類の宿泊施設を2種類利用しよう。");
  }
  if(difficulty==="hard"){
    regions.forEach(region=>{if(attractions.filter(item=>item.region===region).length>=7)add("region_attractions","region:"+region,region,7,region+"地方の観光地を7つ訪問",region+"地方の対象観光地を7か所訪問しよう。");});
    prefectures.forEach(prefecture=>{if(attractions.filter(item=>item.prefecture===prefecture).length>=5)add("prefecture_attractions","prefecture:"+prefecture,prefecture,5,prefecture+"の観光地を5つ訪問",prefecture+"の対象観光地を5か所訪問しよう。");});
    regions.forEach(region=>{
      const regionItems=attractions.filter(item=>item.region===region);
      if(new Set(regionItems.map(item=>item.prefecture)).size>=3)add("different_prefectures","prefectures:"+region,region,3,region+"地方の異なる3県を訪問",region+"地方の異なる3つの都道府県で観光しよう。");
    });
    if(new Set(attractions.map(item=>item.region).filter(Boolean)).size>=3)add("different_regions","regions:3",null,3,"異なる3地方を巡る","3つの地方でそれぞれ観光地を訪問しよう。");
    if(iconic.length>=4)add("iconic_attractions","iconic:4","curated",4,"名所・名建築を4か所訪問","各地を代表する名所や名建築を4か所訪れよう。");
    cuisinePool.forEach(([cuisine,count])=>{if(count>=4)add("cuisine_visits","cuisine:"+cuisine,cuisine,4,cuisine+"を4種類楽しむ",cuisine+"を扱う飲食店で異なる料理を4種類楽しもう。");});
    if(reachableModes.size)add("transport_rides","transport-rides:6",null,6,"公共交通機関を6回利用","列車・バス・船・飛行機などを合計6回利用しよう。");
    if(reachableModes.size>=3)add("transport_modes","transport-modes:3",null,3,"異なる3種類の交通機関を利用","異なる種類の公共交通機関を3種類利用しよう。");
    if(reachableLodgings.length>=3)add("lodging_stays","lodging-stays:3",null,3,"宿泊施設に3回宿泊","旅の途中で宿泊施設を3回利用しよう。");
    if(lodgingTypes.size>=3)add("lodging_types","lodging-types:3",null,3,"異なる3種類の宿に宿泊","異なる種類の宿泊施設を3種類利用しよう。");
    transportRoutes.filter(route=>route.type==="rail"&&Array.isArray(route.stops)&&route.stops.length>=4&&route.stops.length<=12).forEach(route=>{
      const nodes=route.stops.map(id=>transportNodes.find(node=>node.id===id));
      if(nodes.some(node=>!node||node.type!=="station"))return;
      if(startNode&&nodes.every(node=>distanceKm(startNode,node)>300))return;
      const total=nodes.slice(1).reduce((sum,node,index)=>sum+distanceKm(nodes[index],node),0);
      if(total>500)return;
      add("line_stations","line:"+route.id,route.id,route.stops.length,route.name+"の全駅に立ち寄る","対象路線の"+route.stops.length+"駅すべてに立ち寄ろう。",{targetName:route.name,stationIds:route.stops.slice()});
    });
  }
  return candidates;
}
function getActiveScoreMissionKeys(excludeMissionId=""){
  return new Set((demoGame.scoreMissions||[]).filter(item=>item&&!item.completed&&item.id!==excludeMissionId).map(item=>item.key).filter(Boolean));
}
function createScoreMission(difficulty,startNode,excludeMissionId=""){
  const activeKeys=getActiveScoreMissionKeys(excludeMissionId);
  const recent=new Set(demoGame.scoreRecentMissionKeys||[]);
  const pool=buildScoreMissionCandidates(difficulty,startNode).filter(item=>!activeKeys.has(item.key));
  const fresh=pool.filter(item=>!recent.has(item.key));
  const available=fresh.length?fresh:pool;
  if(!available.length)return null;
  const chosen=available[Math.floor(Math.random()*available.length)];
  demoGame.scoreRecentMissionKeys=[...(demoGame.scoreRecentMissionKeys||[]),chosen.key].slice(-16);
  return {...chosen,id:"score-mission-"+difficulty+"-"+Math.random().toString(36).slice(2,9),difficulty,progress:0,completed:false};
}
function initializeScoreAttack(startNode){
  const pool=getScoreAttractionPool();
  const alreadyVisited=new Set(demoGame.visitedPlaces||[]);
  const days=Number(state.settings.days)||5;
  const reachKm=days===3?1200:days===5?2200:3200;
  const candidates=pool.filter(item=>item.nodeId!==startNode.id&&!alreadyVisited.has(item.id)&&Number.isFinite(item.lat)&&Number.isFinite(item.lon)&&distanceKm(startNode,item)<=reachKm);
  const distant=candidates.filter(item=>distanceKm(startNode,item)>=80);
  demoGame.score=0;
  demoGame.scoreFinished=false;
  demoGame.scoreStatus=null;
  demoGame.scoreStartedAt=demoGame.minutes;
  demoGame.scoreDeadline=demoGame.scoreStartedAt+((Number(state.settings.days)||5)-1)*1440+18*60;
  demoGame.scoreVisitedStations=[startNode.id];
  demoGame.scoreVisitedRestaurants=[];
  demoGame.scoreSeasonalVisits=[];
  demoGame.scoreRecentMissionKeys=[];
  demoGame.scoreDestinationPool=candidates.map(item=>item.id);
  demoGame.scoreCompletedDestinations=[];
  demoGame.scoreMissions=[];
  demoGame.scoreMissionHistory=[];
  demoGame.scoreDestinations=pickScoreTargets(distant.length>=3?distant:candidates,3);
  ensureScoreMissionSlots(startNode);
}
function getScoreMissionProgress(mission){
  const visited=new Set(demoGame.visitedPlaces||[]);
  if(mission.type==="seasonal_attractions")return (demoGame.scoreSeasonalVisits||[]).filter(item=>item.season===mission.target).length;
  if(mission.type==="region_attractions"||mission.type==="prefecture_attractions")return getScoreAttractionPool().filter(item=>visited.has(item.id)&&(mission.type==="region_attractions"?item.region===mission.target:item.prefecture===mission.target)).length;
  if(mission.type==="region_cities")return new Set(getScoreAttractionPool().filter(item=>visited.has(item.id)&&item.region===mission.target).map(item=>item.city)).size;
  if(mission.type==="different_prefectures")return new Set(getScoreAttractionPool().filter(item=>visited.has(item.id)&&item.region===mission.target).map(item=>item.prefecture)).size;
  if(mission.type==="different_regions")return new Set(getScoreAttractionPool().filter(item=>visited.has(item.id)).map(item=>item.region).filter(Boolean)).size;
  if(mission.type==="iconic_attractions")return getScoreAttractionPool().filter(item=>visited.has(item.id)&&item.source==="curated").length;
  if(mission.type==="cuisine_visits"){
    const visitedIds=new Set(demoGame.scoreVisitedRestaurants||[]),dishIds=new Set();
    Object.values(placeDataByNodeId||{}).forEach(record=>{
      const foods=[
        ...(record.restaurants||[]).map(item=>({id:item.id,cuisine:item.cuisine,dishIds:item.dishIds||[]})),
        ...(record.attractions||[]).filter(item=>item.category==="食文化体験").map(item=>({id:item.id,cuisine:item.cuisine||dishCatalogById?.[item.dishId]?.cuisine,dishIds:[item.dishId]}))
      ];
      foods.filter(item=>item.cuisine===mission.target&&visitedIds.has(record.nodeId+":"+item.id)).forEach(item=>(item.dishIds||[]).forEach(id=>{if(id)dishIds.add(id);}));
    });
    return dishIds.size;
  }
  const travelLog=Array.isArray(demoGame.travelLog)?demoGame.travelLog:[];
  if(mission.type==="transport_rides")return travelLog.filter(item=>item.type==="transport").length;
  if(mission.type==="transport_modes"){
    return new Set(travelLog.filter(item=>item.type==="transport").map(item=>item.mode==="shinkansen"?"rail":item.mode).filter(Boolean)).size;
  }
  if(mission.type==="lodging_stays")return travelLog.filter(item=>item.type==="lodging").reduce((sum,item)=>sum+Math.max(1,Math.floor((Number(item.durationMinutes)||0)/1440)),0);
  if(mission.type==="lodging_types")return new Set(travelLog.filter(item=>item.type==="lodging").map(item=>item.lodgingType).filter(Boolean)).size;
  if(mission.type==="line_stations")return mission.stationIds.filter(id=>(demoGame.scoreVisitedStations||[]).includes(id)).length;
  return 0;
}
function ensureScoreMissionSlots(startNode=null){
  if(state.mode!=="score")return;
  if(!Array.isArray(demoGame.scoreMissions))demoGame.scoreMissions=[];
  const node=startNode||transportNodes.find(item=>item.id===demoGame.station?.id)||transportNodes.find(item=>item.id===demoGame.startNodeId);
  const desired={easy:2,normal:2,hard:1};
  const seen=new Set();
  demoGame.scoreMissions=demoGame.scoreMissions.filter(mission=>{
    if(!mission||mission.completed||mission.type==="seasonal_attractions")return false;
    if(!desired[mission.difficulty]||seen.has(mission.key))return false;
    seen.add(mission.key);
    return true;
  });
  Object.entries(desired).forEach(([difficulty,count])=>{
    let current=demoGame.scoreMissions.filter(item=>item.difficulty===difficulty).length;
    while(current<count){
      const mission=createScoreMission(difficulty,node);
      if(!mission)break;
      demoGame.scoreMissions.push(mission);
      current++;
    }
  });
}
function updateScoreMissions(){
  if(state.mode!=="score"||!Array.isArray(demoGame.scoreMissions))return [];
  const newlyCompleted=[];
  for(const mission of [...demoGame.scoreMissions]){
    if(mission.completed)continue;
    mission.progress=getScoreMissionProgress(mission);
    if(mission.progress<mission.targetCount)continue;
    mission.completed=true;
    if(typeof recordTravelLog==="function")recordTravelLog("event",{title:"ミッション達成",detail:mission.title,eventType:"mission"});
    const points=SCORE_POINTS[mission.difficulty]||0;
    demoGame.score=(demoGame.score||0)+points;
    demoGame.scoreMissionHistory=demoGame.scoreMissionHistory||[];
    demoGame.scoreMissionHistory.push({title:mission.title,difficulty:mission.difficulty,points});
    newlyCompleted.push({title:mission.title,difficulty:mission.difficulty,points});
  }
  ensureScoreMissionSlots();
  return newlyCompleted;
}
function showScoreMissionClear(missions,returnAction=renderStationScreen){
  if(!Array.isArray(missions)||!missions.length)return;
  playMissionClearSound();
  const rows=missions.map(mission=>'<article class="score-mission-clear-item"><span class="score-difficulty score-'+escapeGameText(mission.difficulty)+'">'+escapeGameText(String(mission.difficulty||"").toUpperCase())+'</span><div><strong>'+escapeGameText(mission.title)+'</strong><small>ミッション達成！</small></div><b>+'+Number(mission.points||0).toLocaleString("ja-JP")+' pt</b></article>').join("");
  const total=missions.reduce((sum,mission)=>sum+Number(mission.points||0),0);
  renderGameFrame("ミッション達成",'<div class="game-panel score-mission-clear-panel"><span class="mission-tag">MISSION CLEAR</span><h2>ミッション達成！</h2><p>おめでとう！以下のミッションをクリアしました。</p><div class="score-mission-clear-list">'+rows+'</div><p class="score-mission-clear-total">獲得ポイント：<strong>+'+total.toLocaleString("ja-JP")+' pt</strong></p><button class="game-main-button" id="mission-clear-continue" type="button">旅を続ける</button></div>',"旅を続ける",returnAction);
  $("#mission-clear-continue")?.addEventListener("click",returnAction);
}
function recordScoreStationVisit(node){
  if(state.mode!=="score"||!node)return [];
  demoGame.scoreVisitedStations=Array.from(new Set([...(demoGame.scoreVisitedStations||[]),node.id]));
  return updateScoreMissions();
}
function completeScoreDestination(placeId){
  if(state.mode!=="score")return null;
  const targets=demoGame.scoreDestinations||[];
  const target=targets.find(item=>item.id===placeId);
  if(!target)return null;
  demoGame.score+=SCORE_POINTS.destination;
  demoGame.scoreCompletedDestinations=Array.from(new Set([...(demoGame.scoreCompletedDestinations||[]),placeId]));
  demoGame.scoreDestinations=targets.filter(item=>item.id!==placeId);
  const completed=new Set([...(demoGame.scoreCompletedDestinations||[]),...(demoGame.visitedPlaces||[])]);
  const currentNode=transportNodes.find(node=>node.id===demoGame.station?.id);
  const remainingMinutes=Math.max(0,(demoGame.scoreDeadline||0)-demoGame.minutes);
  const remainingDays=Math.max(1,Math.ceil(remainingMinutes/1440));
  const reachKm=remainingDays<=1?450:remainingDays===2?900:remainingDays<=3?1200:remainingDays<=5?2200:3200;
  const remaining=getScoreAttractionPool().filter(item=>!completed.has(item.id)&&!demoGame.scoreDestinations.some(destination=>destination.id===item.id)&&currentNode&&distanceKm(currentNode,item)<=reachKm);
  const next=pickScoreTargets(remaining,1);
  if(next.length)demoGame.scoreDestinations.push(next[0]);
  playMissionClearSound();
  return {mode:"score",name:target.name,prefecture:target.prefecture,points:SCORE_POINTS.destination,nextName:next[0]?.name||"",nextNodeName:next[0]?.nodeName||""};
}
function getScoreMissionTargetPlaces(mission){
  if(!mission)return [];
  const pool=getScoreAttractionPool();
  if(mission.type==="region_attractions"||mission.type==="region_cities"||mission.type==="different_prefectures")return pool.filter(item=>item.region===mission.target);
  if(mission.type==="prefecture_attractions")return pool.filter(item=>item.prefecture===mission.target);
  if(mission.type==="iconic_attractions")return pool.filter(item=>item.source==="curated");
  return [];
}
function isScoreMissionTargetPlace(placeId){
  if(state.mode!=="score"||!placeId)return false;
  return (demoGame.scoreMissions||[]).some(mission=>!mission.completed&&["region_attractions","prefecture_attractions","iconic_attractions","region_cities","different_prefectures"].includes(mission.type)&&getScoreMissionTargetPlaces(mission).some(item=>item.id===placeId));
}
function normalizeScoreAttackMissions(){
  if(state.mode!=="score")return;
  if(!Array.isArray(demoGame.scoreMissions))demoGame.scoreMissions=[];
  ensureScoreMissionSlots();
}
function renderScoreAttackPanel(){
  if(state.mode!=="score")return "";
  const missionRows=(demoGame.scoreMissions||[]).map(mission=>{
    const progress=getScoreMissionProgress(mission);
    const targetPlaces=getScoreMissionTargetPlaces(mission);
    const targetNames=targetPlaces.map(item=>item.name+"（"+item.nodeName+"）");
    const targetList=targetNames.length?'<details class="score-mission-target-details"><summary>対象観光地を見る（'+targetNames.length+'か所）</summary><small class="score-mission-target-list">'+targetNames.map(escapeGameText).join("、")+'</small></details>':"";
    return '<div class="score-mission-row"><span class="score-difficulty score-'+mission.difficulty+'">'+mission.difficulty.toUpperCase()+'</span><div><strong>'+escapeGameText(mission.title)+'</strong><small>'+escapeGameText(mission.description)+'</small>'+targetList+'</div><b>'+progress+'/'+mission.targetCount+'</b></div>';
  }).join("");
  const destinationRows=(demoGame.scoreDestinations||[]).map((item,index)=>{
    return '<div class="score-destination-row"><span>'+(index+1)+'</span><div><strong>'+escapeGameText(item.name)+'</strong><small>'+escapeGameText(item.prefecture)+'・'+escapeGameText(item.nodeName)+'</small></div><b>+500</b></div>';
  }).join("");
  const remaining=Math.max(0,(demoGame.scoreDeadline||0)-demoGame.minutes);
  return '<section class="game-panel score-attack-panel"><div class="score-panel-heading"><div><span class="mission-tag">SCORE ATTACK</span><h2>スコア '+(demoGame.score||0).toLocaleString("ja-JP")+' pt</h2></div><div class="score-remaining"><strong>'+Math.ceil(remaining/1440)+'日</strong><small>残り</small></div></div><h3>目的地（達成で各500pt）</h3>'+destinationRows+'<h3>ミッション</h3>'+missionRows+'<button class="game-outline-button score-retire-button" id="score-retire" type="button">リタイアする</button></section>';
}
function finishScoreAttack(status){
  if(state.mode!=="score"||demoGame.scoreFinished)return;
  demoGame.scoreFinished=true;
  demoGame.scoreStatus=status;
  if(status==="completed")playGameClearSound();
  const record={id:"score-"+Date.now(),finishedAt:new Date().toISOString(),status:status,score:Number(demoGame.score)||0,days:Number(state.settings.days)||5,money:Number(demoGame.money)||0,visitedCount:(demoGame.visitedPlaces||[]).length,startNode:demoGame.startNodeId,finalNode:demoGame.station?.id,elapsedMinutes:Math.max(0,demoGame.minutes-(Number(demoGame.scoreStartedAt)||0)),visitedPlaces:(demoGame.visitedPlaces||[]).slice(),visitedStations:(demoGame.scoreVisitedStations||[]).slice(),visitedRestaurants:(demoGame.scoreVisitedRestaurants||[]).slice(),visitedRestaurantCount:(demoGame.scoreVisitedRestaurants||[]).length,visitedStationCount:(demoGame.scoreVisitedStations||[]).length,completedMissionCount:(demoGame.scoreMissionHistory||[]).length,completedDestinations:(demoGame.scoreCompletedDestinations||[]).slice(),missionHistory:(demoGame.scoreMissionHistory||[]).slice(),retired:status==="retired"};
  saveCompletedTravelRecord({
    ...record,
    status:status==="completed"?"completed":status,
    mode:"score",modeLabel:"スコアアタック",
    endReason:status,
    score:record.score,completedMissionCount:record.completedMissionCount,
    visitedStations:record.visitedStations,visitedRestaurants:record.visitedRestaurants,
    visitedRestaurantCount:record.visitedRestaurantCount,visitedStationCount:record.visitedStationCount,
    completedDestinations:record.completedDestinations,missionHistory:record.missionHistory,
    elapsedMinutes:record.elapsedMinutes
  });
  if(status!=="retired"){
    try{
      const records=JSON.parse(localStorage.getItem(SCORE_RECORDS_KEY)||"[]");
      records.push(record);
      localStorage.setItem(SCORE_RECORDS_KEY,JSON.stringify(records.slice(-100)));
    }catch(error){console.warn("スコア記録を保存できませんでした:",error);}
  }
  tripInProgress=false;
  localStorage.removeItem(SAVE_KEY);
  updateResumeButton();
  const title=status==="retired"?"スコアアタックをリタイアしました":status==="exhausted"?"体力切れでゲームオーバー":status==="bankrupt"?"所持金切れでゲームオーバー":"スコアアタック終了！";
  const label=status==="retired"?"RETIRED":status==="exhausted"||status==="bankrupt"?"GAME OVER":"TIME UP";
  const explanation=status==="retired"?"旅行記録には保存しました。ランキングには登録されません。":status==="exhausted"?"体力が0になったため、旅行は強制終了しました。":status==="bankrupt"?"所持金が0円になったため、旅行は強制終了しました。":"設定した旅行日数が終了しました。";
  const missionRows=record.missionHistory.map(item=>'<li>'+escapeGameText(item.title)+'（+'+Number(item.points||0).toLocaleString("ja-JP")+'pt）</li>').join("");
  setTimeout(()=>{
    renderGameFrame(title,'<div class="game-panel score-result-panel"><span class="mission-tag">'+label+'</span><h2>'+record.score.toLocaleString("ja-JP")+' pt</h2><p>旅行日数：'+record.days+'日</p><p>訪問した観光地：'+record.visitedCount+'か所</p><p>立ち寄った駅・拠点：'+record.visitedStationCount+'か所</p><p>利用した飲食店：'+record.visitedRestaurantCount+'店舗</p><p>達成ミッション：'+record.completedMissionCount+'件</p><p>残金：¥'+record.money.toLocaleString("ja-JP")+'</p><p>'+explanation+'</p>'+(missionRows?'<details><summary>達成したミッション</summary><ul>'+missionRows+'</ul></details>':'')+'<button class="game-main-button" id="score-result-home" type="button">タイトル画面へ</button></div>',"タイトル画面へ",goHome);
    $("#score-result-home").addEventListener("click",goHome);
  },0);
}
function checkScoreAttackDeadline(){
  if(state.mode==="score"&&!demoGame.scoreFinished&&demoGame.gameOver){finishScoreAttack("exhausted");return true;}
  if(state.mode==="score"&&!demoGame.scoreFinished&&Number.isFinite(demoGame.scoreDeadline)&&demoGame.minutes>=demoGame.scoreDeadline){
    finishScoreAttack("completed");
    return true;
  }
  return false;
}


async function renderScoreRecords(){
  await Promise.all([transportNodesReady,placesDataReady]);
  let records=[],legacy=[],legacyExhausted=[];
  try{const saved=JSON.parse(localStorage.getItem("tabisuru-travel-records-v1")||"[]");records=Array.isArray(saved)?saved:[];}catch(error){}
  try{const saved=JSON.parse(localStorage.getItem(SCORE_RECORDS_KEY)||"[]");legacy=Array.isArray(saved)?saved:[];}catch(error){}
  try{const saved=JSON.parse(localStorage.getItem("tabisuru-exhausted-trips-v1")||"[]");legacyExhausted=Array.isArray(saved)?saved:[];}catch(error){}
  const merged=new Map();
  [...legacy,...legacyExhausted,...records].forEach(record=>{if(record&&record.id)merged.set(record.id,record);});
  records=Array.from(merged.values()).sort((a,b)=>new Date(b.finishedAt||0)-new Date(a.finishedAt||0)).slice(0,50);
  const attractionNames=new Map(getScoreAttractionPool().map(item=>[item.id,item.name]));
  const modeOf=record=>record.mode||((record.score!==undefined)?"score":"free");
  const modeLabelOf=record=>record.modeLabel||({free:"フリーモード",flag:"フラッグモード",score:"スコアアタック"}[modeOf(record)]||"旅行");
  const statusLabel=record=>({completed:"旅行終了",cleared:"クリア",exhausted:"体力切れ",retired:"リタイア"}[record.status]||"終了");
  const renderCards=list=>list.map(record=>{
    const date=record.finishedAt?new Date(record.finishedAt).toLocaleString("ja-JP"):"日時不明";
    const mode=modeLabelOf(record);
    const start=transportNodes.find(node=>node.id===record.startNode)?.name||record.startNode||"不明";
    const finish=transportNodes.find(node=>node.id===record.finalNode)?.name||record.finalNode||"不明";
    const visited=(record.visitedPlaces||[]).map(id=>attractionNames.get(id)||id);
    const stations=(record.visitedStations||[]).map(id=>transportNodes.find(node=>node.id===id)?.name||id);
    const score=Number(record.score||0);
    const targets=(record.flagTargets||[]).map(item=>item.name+"（"+(item.nodeName||item.prefecture||"")+"）");
    const missions=(record.missionHistory||[]).map(item=>item.title);
    const travelLog=(record.travelLog||[]).slice(-200);
    const logDistance=Number(record.totalDistanceKm)||travelLog.reduce((sum,item)=>sum+(Number(item.distanceKm)||0),0);
    const travelTimeline=travelLog.map(item=>{
      const typeLabel=({transport:"交通",taxi:"タクシー",attraction:"観光",meal:"食事",lodging:"宿泊",event:"イベント"})[item.type]||"記録";
      const title=item.type==="transport"||item.type==="taxi"?item.fromName+" → "+item.toName:item.type==="attraction"?item.placeName:item.type==="meal"?item.restaurant+"："+item.dish:item.type==="lodging"?item.placeName:item.title||item.detail||"イベント";
      return '<li><span>'+escapeGameText(typeLabel)+'</span><strong>'+escapeGameText(title||"")+'</strong><small>'+escapeGameText(item.date||"")+' '+escapeGameText(item.time||"")+'</small></li>';
    }).join("");
    const logDetails=travelLog.length?'<h3>旅の行程</h3><p>移動距離：約'+logDistance.toFixed(1)+'km ／ 移動 '+(record.transportHistory||[]).length+'回 ／ 食事 '+(record.foodHistory||[]).length+'回 ／ 宿泊 '+(record.lodgingHistory||[]).length+'回</p><ol class="travel-record-timeline">'+travelTimeline+'</ol>':"";
    const detail='<details><summary>旅行の詳細を表示</summary><h3>訪問した観光地</h3><p>'+escapeGameText(visited.join("、")||"記録なし")+'</p><h3>立ち寄った駅・拠点</h3><p>'+escapeGameText(stations.join("、")||"記録なし")+'</p>'+(targets.length?'<h3>フラッグ目的地</h3><p>'+escapeGameText(targets.join("、"))+'</p>':'')+(missions.length?'<h3>達成したミッション</h3><ul>'+missions.map(item=>'<li>'+escapeGameText(item)+'</li>').join("")+'</ul>':'')+logDetails+'</details>';
    const resultTitle=modeOf(record)==="score"?score.toLocaleString("ja-JP")+' pt':statusLabel(record);
    return '<article class="game-panel score-record-card"><div class="score-panel-heading"><div><span class="mission-tag">'+escapeGameText(mode)+'</span><h2>'+resultTitle+'</h2></div><strong>'+Number(record.days||0)+'日間</strong></div><p>'+date+' ／ '+statusLabel(record)+'</p><p>開始：'+escapeGameText(start)+' ／ 最終地点：'+escapeGameText(finish)+'</p><p>観光地 '+Number(record.visitedCount||0)+'か所 ／ 残金 ¥'+Number(record.money||0).toLocaleString("ja-JP")+'</p><p>所要時間：約'+Math.floor(Number(record.elapsedMinutes||0)/60)+'時間'+(Number(record.elapsedMinutes||0)%60)+'分</p>'+detail+'</article>';
  }).join("");
  showSubScreen('<h1>旅の記録</h1><p class="muted">全モードの旅行記録を新しい順に最大50件保存します。クリア・終了・リタイア・体力切れの記録を確認できます。記録から旅行を再開することはできません。</p><div class="travel-record-filter"><label for="travel-record-mode">モードで絞り込む</label><select id="travel-record-mode"><option value="all">すべてのモード</option><option value="free">フリーモード</option><option value="flag">フラッグモード</option><option value="score">スコアアタック</option></select></div><div id="travel-record-results">'+(records.length?renderCards(records):'<div class="panel"><p>旅行の記録はまだありません。</p></div>')+'</div>');
  const filter=document.querySelector("#travel-record-mode");
  const results=document.querySelector("#travel-record-results");
  filter?.addEventListener("change",()=>{
    const selected=filter.value;
    const filtered=selected==="all"?records:records.filter(record=>modeOf(record)===selected);
    results.innerHTML=filtered.length?renderCards(filtered):'<div class="panel"><p>このモードの旅行記録はまだありません。</p></div>';
  });
}

async function renderScoreRanking(){
  await transportNodesReady;
  let records=[];
  try{
    const saved=JSON.parse(localStorage.getItem(SCORE_RECORDS_KEY)||"[]");
    records=Array.isArray(saved)?saved:[];
  }catch(error){
    console.warn("ランキングを読み込めませんでした:",error);
  }
  const ranked=records
    .filter(record=>record.status!=="retired"&&!record.retired&&Number.isFinite(Number(record.score)))
    .sort((a,b)=>{
      const scoreDiff=Number(b.score)-Number(a.score);
      if(scoreDiff)return scoreDiff;
      const statusDiff=Number(Boolean(a.retired||a.status==="retired"))-Number(Boolean(b.retired||b.status==="retired"));
      if(statusDiff)return statusDiff;
      return new Date(a.finishedAt||0)-new Date(b.finishedAt||0);
    })
    .slice(0,20);
  const cards=ranked.map((record,index)=>{
    const retired=Boolean(record.retired||record.status==="retired");
    const date=record.finishedAt?new Date(record.finishedAt).toLocaleDateString("ja-JP"):"日時不明";
    const start=transportNodes.find(node=>node.id===record.startNode)?.name||record.startNode||"不明";
    return '<article class="game-panel score-record-card ranking-record-card"><div class="score-panel-heading"><div><span class="mission-tag">'+(retired?"途中リタイア":record.status==="exhausted"?"体力切れ":"完走")+'</span><h2><span class="ranking-place">'+(index+1)+'位</span> '+Number(record.score||0).toLocaleString("ja-JP")+' pt</h2></div><strong>'+Number(record.days||0)+'日間</strong></div><p>'+date+' ／ 開始：'+escapeGameText(start)+'</p><p>観光地 '+Number(record.visitedCount||0)+'か所 ／ 残金 ¥'+Number(record.money||0).toLocaleString("ja-JP")+'</p></article>';
  }).join("");
  const best=ranked.length?Number(ranked[0].score||0).toLocaleString("ja-JP")+" pt":"—";
  showSubScreen('<h1>ランキング</h1><p class="muted">この端末に保存されたスコアアタックの上位20件です。</p><div class="game-panel ranking-summary"><span>自己ベスト</span><strong>'+best+'</strong><small>記録 '+records.length+'件</small></div>'+(cards?'<div class="score-record-list">'+cards+'</div>':'<div class="panel"><p>ランキングはまだありません。スコアアタックに挑戦して記録を作ろう！</p></div>'));
}
