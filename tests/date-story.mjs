// Run real date storage, scene submission, retry and replay routines offline.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const read=file=>readFileSync(new URL("../"+file,import.meta.url),"utf8");
const html=read("index.html"),lead=html.includes('data-phone="1128"')?"monster":"chen";
const part=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)+1));
const source=[
  read("assets/date-story.js"),read("assets/date-writing.js"),
  html.match(/  function lineMaydayCharacterId[^\n]+/)[0],
  part("  function dateBaseKey()","  function crossSurfaceRecallScore("),
  part("  function archiveDateScene(","  function dateRelationshipMemoryKey("),
  part("  function dateWritingPreference(","  function renderDateApp("),
  part("  function dateOpeningMismatch(","  async function requestDateCompletion("),
  part("  async function sendDateTurn(","  const DRAW_GAME_STORAGE_KEY"),
  "({key:dateStorageKey,send:sendDateTurn,archive:archiveDateScene,finish:finishDateScene,open:openDateApp,history:readDateHistoryRecords,prepare:DateStory.prepare})"
].join("\n");
function phone(){
  const local=new Map(),calls=[],responses=[],updates=[];
  const ctx={scope:"player:a",story:"one",rolePlayerScope:()=>ctx.scope,lineOwnedScopes:()=>[ctx.scope],
    lineOwnsExperience:owner=>owner===ctx.scope,lineStoryStorageKey:k=>k+ctx.story,lineStoryMemoryResetAt:()=>0,
    localStorage:{getItem:key=>local.get(ctx.story+key)??null,setItem:(key,value)=>local.set(ctx.story+key,value),removeItem:key=>local.delete(ctx.story+key)},
    activeApp:"date",dateScene:null,dateHistoryView:"scene",datePending:null,dateNavState:{},dateReplayRecord:null,
    LINE_CHARACTERS:[{id:lead},{id:"masa"}],lineHistoryLoaded:true,lineStore:{chats:{}},lineOwnedRows:()=>[],
    lineApiRequestContext:async()=>({}),lineExperience:()=>"",hydrateLineCallHistory:async()=>{},
    buildLineCrossSurfaceMemoryContext:()=>"",lineDisplayNameFor:id=>id,lineCanonicalCharacterNameFor:id=>id,
    getLineDeviceDateTime:()=>({}),lineStorySettingsForApi:()=>({}),lineStoryForReply:()=>({}),
    lineChenMemoriesForPrompt:()=>[],lineMonsterMemoriesForPrompt:()=>[],buildDateRelationshipMemoryPayload:()=>({}),
    saveDateRelationshipUpdates:(s,u)=>updates.push(u.sceneSummary),rememberDateInLine(){},renderDateApp(){},
    requestDateCompletion:async body=>{
      calls.push(JSON.parse(JSON.stringify(body)));
      const reply=responses.shift();
      return {reply,relationshipUpdates:{sceneSummary:reply}};
    },
    showToast:msg=>assert.fail(msg)};
  const api=runInNewContext(source,ctx);
  function start(place="電影院",ids=[lead]){
    ctx.dateNavState={};
    return ctx.dateScene={key:api.key(),roleOwner:ctx.scope,id:ids[0],ids,place,mode:ids.length===1?"solo":"outing",turns:[],draft:"",createdAt:Date.now()};
  }
  async function send(entry,...replies){
    responses.push(...replies);
    await api.send(ctx.dateScene,entry);
    assert.equal(responses.length,0,ctx.dateNavState.error);
  }
  return {api,ctx,send,start,calls,updates};
}
const old="電影院外的雨停了，海報上一小片金色的光落在他的指尖。他站在牆邊，試著將蓋歪的印章補成一艘小船，問妳有沒有帶筆。";
const fresh="影廳的燈才剛熄滅，沒有對白的預告片便亮了起來，他瞇起眼睛。";
test("fresh situation for all six locations and custom places, even when revisiting with a different cast",()=>{
  const {api,start}=phone();
  for(const place of ["士林夜市","饒河街夜市","電影院","花蓮","墾丁","環島旅行","海邊書店"]){
    const history=[];
    for(let i=0;i<10;i++){
      const scene=start(place,i%2?[lead]:[lead,"masa"]);
      const a=api.prepare(scene,scene.ids,history,r=>r.ids);
      assert(!history.slice(0,5).some(r=>r.storyRoute.event===a.route.event));
      assert.notEqual(a.route.motive,history[0]?.storyRoute.motive);
      assert.match(a.direction(""),/這次的起因/);
      history.unshift({...scene,storyRoute:a.route,archiveId:"saved"+i});
    }
    assert.equal(new Set(history.slice(-8).map(r=>r.storyRoute.event)).size,8);
  }
});
test("archive, revisit, reject a reworded opening, reopen and follow this visit through later turns",async()=>{
  const {api,start,ctx,send,calls,updates}=phone();
  const first=start();
  await send("",old);
  const archived=api.archive(first);
  assert(api.finish(first));
  assert.deepEqual(archived.storyRoute,first.storyRoute);
  const current=start();
  await send("","換個角度，"+old.replaceAll("，","。"),fresh);
  assert.equal(calls.length,3);assert.notDeepEqual(current.storyRoute,first.storyRoute);
  assert.notEqual(calls[1].messages[0].content,calls[0].messages[0].content);
  assert.notEqual(calls[1].messages[0].content,calls[2].messages[0].content);
  assert(!JSON.stringify(calls[2]).includes("小船"));
  assert.deepEqual(updates,[old,fresh]);assert.equal(current.turns.length,1);
  ctx.dateScene=null;api.open();
  assert.deepEqual(ctx.dateScene.storyRoute,current.storyRoute);
  await send("我想先去聽音樂",old,"他收起了電影場刊，帶妳往試聽區走去。");
  assert.equal(calls.length,5);assert.equal(ctx.dateScene.turns.length,3);
  for(const packet of calls.slice(-2)){
    assert(packet.messages.some(m=>m.content===fresh));
    assert.match(packet.messages.at(-1).content,/這次約會的續篇/);
    assert.match(packet.messages.at(-1).content,/我想先去聽音樂/);
    assert.doesNotMatch(JSON.stringify(packet),/這次的起因|小船|storyRoute/);
  }
  assert.equal(updates.length,3);
  assert.equal(api.history()[0].turns.length,1);assert.equal(api.history()[0].turns[0].content,old);
  for(let i=0;i<6;i++)ctx.dateScene.turns.push({role:"user",content:"往前"+i},{role:"assistant",content:"這次的風景"+i});
  ctx.dateScene.memoryNotes=Array.from({length:8},(_,i)=>"新故事線索"+i);
  await send("去窗邊看看","窗外的天空浮現一道彩虹");
  const tail=calls.at(-1).messages.at(-1).content;
  assert(tail.includes(fresh));assert.match(tail,/新故事線索1/);
  assert.match(tail,/我想先去聽音樂/);assert.match(tail,/去窗邊看看/);assert.doesNotMatch(tail,/小船/);
});
test("a second repetition leaves the current progress and unsent input intact",async()=>{
  const {start,send,ctx,updates,calls}=phone();
  const scene=start();
  await send("",fresh);
  const route=scene.storyRoute;
  await send("等等我",fresh,fresh);
  assert.equal(calls.length,3);
  assert.equal(scene.draft,"等等我");assert.equal(scene.turns.length,1);
  assert.deepEqual(scene.storyRoute,route);assert.deepEqual(updates,[fresh]);
  assert.match(ctx.dateNavState.error,/太相似/);
});
test("private passages never supply an exclusion for another audience, place, project, story or player",async()=>{
  const {start,api,ctx,send}=phone();
  const scene=start();
  await send("",old);const prior=api.archive(scene);
  const compare=(ids,records)=>api.prepare(start("電影院",ids),ids,records,r=>r.ids).repeated(old);
  assert(compare([lead],[prior]));assert(!compare([lead,"masa"],[prior]));
  assert(compare([lead,"masa"],[{...prior,ids:["masa",lead]}]));
  for(const patch of [{roleOwner:"player:b"},{place:"公園"},{key:"other-project"}]){
    assert(!compare([lead],[{...prior,...patch}]));
  }
  ctx.story="two";assert.equal(api.history().length,0);
  ctx.story="one";ctx.scope="player:b";assert.equal(api.history().length,0);
  ctx.scope="player:a";assert.equal(api.history().length,1);
});
test("existing saves with no situation continue their own story, without starting a new event",async()=>{
  const {start,send,calls}=phone();
  const scene=start("咖啡廳");scene.turns.push({role:"assistant",content:"店裡只剩一桌空位"});
  await send("那我坐窗邊","窗邊的木椅輕輕響了一聲");
  assert.equal(calls.length,1);assert(!scene.storyRoute);
  assert.match(JSON.stringify(calls[0]),/店裡只剩一桌空位/);
  assert.doesNotMatch(JSON.stringify(calls[0]),/起因是/);
});

