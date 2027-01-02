import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const source=fs.readFileSync(new URL("../score-attack.js",import.meta.url),"utf8");
function makeContext(){
  const transportNodes=Array.from({length:13},(_,index)=>({
    id:"n"+index,name:"駅"+index,city:"都市"+(index%4),prefecture:index<=5?"県A":index<=7?"県B":index===8?"県C":index<=10?"県D":"県E",
    region:index<=8?"甲信":index<=10?"東海":"北陸",type:"station",lat:index/100,lon:0
  }));
  const placeDataByNodeId={};
  transportNodes.slice(1).forEach((node,index)=>{
    const attractions=Array.from({length:index<8?1:2},(_,n)=>({
      id:"p"+index+"-"+n,name:"観光地"+index+"-"+n,category:"観光地",missionEligible:true,source:index<5?"curated":"auto"
    }));
    placeDataByNodeId[node.id]={
      nodeId:node.id,attractions,
      restaurants:[{id:"r"+index,cuisine:"郷土料理",dishIds:["dish"+index,"dish-extra"+index]}],
      lodging:[{lodgingType:["hotel","ryokan","guesthouse"][index%3]}]
    };
  });
  const transportRoutes=[{id:"line-a",name:"試験線",type:"rail",stops:["n1","n2","n3","n4"]}];
  const transportServices=[
    {id:"rail",routeId:"line-a",stops:["n1","n2"],mode:"rail"},
    {id:"bus",routeId:"line-a",stops:["n2","n3"],mode:"bus"},
    {id:"ferry",routeId:"line-a",stops:["n3","n4"],mode:"ferry"},
    {id:"flight",routeId:"line-a",stops:["n4","n5"],mode:"flight"}
  ];
  const demoGame={minutes:360,visitedPlaces:[],travelLog:[],scoreVisitedStations:["n0"],scoreVisitedRestaurants:[],scoreSeasonalVisits:[],scoreRecentMissionKeys:[],scoreMissions:[],scoreMissionHistory:[],station:transportNodes[0]};
  const context={
    state:{mode:"score",settings:{days:5,difficulty:"normal"}},
    demoGame,transportNodes,transportRoutes,transportServices,placeDataByNodeId,
    distanceKm:(a,b)=>Math.abs(Number(a?.lat||0)-Number(b?.lat||0))*100,
    isTownVisibleAttraction:()=>true,isYearRoundAttraction:()=>true,isMissionDestinationEligiblePlace:()=>true,
    serviceMode:service=>service.mode||"rail",recordTravelLog:(type,item)=>demoGame.travelLog.push({type,...item}),
    dishCatalogById:{}
  };
  vm.runInNewContext(source,context);
  return context;
}

test("mission pool contains varied objectives across all difficulties",()=>{
  const c=makeContext(),start=c.transportNodes[0];
  const easy=c.buildScoreMissionCandidates("easy",start);
  const normal=c.buildScoreMissionCandidates("normal",start);
  const hard=c.buildScoreMissionCandidates("hard",start);
  assert.ok(easy.length>=4,"easy mission pool should contain several choices");
  assert.ok(normal.length>=6,"normal mission pool should contain several choices");
  assert.ok(hard.length>=5,"hard mission pool should contain several choices");
  for(const pool of [easy,normal,hard])assert.equal(new Set(pool.map(item=>item.key)).size,pool.length,"candidate keys must be unique");
});

test("initial missions do not repeat and completed missions are replenished",()=>{
  const c=makeContext();
  c.initializeScoreAttack(c.transportNodes[0]);
  assert.equal(c.demoGame.scoreMissions.length,5);
  assert.equal(new Set(c.demoGame.scoreMissions.map(item=>item.key)).size,5);
  const oldId=c.demoGame.scoreMissions[0].id;
  c.demoGame.scoreMissions[0].targetCount=0;
  const cleared=c.updateScoreMissions();
  assert.equal(cleared.length,1);
  assert.equal(c.demoGame.scoreMissions.length,5);
  assert.ok(!c.demoGame.scoreMissions.some(item=>item.id===oldId));
  assert.equal(new Set(c.demoGame.scoreMissions.map(item=>item.key)).size,5);
});

test("saved duplicate missions are normalized and missing slots are filled",()=>{
  const c=makeContext();
  c.initializeScoreAttack(c.transportNodes[0]);
  c.demoGame.scoreMissions[1]={...c.demoGame.scoreMissions[0],id:"duplicate-copy"};
  c.demoGame.scoreMissions.pop();
  c.normalizeScoreAttackMissions();
  assert.equal(c.demoGame.scoreMissions.length,5);
  assert.equal(new Set(c.demoGame.scoreMissions.map(item=>item.key)).size,5);
});
