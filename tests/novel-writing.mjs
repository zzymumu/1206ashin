// UI request projection, Worker and provider adapter, all offline.
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import worker from "../worker/index.js";
const books=globalThis.NovelBooks;
const {emotions,balances,writingPreference,chapterSize,chapterTarget,completeChapter}=books;
const window={NovelBooks:books};
const script=readFileSync(new URL("../assets/novel-simulator.js",import.meta.url),"utf8");
vm.runInNewContext(script.replace("window.NovelSimulator={open,close,icon}","window.NovelSimulator={fresh,submission}"),{window,crypto});
const {fresh,submission}=window.NovelSimulator;
const prose=(count,n=8,letter="雨")=>Array.from({length:n},(_,i)=>String(i)+letter.repeat(Math.floor(count/n)+(i<count%n?1:0)-1)).join("\n");
const answer=n=>({scene:prose(n),recap:"拿到了車票",choices:["上車","留下","問路"]});
const start={turn:0,script:"在車站尋找遺失的信",mode:"off"};
const state=call=>JSON.parse(call.messages[1].content.split("本局進度與行動\n").at(-1));
function harness(t){
  const calls=[],replies=[];
  t.mock.method(globalThis,"fetch",async(url,init)=>{
    calls.push(JSON.parse(init.body));
    return Response.json({choices:[{message:{content:JSON.stringify(replies.shift())}}]});
  });
  return {calls,async send(novelSimulator,rows,status=200){
    assert.equal(replies.length,0);
    const before=calls.length;
    replies.push(...rows);
    const res=await worker.fetch(new Request("https://local.invalid/chat",{
      method:"POST",headers:{Origin:"https://zzymumu.github.io","Content-Type":"application/json"},
      body:JSON.stringify({apiConfig:{provider:"custom",baseUrl:"https://relay.example.com/v1",model:"offline",apiKey:"test-key"},
        novelSimulator,storySettings:{profile:"OUTSIDE_PROFILE"},memories:["OUTSIDE_PROFILE"]})
    }),{});
    const data=await res.json();
    assert.equal(res.status,status,data.error);
    assert.equal(calls.length-before,rows.length,"unexpected number of provider calls");
    assert.equal(replies.length,0);
    return data;
  }};
}
test("legacy settings, scoped overrides, reset and planning",()=>{
  const shelf=()=>({style:"quiet",prompt:" 保留舊稿 "});
  const legacy=writingPreference(shelf());
  assert.deepEqual(legacy,{style:"quiet",prompt:"保留舊稿",words:0,emotion:"natural",balance:"balanced"});
  const a=fresh("","提供的劇本","旅途"),b=fresh("priest");
  a.writing={...legacy,words:888,emotion:"subtle",balance:"dialogue",unknown:"ignore"};
  assert.deepEqual(submission(a,"turn",shelf).writing,{...legacy,words:888,emotion:"subtle",balance:"dialogue"});
  assert.deepEqual(submission(b,"turn",shelf).writing,legacy);
  a.writing=null;
  assert.deepEqual(submission(a,"turn",shelf).writing,legacy);
  assert(!("writing" in submission(fresh("years"),"plan",()=>assert.fail("planning read writing"))));
});
test("flexible word goals preserve usable short and long chapters, but reject fragments",()=>{
  assert.equal(chapterTarget(0),1100);
  for(const words of [0,1,49,50,299,300,500,888,1000,1500,2000,3000,3001,12000,Number.MAX_SAFE_INTEGER]){
    assert.equal(writingPreference({words}).words,words);
    assert.equal(chapterTarget(words),words||1100);
    const floor=Math.min(words||1100,50);
    const short={scene:"雨".repeat(floor-1)+" \n\u200b",heading:prose(200),recap:prose(700),choices:[prose(800)]};
    assert.equal(chapterSize(short).unique,floor-1);
    assert(!completeChapter(short,{words}));
    assert(completeChapter({scene:"雨".repeat(floor)},{words}));
  }
  for(const words of [299,500,888,1000,1500,2000,3001]){
    assert(completeChapter({scene:prose(Math.ceil(words*.8)-1,1)},{words}));
    assert(completeChapter(answer(Math.floor(words*1.2)+1),{words}));
  }
});
test("only visible prose counts and repeated sentences cannot pad the word goal",()=>{
  const sentence="售票員把手伸進抽屜裡找到了車票";
  const line=sentence+"。";
  const chapter={scene:prose(1300),views:[{text:line+"\n"+line},{text:sentence+"！\n 風🧭 \u200b"}]};
  assert.deepEqual(chapterSize(chapter),{total:3*line.length+2,unique:line.length+2,paragraphs:3});
  assert(!completeChapter(chapter));
  assert(!completeChapter({scene:prose(900),views:[{text:prose(500)},{text:""}]}));
  // A small refrain is fine. Enforce both the absolute and proportional repetition limits.
  for(const [unique,limit] of [[120,60],[300,100]]){
    for(const extra of [limit,limit+1]){
      const repeated="風".repeat(extra),other="雨".repeat(unique-extra);
      const scene=[repeated,other,repeated].join("\n");
      assert.deepEqual(chapterSize({scene}),{total:unique+extra,unique,paragraphs:2});
      assert.equal(completeChapter({scene},{words:500}),extra===limit);
    }
  }
});
test("reject bad ranges or injected choices before calling the provider",async t=>{
  const {calls,send}=harness(t);
  for(const writing of [{words:Number.MAX_SAFE_INTEGER+1},{words:false},{words:333.5},{words:-1},{words:"1000"},{words:null},{emotion:"custom"},{balance:["dialogue"]}]){
    assert.equal(writingPreference(writing),null);
    await send({...start,writing},[],400);
  }
  assert.equal(calls.length,0);
});
test("five intensities and three dialogue levels leave the prefix, action, pace and meters intact",async t=>{
  const {calls,send}=harness(t);
  const stats=[{name:"好感度",value:12,min:0,max:100}];
  const prior={...start,turn:1,mode:"custom",stats,action:"拿起車票",recent:[{scene:"火車到站了"}],pace:"slow",rewrite:1};
  for(const emotion of emotions)for(const balance of balances){
    const words=calls.length%2?299:3001;
    const writing={words,emotion:emotion.id,balance:balance.id,guide:"CLIENT_INJECTION"};
    const {chapter}=await send({...prior,writing,chapterGuide:"CLIENT_INJECTION"},[answer(words)]);
    const call=calls.at(-1),s=state(call);
    assert.deepEqual(chapter.stats,stats);
    assert.equal(chapterSize(chapter).total,words);
    assert(s.chapterGuide.includes(emotion.guide));assert(s.chapterGuide.includes(balance.guide));
    assert(s.chapterGuide.includes(words+" 字以上"));
    assert(s.chapterGuide.includes("約 "+(words===299?329:3302)+" 字"));
    assert.equal(s.pace,"slow");
    assert.equal(s.action,prior.action);assert.equal(s.number,2);assert.match(s.rewrite,/重寫同一回合/);
    assert.doesNotMatch(JSON.stringify(call),/CLIENT_INJECTION|OUTSIDE_PROFILE|至少 800 個非空白/);
    assert.deepEqual(call.messages[0],calls[0].messages[0]);
    const prefix=request=>request.messages[1].content.split('"chapterGuide":')[0];
    const {chapterGuide:currentGuide,...turn}=s;
    const {chapterGuide:firstGuide,...firstTurn}=state(calls[0]);
    assert.deepEqual(turn,firstTurn);
    assert.equal(prefix(call),prefix(calls[0]));
    assert(words===299?call.max_tokens<5500:call.max_tokens>5500);
  }
  assert.equal(calls.length,15);
});
test("one optional expansion preserves the prefix and accepts useful partial prose without changing the turn",async t=>{
  const {calls,send}=harness(t);
  const input={...start,writing:{words:500,emotion:"rich"}};
  for(const n of [400,500,601]){
    const {chapter}=await send(input,[answer(n)]);
    assert.equal(chapter.scene,answer(n).scene);
    assert(!state(calls.at(-1)).expansion);
  }
  const draft=answer(399);
  const insert="站長認得信封上的字，從口袋裡摸出一把鑰匙，帶她往寄物櫃走去。";
  const patch={insertions:[{view:"scene",before:2,text:insert}],choices:["改選項"],recap:"覆寫前情",ending:"完"};
  const {chapter}=await send(input,[draft,patch]);
  const [first,second]=calls.slice(-2);
  const {retryGuide,expansion,...sameTurn}=state(second);
  const paragraphs=draft.scene.split("\n");
  assert.deepEqual(first.messages[0],second.messages[0]);
  assert(second.messages[1].content.startsWith(first.messages[1].content.slice(0,-1)));
  assert.deepEqual(sameTurn,state(first));
  assert.deepEqual(expansion,{count:399,need:101,goal:500,sections:[{key:"scene",paragraphs}]});
  assert.match(retryGuide,/補寫/);
  assert.match(retryGuide,/399 字.*500 字.*101 字/);
  assert.doesNotMatch(JSON.stringify(second),/拿到了車票|OUTSIDE_PROFILE/);
  paragraphs.splice(2,0,insert);
  assert.equal(chapter.scene,paragraphs.join("\n"));
  assert.equal(chapterSize(chapter).unique,399+insert.length);
  assert(chapterSize(chapter).unique<500);
  assert.deepEqual(chapter.choices,draft.choices);
  assert.equal(chapter.recap,draft.recap);
  assert.equal(chapter.ending,"");
  // Even when total length exceeds 80%, duplicated lines cannot hide a shortfall.
  const duplicate=draft.scene.split("\n")[0];
  const padded={...draft,scene:draft.scene+"\n"+duplicate};
  const kept=await send(input,[padded,{insertions:[{view:"scene",before:0,text:duplicate}]}]);
  assert.equal(state(calls.at(-1)).expansion.need,101);
  assert.equal(kept.chapter.scene,padded.scene);
});
test("invalid fragments and duplicate drafts get one full repair without leaking the failed draft",async t=>{
  const {calls,send}=harness(t);
  const input={...start,writing:{words:500,emotion:"rich"}};
  const repeated=prose(300);
  const invalid=[answer(49),{...answer(600),scene:repeated+"\n"+repeated}];
  for(const row of invalid){
    const bad={...row,recap:"FAILED_DRAFT"};
    const data=await send(input,[bad,answer(399)]);
    const {retryGuide,...retry}=state(calls.at(-1));
    assert.deepEqual(retry,state(calls.at(-2)));
    assert.match(retryGuide,/片段或重複段落.*重新完整寫出第 1 章/);
    assert.doesNotMatch(JSON.stringify([calls.at(-1),data]),/FAILED_DRAFT/);
    assert.equal(data.chapter.scene,answer(399).scene);
  }
  const failed=await send(input,invalid,502);
  assert(!failed.chapter);assert.match(failed.error,/進度已保留/);assert.equal(calls.length,6);
});
test("a multi-view opening shares one total and reserves room for its extra fields",async t=>{
  const {calls,send}=harness(t);
  const field=(letter,date="2026-12-14")=>({text:prose(160,3,letter),date,time:"17:00",place:"街口"});
  const views={future:field("風","2031-12-14"),man:field("山"),woman:field("海")};
  const {chapter}=await send({book:"years",turn:0,mode:"off",cards:{g0f0:"小雲"},writing:{words:500}},[{...answer(2100),views}]);
  assert.equal(chapter.views.length,3);
  assert(completeChapter(chapter,{words:500}));
  assert.equal(calls.length,1);assert.match(state(calls[0]).chapterGuide,/多視角合計/);
  assert(calls[0].max_tokens>3000);
});