test("a new scene seed is not sent again, early choices survive long visits, repeated questions are caught",async()=>{
  const {api,ctx,start,send,calls,updates}=phone();
  const scene=start("海邊");
  await send("","他翻了翻飲料單，往妳那邊推了一點。「妳想喝什麼？」");
  await send("我要無糖紅茶，不要加冰。","他用筆指著水杯，輕輕碰了碰桌角。「那妳想喝點什麼呀？」","他把無糖紅茶那行圈起來，特別在旁邊註明去冰。");
  assert.equal(calls.length,3);assert.equal(updates.length,2);
  const retry=calls.at(-1).messages.at(-1).content;
  assert.match(retry,/已經得到回應/);assert.match(retry,/無糖紅茶/);
  assert.match(calls[0].messages[0].content,/本次互動的靈感/);
  assert.doesNotMatch(retry,/本次互動的靈感/);
  for(let i=0;i<27;i++)scene.turns.push({role:"user",content:"看看風景"+i},{role:"assistant",content:"海邊有海鳥飛過"+i,summary:"我們沿海邊散步"+i});
  const question="他揚起眉毛。「妳想要喝什麼？」";
  const a=api.prepare(scene,scene.ids,[],r=>r.ids,"還記得我選的飲料嗎？");
  assert.match(a.direction("還記得我選的飲料嗎？"),/無糖紅茶/);
  assert.match(a.askedAgain(question),/無糖紅茶/);
  assert.equal(a.askedAgain("他朝街邊看了一眼。「妳想吃什麼？」"),"");
  assert.equal(api.prepare(scene,scene.ids,[],r=>r.ids,"剛剛沒聽清楚，再問一次").askedAgain(question),"");
  await send("剛才我點的飲料呢？",question,"杯身沒有水珠，他把去冰的紅茶挪到妳伸手就碰得到的位置。");
  assert.match(calls.at(-1).messages.at(-1).content,/不要加冰/);
  assert.equal(ctx.dateScene.turns.length,59);
  assert.equal(updates.length,3);
});
test("a short first scene checkpoints before a second request and publishes the complete result exactly once",async()=>{
  const {api,start,send,ctx,calls,updates}=phone();
  const scene=start("海邊");
  const steps=[{dateDraft:{paragraphs:[{kind:"narration",text:"影子"}],count:720,minimum:800},autoExtend:true,
      relationshipUpdates:{sceneSummary:"杯子放好了"}},
    {reply:"日光從影子裡透出來",extended:true,relationshipUpdates:{sceneSummary:"不得再結算"}}];
  ctx.requestDateCompletion=async body=>{
    calls.push(structuredClone(body));
    if(calls.length===2){
      assert.equal(scene.turns.length,0);assert.equal(updates.length,0);
      assert.equal(scene.unfinished.count,720);
      assert.deepEqual(body.dateFill,[{kind:"narration",text:"影子"}]);
      assert.doesNotMatch(JSON.stringify(body),/杯子放好了/);
    }
    return steps.shift();
  };
  await send("");
  assert.equal(calls.length,2);
  assert(!scene.unfinished);
  assert.equal(scene.turns.length,1);assert.deepEqual(updates,["杯子放好了"]);
  assert.equal(scene.turns[0].summary,"杯子放好了");
  assert(api.archive(scene));
  assert.doesNotMatch(JSON.stringify(api.history()),/unfinished|不得再結算|dateFill/);
});
test("lost expansion resumes after reload without resending the action, and cannot cross scenes or players",async()=>{
  const {start,api,ctx,calls,updates}=phone();
  const scene=start("小書店");
  scene.turns=[{role:"assistant",content:"他捧著一本書"}];
  const entry="我想買那本詩集";
  const draft={paragraphs:[{kind:"narration",text:"詩集"}],count:990,minimum:1200};
  ctx.requestDateCompletion=async body=>{
    calls.push(JSON.parse(JSON.stringify(body)));
    if(calls.length===1)return {dateDraft:draft,autoExtend:true,relationshipUpdates:{sceneSummary:"只記一次"}};
    if(calls.length===2)throw Error("掉線");
    return {reply:"他把詩集翻到書籤那一頁",extended:true};
  };
  await api.send(scene,entry);
  assert.equal(scene.turns.length,1);assert.equal(updates.length,0);assert.equal(scene.draft,entry);
  assert.equal(scene.unfinished.count,990);
  ctx.dateScene=null;api.open();const next=ctx.dateScene;
  assert.equal(next.unfinished.count,990);
  ctx.scope="player:b";await api.send(next,entry);assert.equal(calls.length,2);
  ctx.scope="player:a";ctx.dateScene=null;api.open();
  await api.send(ctx.dateScene,entry);
  assert.equal(calls.length,3);assert.deepEqual(calls[2].dateFill,draft.paragraphs);
  assert.equal(calls[2].dateWriting.length,"long");
  assert.equal(ctx.dateScene.turns.length,3);assert.equal(ctx.dateScene.turns[1].content,entry);
  assert.deepEqual(updates,["只記一次"]);
  assert(!ctx.dateScene.unfinished);
});
test("changing an unfinished action discards only its own unpublished draft",async()=>{
  const {start,api,ctx,calls,updates}=phone();
  const scene=start("花園");scene.turns=[{role:"assistant",content:"一朵花落下來"}];
  ctx.requestDateCompletion=async body=>{
    calls.push(JSON.parse(JSON.stringify(body)));
    return calls.length===1?{dateDraft:{paragraphs:[{kind:"narration",text:"未採用的回答"}],count:650,minimum:800},
      autoExtend:false,relationshipUpdates:{sceneSummary:"未採用的回憶"}}:
      {reply:"妳留在了長椅旁",relationshipUpdates:{sceneSummary:"坐下休息"}};
  };
  await api.send(scene,"我先走了");assert(scene.unfinished);
  await api.send(scene,"我想坐一下");
  assert(!calls[1].dateFill);assert.doesNotMatch(JSON.stringify(calls[1]),/未採用/);
  assert.equal(scene.turns.length,3);assert.deepEqual(updates,["坐下休息"]);
});
test("long scenes are preserved in replay and do not leak private notes into shared visits",async()=>{
  const {start,api,send}=phone();
  const scene=start("山邊",[lead,"masa"]);
  const long="遠方的山".repeat(1000)+"看得到的最後一句";
  await send("",long);
  assert(api.archive(scene));
  assert.equal(api.history()[0].turns[0].content,long);
  scene.memoryNotes=Array(12).fill("LEGACY_PRIVATE");
  scene.linePersonal=undefined;scene.turns.push(...Array.from({length:14},(_,i)=>({role:"user",content:"風景"+i})));
  const prompt=api.prepare(scene,scene.ids,[],r=>r.ids).direction("還記得嗎");
  assert.doesNotMatch(prompt,/LEGACY_PRIVATE/);
});

