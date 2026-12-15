// UI request projection, Worker and provider adapter, all offline.
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import worker from "../worker/index.js";
const books=globalThis.NovelBooks;
const {emotions,balances,writingPreference,chapterSize,chapterBounds,completeChapter}=books;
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
    replies.push(...rows);
    const res=await worker.fetch(new Request("https://local.invalid/chat",{
      method:"POST",headers:{Origin:"https://zzymumu.github.io","Content-Type":"application/json"},
      body:JSON.stringify({apiConfig:{provider:"custom",baseUrl:"https://relay.example.com/v1",model:"offline",apiKey:"test-key"},
        novelSimulator,storySettings:{profile:"OUTSIDE_PROFILE"},memories:["OUTSIDE_PROFILE"]})
    }),{});
    const data=await res.json();
    assert.equal(res.status,status,data.error);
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
test("length applies to visible text, never summaries, labels, duplicated paragraphs or options",()=>{
  assert.equal(completeChapter(answer(799)),false);
  assert(completeChapter(answer(800)));
  for(const words of [300,500,888,1000,1500,2000,3000]){
    const {min,max,paragraphs}=chapterBounds(words);
    assert.equal(min,Math.ceil(words*.8));assert.equal(max,Math.floor(words*1.2));
    assert(completeChapter({scene:prose(min,paragraphs)},{words}));
    assert(completeChapter(answer(max),{words}));
    assert(!completeChapter(answer(max+1),{words}));
    assert(!completeChapter({scene:prose(words,paragraphs-1)},{words}));
    const short={...answer(min-1),heading:prose(200),recap:prose(700),choices:[prose(800)]};
    assert(!completeChapter(short,{words}));
    assert(!completeChapter({scene:short.scene+"\n"+short.scene.split("\n")[0]},{words}));
    assert.equal(chapterSize({scene:prose(1000),views:[{text:prose(min-1)},{text:" 🧭 \u200b"}]}).total,min);
  }
});
test("reject bad ranges or injected choices before calling the provider",async t=>{
  const {calls,send}=harness(t);
  for(const writing of [{words:299},{words:3001},{words:333.5},{words:-1},{words:"1000"},{words:null},{emotion:"custom"},{balance:["dialogue"]}]){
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
    const words=calls.length%2?300:3000;
    const writing={words,emotion:emotion.id,balance:balance.id,guide:"CLIENT_INJECTION"};
    const {chapter}=await send({...prior,writing,chapterGuide:"CLIENT_INJECTION"},[answer(words)]);
    const call=calls.at(-1),s=state(call);
    assert.deepEqual(chapter.stats,stats);
    assert.equal(chapterSize(chapter).total,words);
    assert(s.chapterGuide.includes(emotion.guide));assert(s.chapterGuide.includes(balance.guide));
    assert(s.chapterGuide.includes("約 "+words+" 字"));assert.equal(s.pace,"slow");
    assert.equal(s.action,prior.action);assert.equal(s.number,2);assert.match(s.rewrite,/重寫同一回合/);
    assert.doesNotMatch(JSON.stringify(call),/CLIENT_INJECTION|OUTSIDE_PROFILE|至少 800 個非空白/);
    assert.deepEqual(call.messages[0],calls[0].messages[0]);
    const prefix=request=>request.messages[1].content.split('"chapterGuide":')[0];
    assert.equal(prefix(call),prefix(calls[0]));
    assert(words===300?call.max_tokens<5500:call.max_tokens>5500);
  }
  assert.equal(calls.length,15);
});
test("one length repair preserves the same turn and never feeds a failed draft back",async t=>{
  const {calls,send}=harness(t);
  const input={...start,writing:{words:500,emotion:"rich"}};
  for(const n of [399,601]){
    const data=await send(input,[{...answer(n),recap:"FAILED_DRAFT"},answer(500)]);
    const {retryGuide,...retry}=state(calls.at(-1));
    assert.deepEqual(retry,state(calls.at(-2)));
    assert(retryGuide.includes(n+" 字"));assert.match(retryGuide,/400 至 600/);
    assert.doesNotMatch(JSON.stringify([calls.at(-1),data]),/FAILED_DRAFT/);
    assert.equal(chapterSize(data.chapter).total,500);
  }
  const failed=await send(input,[answer(399),answer(850)],502);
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
