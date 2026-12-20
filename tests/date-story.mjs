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
  part("  function dateMemoryClean(","  function dateLineTurns("),
  part("  function archiveDateScene(","  function dateRelationshipMemoryKey("),
  part("  function dateWritingPreference(","  function renderDateApp("),
  part("  function dateOpeningMismatch(","  async function requestDateCompletion("),
  part("  async function sendDateTurn(","  const DRAW_GAME_STORAGE_KEY"),
  "({key:dateStorageKey,send:sendDateTurn,archive:archiveDateScene,finish:finishDateScene,open:openDateApp,history:readDateHistoryRecords,prepare:DateStory.prepare,facts:dateLineFacts})"
].join("\n");
function phone(){
  const local=new Map(),calls=[],responses=[],updates=[];
  const ctx={scope:"player:a",story:"one",rolePlayerScope:()=>ctx.scope,lineOwnedScopes:()=>[ctx.scope],
    lineOwnsExperience:owner=>owner===ctx.scope,lineStoryStorageKey:k=>k+ctx.story,lineStoryMemoryResetAt:()=>0,
    localStorage:{getItem:key=>local.get(ctx.story+key)??null,setItem:(key,value)=>local.set(ctx.story+key,value),removeItem:key=>local.delete(ctx.story+key)},
    hydrateLineGroupHistory:async()=>{},voomAuthorScope:()=>ctx.scope,lineVoomContextForPrompt:async()=>"",lineDatePrivateDialogue:()=>"",
    lineMemoryParts:parts=>parts.filter(Boolean).join("\n"),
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

test("each accepted chapter keeps an outcome on reload and archive, without an extra model call",async()=>{
  const {start,api,ctx,calls,updates}=phone();
  const scene=start("花蓮");
  const choice="把鑰匙還給你";
  const recap="他接回鑰匙，保管的約定已兌現。";
  const long="遠方的潮聲一步步逼近。".repeat(21)+"他們取消了週末的渡輪行程。"+"碼頭亮起黃色的燈。".repeat(16);
  const queue=[{reply:"花蓮的木門旁，他朝妳伸出手。",relationshipUpdates:{sceneSummary:"他停在木門前。"}},
    {reply:"他將鑰匙收進了上衣口袋。",relationshipUpdates:{sceneSummary:recap}},
    {reply:long}];
  ctx.requestDateCompletion=async body=>{calls.push(structuredClone(body));return queue.shift()};
  for(const line of ["",choice,"那船票怎麼辦？"])await api.send(scene,line);
  assert.equal(calls.length,3);assert.equal(updates.length,3);
  assert.equal(updates[1],recap);assert.match(updates[2],/取消了週末的渡輪行程/);
  assert.ok(updates[2].length<=180);
  ctx.dateScene=null;api.open();
  const current=ctx.dateScene;
  assert.equal(current.turns.at(-1).content,long);
  const saved=api.archive(current);assert(saved);
  const restored=api.history()[0];
  const memories=restored.turns.filter(t=>t.role==="assistant").map(t=>t.summary);
  assert.deepEqual(Array.from(memories),updates);
  assert.equal(restored.turns[1].content,choice);
  assert.equal(restored.turns.at(-1).content,long);
  assert.deepEqual(Array.from(api.facts(restored,lead)),updates.map(s=>"當時的事："+s));
});

test("long dates retain relevant early corrections, closed promises and recent full text within a fixed budget",async()=>{
  const {api,ctx,start,calls}=phone();
  const scene=start("美術館");
  scene.turns.push({role:"assistant",content:"門票背後有個章。"});
  for(let i=1;i<=120;i++){
    const action="我走到展櫃"+i;
    const content=("從窗外望出去，街上有一把把雨傘。".repeat(54))+"這是第"+i+"幅畫。";
    scene.turns.push({role:"user",content:action},{role:"assistant",content,summary:"到了第"+i+"幅畫前。"});
  }
  scene.turns[4].summary="妳約好星期六在藍色車站碰面。";
  scene.turns[10].summary="藍色車站之約已取消，兩人改約週日到圖書館。";
  scene.turns[18].summary="還欠一張明信片。";
  scene.turns[24].summary="妳把明信片交還給他，他已經收好。";
  scene.turns[56].content="車窗".repeat(200)+"銀色鑰匙藏在盆栽下"+"睡蓮".repeat(230);
  const before=JSON.stringify(scene.turns);
  const query="蓝色车站和银色钥匙的事呢？";
  const prompt=api.prepare(scene,scene.ids,[],r=>r.ids).direction(query);
  assert.match(prompt,/週日到圖書館/);assert.match(prompt,/銀色鑰匙藏在盆栽下/);
  assert.ok(prompt.indexOf("約好星期六")>=0&&prompt.indexOf("約好星期六")<prompt.indexOf("之約已取消"));
  assert.match(api.prepare(scene,scene.ids,[],r=>r.ids).direction("繼續"),/明信片交還/);
  assert.ok(prompt.length<4000);assert.equal(JSON.stringify(scene.turns),before);
  ctx.requestDateCompletion=async body=>{calls.push(structuredClone(body));return {reply:"他在燈前拆開了一本小冊子。"}};
  await api.send(scene,query);
  const packet=calls.at(-1).messages;
  assert.equal(packet.length,5);
  assert.equal(packet.at(-2).content,scene.turns.at(-3).content);
  assert.equal(packet.at(-4).content,scene.turns.at(-5).content);
  assert.match(packet.at(-1).content,/週日到圖書館/);
  assert.doesNotMatch(JSON.stringify(packet),/這是第118幅畫/);
});

test("shared chapter recall excludes private fields, unaired drafts, mixed legacy annotations and unaccepted branches",()=>{
  const {api,start}=phone();
  const scene=start("花園",[lead,"masa"]);
  scene.turns.push({role:"assistant",content:"樹下有一條長椅。",summary:"OLD_PRIVATE"});
  for(let i=0;i<5;i++)scene.turns.push({role:"user",content:"散步"+i},{role:"assistant",content:"樹影"+i});
  scene.memoryNotes=["MIXED_PRIVATE"];
  scene.unfinished={updates:{sceneSummary:"HIDDEN_DRAFT"}};
  const recall=()=>api.prepare(scene,scene.ids,[],r=>r.ids).direction("長椅");
  assert.doesNotMatch(recall(),/PRIVATE|HIDDEN_DRAFT/);
  assert.doesNotMatch(JSON.stringify(api.archive(scene)),/PRIVATE|HIDDEN_DRAFT/);
  scene.turns[0].summary="一起在長椅下找到了錢包。";
  scene.linePersonal={[lead]:{notes:["ONLY_ONE"]}};
  scene.memoryNotes=[scene.turns[0].summary];
  assert.match(recall(),/長椅下找到了錢包/);
  assert.doesNotMatch(recall(),/ONLY_ONE|HIDDEN_DRAFT/);
  const record=api.archive(scene),shared=api.facts(record,"");
  assert.deepEqual(Array.from(shared),["當時的事："+scene.turns[0].summary]);
  assert.doesNotMatch(JSON.stringify(api.facts(record,"masa")),/ONLY_ONE/);
  assert.match(JSON.stringify(api.facts(record,lead)),/ONLY_ONE/);
});

test("a missing guest is retried in place, never stored or used to restart the outing",async()=>{
  const {start,send,updates,calls,ctx}=phone();
  const scene=start(),wrong=(lead==="monster"?"阿信":"怪獸")+"走到妳身邊，把爆米花塞給妳。";
  const ok="離開那裡以後，他撐開傘，等妳踏出騎樓。";
  await send("",fresh);
  await send("出去走走",wrong,ok);
  assert.deepEqual(updates,[fresh,ok]);
  assert.equal(scene.turns.length,3);
  const retry=calls.at(-1).messages.at(-1).content;
  assert.match(retry,/出去走走/);
  assert.doesNotMatch(retry,/重新開場/);
  await send("去公園",wrong,wrong);
  assert.match(ctx.dateNavState.error,/未同行/);
  assert.equal(scene.draft,"去公園");
  assert.deepEqual(updates,[fresh,ok]);
  assert.equal(scene.turns.length,3);
});

test("in-flight date prose cannot outlive a change of year, active file, relationship or reset",async()=>{
  for(const change of ["year","file","reset",...(lead==="monster"?["relationship"]:[])]){
    const {api,ctx,start,updates}=phone();
    const id=change==="relationship"?"ashin":lead;
    ctx.LINE_CHARACTERS.push({id:"ashin"});
    const scene=start("渡口",[id]);
    scene.turns=[{role:"assistant",content:"他站在渡口邊。"}];
    let year=1997,reset=0,doc="高中的同學",relation="friends",calls=0;
    ctx.lineStoryMemoryResetAt=()=>reset;
    ctx.voomAuthorScope=()=>ctx.scope+"|"+reset;
    ctx.lineStoryForReply=ctx.lineStorySettingsForApi=()=>({currentStoryYear:year});
    ctx.loadLineAshinRelationshipStatus=()=>relation;
    ctx.lineApiRequestContext=async()=>change==="file"?{uploadedSimulatorMode:true,uploadedDocuments:[{text:doc}]}:{};
    ctx.requestDateCompletion=async()=>{
      calls++;
      if(change==="year")year=2015;
      if(change==="file")doc="大學的學妹";
      if(change==="reset")reset=Date.now()+1000;
      if(change==="relationship")relation="dating";
      return {reply:"舊設定的結果。",relationshipUpdates:{sceneSummary:"舊設定的回憶"}};
    };
    await api.send(scene,"我要搭下一班船。");
    assert.equal(calls,1);
    assert.equal(scene.turns.length,1,change);
    assert.deepEqual(updates,[]);
    assert.equal(scene.draft,"我要搭下一班船。");
    assert.equal(ctx.datePending,null);
    if(change!=="reset")assert.match(ctx.dateNavState.error,/設定/);
  }
});

test("a change of scope during a short request never starts a stale expansion",async()=>{
  const {api,ctx,start,updates}=phone();
  const scene=start("渡口");let calls=0,year=1997;
  ctx.lineStoryForReply=ctx.lineStorySettingsForApi=()=>({currentStoryYear:year});
  ctx.requestDateCompletion=async()=>{
    calls++;year=2020;
    return {dateDraft:{count:321,minimum:800,paragraphs:[{kind:"narration",text:"舊年景"}]},autoExtend:true};
  };
  await api.send(scene,"");
  assert.equal(calls,1);assert.equal(scene.unfinished,undefined);assert.deepEqual(updates,[]);
});

test("retrying a service error rechecks the player before sending again",async()=>{
  const {api,ctx,start,updates}=phone();
  const scene=start("台北車站");
  let sent=0;
  ctx.LINE_API_URL="https://offline.invalid";
  ctx.fetch=async()=>{sent++;return {ok:false,status:503,json:async()=>({retryable:true})}};
  ctx.AbortController=AbortController;ctx.clearTimeout=()=>{};
  ctx.setTimeout=(fn,ms)=>{if(ms<6000){ctx.scope="player:b";fn()}};
  runInNewContext(part("  async function requestDateCompletion(","  async function sendDateTurn("),ctx);
  await api.send(scene,"一起去散步");
  assert.equal(sent,1);assert.equal(updates.length,0);assert.equal(scene.turns.length,0);assert.equal(ctx.datePending,null);
});