test("changing the active year, character settings or uploaded story invalidates only unpublished prose",async()=>{
  for(const change of ["year","persona","file"]){
    const {start,api,ctx,calls,updates}=phone();
    const scene=start("海邊");
    scene.turns.push({role:"assistant",content:"觀景台上的兩個人"});
    const settings={currentStoryYear:1997,monsterPersona:"美術社",characterVersionNotes:"美術社"};
    const docs=[{name:"本線",text:"海邊的畫室"}];
    ctx.lineStoryForReply=ctx.lineStorySettingsForApi=()=>({...settings});
    ctx.lineApiRequestContext=async()=>({uploadedDocuments:structuredClone(docs)});
    ctx.requestDateCompletion=async body=>{
      calls.push(structuredClone(body));
      return calls.length===1?{dateDraft:{paragraphs:[{kind:"narration",text:"舊草稿"}],count:699,minimum:800},autoExtend:false,
        relationshipUpdates:{sceneSummary:"舊設定"}}:{reply:"他在海岸邊打開一盒顏料。",relationshipUpdates:{sceneSummary:"打開了顏料"}};
    };
    await api.send(scene,"我想看");
    assert(scene.unfinished);
    if(change==="year")settings.currentStoryYear=2005;
    if(change==="persona")settings.characterVersionNotes=settings.monsterPersona="話劇社";
    if(change==="file")docs[0].text="海邊的教室";
    await api.send(scene,"我想看");
    assert(!calls[1].dateFill);assert(!JSON.stringify(calls[1]).includes("舊草稿"));
    assert.equal(scene.turns[0].content,"觀景台上的兩個人");
    assert.equal(scene.turns.length,3);assert.deepEqual(updates,["打開了顏料"]);
  }
});
