// node --test tests/line-calendar.mjs. No real accounts, providers or subscriptions.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {DatabaseSync} from "node:sqlite";
import worker from "../worker/index.js";
import "../assets/line-calendar.js";
const read=file=>readFileSync(new URL("../"+file,import.meta.url),"utf8");
const html=read("index.html"),src=read("worker/index.js"),core=globalThis.LineCalendar;
const chen=html.includes('data-phone="1206"'),hero=chen?"chen":"monster";
const card={kind:"event",day:"2026-12-18",time:"00:02",name:"夜車",place:"台北車站",id:"a".repeat(32)};
const end=new Date(2026,11,18,0,2).getTime(),at=end-300000;
const sample="夜車快到了，妳找到月臺了嗎？";
const message=()=>({role:"user",roleOwner:"me",type:"share",share:{...card},calendarAsk:sample,content:"夜車",time:at-60000});
const room={id:hero,title:"朋友"};
const job=core.candidate(message(),room);
const plan={scope:"me/one",storyId:"one",jobs:[job]};
const signal={key:job.key,storyId:"one",expires:end};
const no=()=>{};
test("local midnight crosses dates, only the card sender's successful DM is eligible",()=>{
  assert.equal(core.start(card),end);
  assert.equal(job.at,at);
  for(const extra of [{day:"2026-02-30"},{time:"24:00"},{time:"18:61"},{kind:"contact"}])
    assert.equal(core.start({...card,...extra}),0);
  for(const change of [{calendarSent:true},{calendarPending:true},{role:"assistant"},{time:end},
    ...["sending","failed","pending"].map(deliveryStatus=>({deliveryStatus}))])
    assert.equal(core.candidate({...message(),...change},room),null);
  assert.equal(core.candidate({...message(),speaker:"user"},{custom:true,id:"a"}).body,sample);
  const voices=["monster","chen","masa","stone","guanyou"].map(id=>core.question(card,id,""));
  assert.equal(new Set(voices).size,5);
  for(const voice of voices){assert.match(voice,/夜車/);assert.match(voice,/？/)}
});
test("foreground, SW and a second tab share one receipt, including after reopening late",()=>{
  const queued=core.advance(null,plan,null,at-1);
  assert.equal(queued.fresh.length,0);
  assert.equal(core.advance(queued.state,null,signal,at-1),null);
  for(const first of ["page","push"]){
    const r=first==="page"?core.advance(queued.state,plan,null,at):core.advance(queued.state,null,signal,at);
    assert.deepEqual(r.fresh,[job.key]);
    assert.equal(core.advance(r.state,null,signal,at+1),null);
    const reopened=core.advance(r.state,plan,null,end+600000);
    assert.equal(reopened.fresh.length,0);
    assert.equal(reopened.deliver[0].time,at);
    assert.equal(reopened.deliver[0].body,sample);
    assert.equal(core.advance(r.state,{...plan,scope:"other"},null,end+1).deliver.length,0);
  }
  assert.equal(core.advance(null,plan,null,at+120000).fresh.length,1);
  assert.equal(core.advance(null,plan,null,end).deliver.length,0);
  for(const change of [{key:"x".repeat(32)},{storyId:"two"},{expires:end+1}])
    assert.equal(core.advance(queued.state,null,{...signal,...change},at),null);
  const deleted=core.advance(queued.state,{...plan,jobs:[]},null,at-1);
  assert.equal(core.advance(deleted.state,null,signal,at),null);
});
test("only anonymous clocks reach the registered device, concurrent ticks claim once, retry and cancel independently",async t=>{
  const db=new DatabaseSync(":memory:");
  t.after(()=>db.close());
  for(let i=0;i<2;i++)db.exec(read("migrations/0001_player_social.sql"));
  const deviceId="local-device-id",token="a".repeat(44);
  const hash=Buffer.from(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token))).toString("hex");
  const DB={prepare(sql){
    const statement=db.prepare(sql);
    return {bind:(...args)=>({run:async()=>({meta:statement.run(...args)}),first:async()=>statement.get(...args),
      all:async()=>({results:statement.all(...args)})})}
  },batch:async list=>Promise.all(list.map(s=>s.run()))};
  db.prepare("INSERT INTO line_push_devices VALUES(?,?,?,1,0,0)").run(deviceId,hash,"{}");
  const sent=[];let now=at-100,fail=false;
  const app=runInNewContext(src.slice(src.indexOf("async function lineSetEventClocks"),src.indexOf("async function processLinePushQueue("))+
    "\n({handleLinePushRequest,processLineEventClocks})",{
      Date:{now:()=>now},linePushSha256:async t=>t===token?hash:"bad",
      linePushSendWebPush:async(_,p)=>{if(fail)throw Error("offline");sent.push(p)}
    });
  const set=(clocks,credential=token)=>app.handleLinePushRequest(new Request("https://example.test/push/events",{
      method:"POST",body:JSON.stringify({clocks,deviceId,token:credential})}),{DB},{pathname:"/push/events"},"",(_,status)=>status);
  const clock={key:job.key,at,place:"must not be stored"};
  assert.equal(await set([clock],"b".repeat(44)),403);
  assert.equal(await set([{...clock,key:"invalid"}]),400);
  assert.equal(await set([clock]),200);
  assert.doesNotMatch(JSON.stringify(db.prepare("SELECT * FROM line_event_clocks").all()),/must not|夜車|台北/);
  const tick=()=>app.processLineEventClocks({DB});
  await tick();assert.equal(sent.length,0);
  now=at;await Promise.all([tick(),tick()]);
  await set([clock]);await tick();
  assert.deepEqual(sent.map(p=>({...p})),[{calendarKey:job.key,expires:end}]);
  await set([{at,key:"b".repeat(32)}]);fail=true;await tick();
  now+=60000;fail=false;await tick();assert.equal(sent.length,2);
  await set([{at,key:"c".repeat(32)}]);await set([]);await tick();
  await set([{at,key:"d".repeat(32)}]);now=end;await tick();
  assert.equal(sent.length,2);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM line_event_clocks").get().n,0);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM line_daily_push").get().n,0);
});
test("the same chat turn privately prepares a question for a built-in or custom persona",async t=>{
  let calls=[],reply="";
  t.mock.method(console,"info",no);
  t.mock.method(globalThis,"fetch",async (_,init)=>{
    const data=JSON.parse(init.body);calls.push(data.messages);
    return Response.json({choices:[{message:{content:reply},finish_reason:"stop"}]});
  });
  async function send(patch){
    const req=new Request("https://example.test/chat",{method:"POST",headers:{Origin:"https://zzymumu.github.io","Content-Type":"application/json"},
      body:JSON.stringify({characterId:hero,apiConfig:{provider:"deepseek",model:"deepseek-v4-pro",apiKey:"offline-only"},
        messages:[{role:"user",content:"[行事曆] 夜車"}],lineCalendar:true,...patch})});
    const response=await worker.fetch(req,{}),data=await response.json();
    assert.equal(response.status,200,data.error);
    return data;
  }
  reply="好，記得了\n[[CALENDAR_ASK:"+sample+"]]";
  const data=await send({storySettings:{[chen?"interactionMode":"outputMode"]:"story"}});
  assert.equal(calls.length,1);assert.match(JSON.stringify(calls[0]),/五分鐘/);
  assert.equal(data.calendarAsk,sample);
  assert.doesNotMatch(data.reply,/CALENDAR|夜車|月臺/);
  assert.doesNotMatch(JSON.stringify(data.voiceMessages||[]),/月臺/);
  reply=JSON.stringify({replies:[{speaker:"friend",text:"好喔"}],calendarAsk:sample});
  const role=await send({roleFriendChat:true,roleGroup:false,members:[{id:"friend",name:"朋友",persona:"講話很輕"}],
    transcript:[{speaker:"user",text:"[行事曆] 夜車",visibleTo:["friend"]}]});
  assert.equal(calls.length,2);assert.match(JSON.stringify(calls[1]),/講話很輕/);
  assert.equal(role.calendarAsk,sample);assert.equal(role.roleReplies[0].text,"好喔");
  reply="好喔";const ordinary=await send({lineCalendar:false});
  assert.equal(ordinary.calendarAsk,undefined);assert.doesNotMatch(JSON.stringify(calls.at(-1)),/CALENDAR_ASK/);
});
function section(from,to){
  const a=html.indexOf(from),b=html.indexOf(to,a+1);
  assert.ok(a>=0&&b>a,from);return html.slice(a,b);
}
test("real page inserts a persistent reply, carries the original card into LINE memory, and isolates the recipient",async()=>{
  const window={},store=new Map(),me="me",notifications=[],written=[];
  runInNewContext(read("assets/line-share.js"),{window,document:{documentElement:{dataset:{phone:chen?"1206":"1128"}}}});
  const rows=[message(),{...message(),roleOwner:"other"}],catalog={friends:{friend:{id:"friend",name:"小明"}},groups:{group:{id:"group",members:["friend"]}}};
  store.set("me/friend",JSON.stringify([{...message(),speaker:"user",text:"夜車",id:"turn",calendarKey:"b".repeat(32)}]));
  const ctx={window,document:{hidden:false},LineCalendar:core,LineShare:window.LineShare,
    StoryPhone:{assertCurrent:no},lineHistoryLoaded:true,roleKey:()=>me,linePushStoryId:()=>"one",
    rolePlayerScope:()=>me,loadLineSocialSession:no,lineVoomAcceptedMemberIds:()=>["ashin","monster"],
    lineMaydayCharacterId:id=>chen&&id==="ashin"?"chen":id,LINE_CHARACTERS:[{id:hero},{id:"masa"}],
    lineStore:{chats:{[hero]:{messages:rows},masa:{messages:[message()]}}},lineStoryMemoryResetAt:()=>0,
    lineDisplayNameFor:id=>id,lineOwnedRows:rows=>rows.filter(m=>m.roleOwner===me),roleLabel:r=>r.name,
    roleHistoryKey:id=>"me/"+id,roleRead:(k,d)=>JSON.parse(store.get(k)||JSON.stringify(d)),roleCatalog:()=>catalog,
    rolePending:new Set(),roleCheckScope:no,localStorage:{setItem:(k,v)=>store.set(k,v)},
    lineStorySaveBusy:false,lineActiveCharacterId:"elsewhere",activeApp:"home",
    linePushHistoryStorageId:id=>id,writeLineHistory:async(id,ms)=>written.push([id,structuredClone(ms)]),
    lineShowCharacterMessageNotification:(id,text)=>notifications.push([id,text]),showToast:no,
    lineMessageContextSuffix:()=>"",isLineInternalScaffoldMessage:()=>false,isLineVoiceScaffoldMessage:()=>false,
    roleCanonicalId:v=>v,mergeLineApiContent:(a,b)=>a+"\n"+b};
  const api=runInNewContext([
    section("  function lineEventCurrent(","  const lineEventClock="),
    section("  function lineApiContent(","function mergeLineApiContent("),
    section("  function buildLineApiHistory(","  function buildLineHistoryRecallContext("),
    section("  function roleVisible(","  function roleMemoryContext("),
    "({lineEventPlan,lineEventAppend,buildLineApiHistory,roleTranscript})"].join("\n"),ctx);
  const p=api.lineEventPlan();assert.deepEqual(Array.from(p.jobs,j=>j.id),[hero,"friend"]);
  const due=core.advance(null,p,null,at);
  for(const j of due.deliver)for(let i=0;i<2;i++)await api.lineEventAppend(j,true,p);
  assert.equal(written.length,1);assert.equal(written[0][0],hero);
  assert.deepEqual(notifications,[[hero,sample]]);
  assert.equal(written[0][1].at(-1).roleOwner,me);
  assert.equal(written[0][1].at(-1).content,sample);
  const next=api.buildLineApiHistory(ctx.lineOwnedRows(rows));
  assert.match(next.at(-1).content,/月臺/);assert.match(next.at(-1).content,/台北車站/);
  const custom=api.roleTranscript(catalog.friends.friend,JSON.parse(store.get("me/friend")));
  assert.equal(custom.at(-1).speaker,"friend");assert.match(custom.at(-1).text,/台北車站/);
  assert.equal(api.lineEventPlan().jobs.length,0);
  assert.equal(ctx.lineStore.chats.masa.messages.length,1);
});