test("physical corrections use the same local chapter, choices and pace without importing date memories",async t=>{
  const {calls,send}=harness(t);
  const input={...start,turn:2,action:"我把車票拿出來",pace:"slow",writing:{words:900,emotion:"subtle"},
    recent:[{scene:"他的喉結滾動了一下。"},{scene:"喉結動了動，手中還拿著包裹。"}],recap:"火車還沒到。"};
  const wrong={...answer(875),recap:"REJECTED_DRAFT",scene:"隔著緊閉的車窗，他直接握住了妳的手。\n"+prose(875)};
  const ok={...answer(900),scene:"他推開車窗，才有辦法接過車票。\n"+prose(900)};
  const {chapter}=await send(input,[wrong,ok]);
  assert.equal(calls.length,2);assert.equal(chapter.scene,ok.scene);
  assert.deepEqual(chapter.choices,ok.choices);
  assert(calls[0].messages[0].content.includes("符合人體構造"));
  assert(state(calls[0]).reactionGuide.includes("反覆用過「喉結滾動」"));
  const {retryGuide,...retry}=state(calls[1]);
  assert.match(retryGuide,/處理阻隔/);
  assert.deepEqual(retry,state(calls[0]));assert.equal(retry.number,3);
  assert(!JSON.stringify([chapter,calls[1]]).includes("REJECTED_DRAFT"));
  assert(!JSON.stringify(calls).includes("OUTSIDE_PROFILE"));
  const blocked=await send(input,[wrong,wrong],502);
  assert(!blocked.chapter);assert.match(blocked.error,/動作仍然接不上/);
  assert.equal(calls.length,4);
});
test("literal conflicts do not block dialogue, deliberate fantasy or a feasible change in posture",async t=>{
  const {calls,send}=harness(t);
  for(const scene of ["「我又沒有第三隻手。」","他閉著雙眼，仔細聽。等他再睜開眼，才看清玻璃上的字。",
    "他們背對彼此，透過鏡子四目相交。","他恨不得自己有第三隻手。","他雙手捧著紙箱，先把它放上桌，然後轉身開門。"]){
    const row={...answer(1100),scene:scene+"\n"+prose(1100)};
    const {chapter}=await send(start,[row]);
    assert.equal(chapter.scene,row.scene);
  }
  const fantasy={...answer(1100),scene:"他伸出第三隻手拿票。\n"+prose(1100)};
  await send({...start,script:"本局主角是三頭六臂的神話角色。"},[fantasy]);
  assert.equal(calls.length,6);
});