// Simulate two independent JS environments sharing only a local routing store.
// Exercise the registered push listener, not just the scheduling calculation.
function device(){
  let now=at-120000;
  const records=new Map([["active",plan.storyId]]),tasks=[],shown=[],signals=[],timers=new Map(),listeners={};
  const indexedDB={open(name){
    assert.equal(name,(chen?"1206ashin":"1128hbd")+"-push-route-v1");
    const req={result:{close:no,transaction(){
      const tx={objectStore:()=>({get(k){
        const get={};
        queueMicrotask(()=>{get.result=structuredClone(records.get(k));get.onsuccess?.()});
        return get;
      },put(v,k){records.set(k,structuredClone(v))}})};
      queueMicrotask(()=>queueMicrotask(()=>tx.oncomplete()));return tx;
    }}};
    queueMicrotask(()=>req.onsuccess());return req;
  }};
  const scope="https://example.test/phone/";
  const self={registration:{scope,showNotification:async(t,o)=>shown.push({t,...o})},addEventListener:(e,fn)=>listeners[e]=fn,
    clients:{matchAll:async()=>[{url:scope,postMessage:r=>signals.push(r)},{url:"https://example.test/other/",postMessage:assert.fail}]}};
  const env={indexedDB,Date:{now:()=>now},self,queueMicrotask,console,
    setTimeout:(fn,delay)=>{timers.set(fn,delay);return fn},clearTimeout:fn=>timers.delete(fn)};
  const coreCode=read("assets/line-calendar.js");
  const page=runInNewContext(coreCode+"\nLineCalendar",{...env});
  runInNewContext(coreCode+"\n"+read("sw.js"),{...env});
  const pages=[];
  const controller=page.create({app:chen?"1206ashin":"1128hbd",plan:()=>plan,current:()=>true,
    device:()=>"local",publish:async clocks=>tasks.push(JSON.stringify(clocks)),append:(j,n)=>{pages.push([j,n]);return true}});
  return {records,tasks,shown,signals,timers,pages,controller,at(t){now=t},
    async push(overrides={}){
      let result;
      listeners.push({data:{json:()=>({calendarKey:job.key,expires:end,...overrides})},waitUntil:p=>result=p});
      await result;
    }};
}
test("registered push listener resolves text only on this phone, then reopens in the right room",async()=>{
  const d=device();await d.controller.wake();
  assert.equal(d.tasks[0],JSON.stringify([{key:job.key,at}]));
  assert.equal([...d.timers.values()][0],120000);
  d.at(at);d.records.set("active","different");
  await d.push();assert.equal(d.shown.length,0);
  d.records.set("active","one");
  await d.push({calendarKey:"f".repeat(32)});assert.equal(d.shown.length,0);
  await d.push();await d.push();
  assert.equal(d.shown.length,1);assert.equal(d.shown[0].body,sample);
  assert.equal(d.shown[0].data.characterId,hero);assert.equal(d.shown[0].data.storyId,"one");
  assert.equal(d.signals.length,1);assert.equal(d.signals[0].type,"LINE_CALENDAR_RECEIVED");
  d.at(end+600000);await d.controller.wake();
  assert.equal(d.pages.length,1);assert.equal(d.pages[0][0].time,at);assert.equal(d.pages[0][1],false);
});
test("local countdown wins without waiting for the push service, the same push cannot notify twice",async()=>{
  const d=device();await d.controller.wake();
  d.at(at);
  await [...d.timers.keys()][0]();
  await d.push();
  assert.equal(d.pages.length,1);assert.equal(d.pages[0][1],true);
  assert.equal(d.shown.length,0);
});
