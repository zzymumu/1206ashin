// node --test tests/line-follow-up.mjs. No network or real notifications.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {DatabaseSync} from "node:sqlite";
import "../assets/line-proactive-corpus.js";
import "../assets/line-proactive-daily.js";

const src=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8");
const daily=globalThis.LINE_DAILY, id=daily.hero, minute=60000;
const morning=Date.parse("2026-12-15T08:00:00+08:00");
const plan={enabled:true,stage:"friends",zone:"Asia/Taipei",storyId:"story-a",followScope:"a".repeat(32)};
const key=daily.clock(plan.zone,morning).day*10;

function worker(t,overrides={}){
  const database=new DatabaseSync(":memory:");
  t.after(()=>database.close());
  database.exec(src("migrations/0001_player_social.sql"));
  const DB={prepare(sql){
    const stmt=database.prepare(sql);
    return {bind:(...args)=>({
      first:async()=>stmt.get(...args)??null,
      all:async()=>({results:stmt.all(...args)}),
      run:async()=>({meta:stmt.run(...args)})
    })};
  }};
  const code=src("worker/index.js");
  const sent=[], device="local-device";
  database.prepare("INSERT INTO line_push_devices VALUES(?,?,?,1,0,0)").run(device,"hash","{}");
  const env={DB};
  const api=runInNewContext(code.slice(code.indexOf("const dailyClock ="),code.indexOf("async function handleLinePushRequest"))+
    "\n({lineSetDailyPush,processLineDailyPush})",{
      console,LINE_DAILY:daily,Date:{now:()=>state.time},
      linePushSendWebPush:async(_,p)=>{if(state.fail)throw Error("offline");sent.push(p)}
    });
  const state={time:morning-1000,sent,
    current:()=>database.prepare("SELECT * FROM line_daily_push WHERE device_id=?").get(device),
    sync:async(values={})=>api.lineSetDailyPush(DB,device,{plan:{...plan,...overrides,...values}},(d,status)=>{
      assert.equal(status,200);return d;
    }),
    tick:async when=>{state.time=when;await api.processLineDailyPush(env)}
  };
  return state;
}
test("all five slots get exactly one follow-up, even with overlapping cron runs, midnight never does",async t=>{
  const s=worker(t);
  await s.sync();
  for(let slot=0;slot<6;slot++){
    const at=s.current().send_at;
    await s.tick(at);
    assert.equal(s.sent.at(-1).id,"daily-"+(key+slot));
    const before=s.current(),count=s.sent.length;
    await s.tick(at+30*minute-1);
    assert.equal(s.sent.length,count);
    await Promise.all([s.tick(at+30*minute),s.tick(at+30*minute)]);
    await s.tick(at+31*minute);
    assert.equal(s.sent.length,count+Number(slot!==5));
    if(slot!==5){
      const follow=s.sent.at(-1);
      assert.equal(follow.id,"daily-follow-"+(key+slot));
      assert.equal(follow.followOf,key+slot);
      assert.equal(follow.characterId,id);
      assert.notEqual(follow.body,s.sent.at(-2).body);
      assert.equal(follow.dailyFollow,undefined);
      assert.equal(follow.body,daily.followText(plan,"local-device",s.sent.at(-2).dailyFollow));
    }
    const after=s.current();
    for(const field of ["last_slot","next_slot","recent_json","send_at"])assert.equal(after[field],before[field]);
    assert.equal(after.wake_at,before.send_at);
  }
  assert.equal(s.sent.length,11);
  assert.equal(s.current().send_at,morning+24*60*minute);
});
test("reply at 29:59, opt-out, player or story change discard the job permanently",async t=>{
  for(const change of [{followClosed:key},{enabled:false},{storyId:"story-b"},{followScope:"b".repeat(32)}]){
    const s=worker(t);
    await s.sync();
    await s.tick(morning);
    s.time=morning+30*minute-1000;
    await s.sync(change);
    await s.sync(); // a stale tab can't re-arm an old parent
    await s.tick(morning+30*minute);
    assert.equal(s.sent.length,1);
    await s.tick(morning+240*minute);
    assert.equal(s.sent.at(-1).id,"daily-"+(key+1));
  }
});
test("routine settings sync preserves a pending job, even after retrying a failed parent",async t=>{
  const s=worker(t);
  await s.sync();
  s.fail=true;await s.tick(morning);
  assert.equal(JSON.parse(s.current().config_json).pendingFollow,undefined);
  s.fail=false;await s.tick(morning+minute);
  await s.sync({title:"changed"});
  await s.tick(morning+30*minute);
  assert.equal(s.sent.length,1);
  await s.tick(morning+31*minute);
  assert.equal(s.sent[1].title,"changed");
  assert.equal(s.sent[1].followOf,key);
});
test("expired, undelivered or unconfirmed legacy greetings do not cause follow-ups",async t=>{
  for(const cfg of [{},{followScope:""},{followScope:null,pendingFollow:{key,at:morning}}]){
    const s=worker(t,cfg);
    await s.sync();await s.tick(morning);
    await s.tick(morning+(cfg.followScope===undefined?45:30)*minute);
    assert.equal(s.sent.length,1);
    assert.equal(s.current().wake_at,morning+240*minute);
  }
  const s=worker(t);await s.sync();await s.tick(morning+31*minute);await s.tick(morning+61*minute);
  assert.equal(s.sent.length,0);
});

function phone(storage=new Map(),rows=[],when=morning){
  const html=src("index.html"), start=html.indexOf("  const linePushStoryId=");
  const code=html.slice(start,html.indexOf("  function scheduleLineIncomingCall",start));
  const notifications=[],timers=new Map(),routes=[];
  const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
  const ctx={
    Date:{now:()=>ctx.time},time:when,crypto,console,navigator:{},
    Intl:{DateTimeFormat:()=>({resolvedOptions:()=>({timeZone:plan.zone})})},
    window:{LINE_DAILY:daily,localStorage},localStorage,LINE_PUSH_DEVICE_STORAGE_KEY:"device",
    lineStore:{chats:{[id]:{messages:rows}},proactiveSettings:{recentSentAt:[],characters:{[id]:{enabled:true,recentCorpusIds:[]}}}},
    lineState:{messages:rows},lineActiveCharacterId:id,lineHistoryLoaded:true,activeApp:"home",
    lineMaydayIsContact:()=>true,lineGroupFriendState:()=>({status:"accepted"}),
    linePushLoadDevice:()=>null,linePushHasDevice:()=>false,linePushRestorePromise:null,linePushReady:false,
    lineDailyHints:()=>[],lineProactiveCorpusStage:()=>"friends",lineCurrentStorySettings:()=>({}),
    lineActiveStoryId:plan.storyId,StoryPhone:{id:plan.storyId,device:plan.storyId,assertCurrent(){},publishRoute:r=>routes.push(r)},
    rolePlayerScope:()=>ctx.player,player:"guest:1",loadLineSocialSession:()=>null,
    lineDisplayNameFor:()=>id,getLineCharacter:()=>({avatar:""}),linePushHistoryStorageId:x=>x,
    lineStorySaveBusy:false,lineProactiveTimer:null,lineProactiveSendingCharacterId:"",
    lineProactiveSending:false,lineSending:false,lineGroupSending:false,lineCallActive:false,lineCallSending:false,phoneCallMode:false,
    normalizeLineProactiveSettings:x=>x,saveLineMetadata:()=>{},writeLineHistory:async()=>{},
    lineShowCharacterMessageNotification:(...n)=>notifications.push(n),
    setTimeout:(fn,delay)=>{timers.set(fn,ctx.time+delay);return fn},clearTimeout:fn=>timers.delete(fn)
  };
  const api=runInNewContext(code+"\n({lineDailyConfig,lineDeliverLocalDaily,lineDeliverLocalFollow,scheduleLineProactiveMessages})",ctx);
  return {ctx,rows,notifications,routes,storage,...api,
    start:()=>api.lineDeliverLocalDaily(api.lineDailyConfig(),"local-device",key),
    until:async at=>{
      ctx.time=at;
      for(const [fn,time] of [...timers])if(timers.has(fn)&&time<=at){timers.delete(fn);await fn()}
    }};
}
test("local chat survives a reload, read-only and other chats do not cancel, two tabs and retries show one bubble",async()=>{
  const p=phone();await p.start();
  const [original]=p.rows,job=original.dailyFollow;
  assert.equal(job.at,morning+30*minute);
  const copy=phone(p.storage,structuredClone(p.rows),morning+29*minute);
  copy.ctx.lineStore.proactiveSettings=structuredClone(p.ctx.lineStore.proactiveSettings);
  copy.ctx.lineStore.chats.other={messages:[{role:"user",time:copy.ctx.time}]};
  copy.ctx.lineStore.chats[id].unreadCount=0;
  copy.scheduleLineProactiveMessages();
  await copy.until(job.at-1);assert.equal(copy.rows.length,1);
  await copy.until(job.at);await p.until(job.at);
  assert.equal(p.rows.length,1);
  assert.equal(copy.rows.length,2);
  assert.equal(copy.rows[1].followOf,key);
  assert.equal(copy.rows[1].roleOwner,copy.ctx.player);
  assert.equal(copy.notifications.length,1);
  assert.equal(copy.ctx.lineStore.proactiveSettings.characters[id].recentCorpusIds.length,1);
  await copy.lineDeliverLocalFollow(job);
  await copy.until(job.at+30*minute);
  assert.equal(copy.rows.length,2);
});
test("sending a text, photo or sticker cancels even before the AI answers, and even if the reply is then deleted",async()=>{
  for(const type of ["text","image","sticker","share"]){
    const p=phone();await p.start();
    const job=p.rows[0].dailyFollow;
    p.ctx.time=job.at-1000;
    p.rows.push({role:"user",type,time:p.ctx.time,deliveryStatus:"pending"});
    p.scheduleLineProactiveMessages();
    assert.equal(p.lineDailyConfig().followClosed,key);
    p.rows.pop();await p.lineDeliverLocalFollow(job);
    await p.until(job.at);
    assert.equal(p.notifications.length,1);
  }
});
test("switching users, switching stories, disabling messages, stale timers and pushed parents never produce local reminders",async()=>{
  for(const change of [p=>p.ctx.player="player:2",p=>p.ctx.StoryPhone.id="story-b",
    p=>p.ctx.lineStore.proactiveSettings.characters[id].enabled=false,
    p=>p.ctx.time+=daily.followWindow,p=>p.rows[0].pushMessage=true]){
    const p=phone();await p.start();
    const job=p.rows[0].dailyFollow;
    p.ctx.time=job.at;change(p);p.scheduleLineProactiveMessages();
    await p.lineDeliverLocalFollow(job);
    assert.equal(p.rows.length,1);
  }
});
test("device checks the real parent before displaying a delayed push",async t=>{
  const p=worker(t);await p.sync();await p.tick(morning);await p.tick(morning+30*minute);
  const [parent,follow]=p.sent;
  const owner="player:1";
  const api=runInNewContext(src("sw.js")+"\n({linePushFollowParent})",{self:{addEventListener(){}}});
  const first={role:"assistant",roleOwner:owner,id:"push-"+parent.id+"-0",pushMessage:true,dailyFollow:parent.dailyFollow};
  const check=(rows,data={})=>api.linePushFollowParent({...follow,roleOwner:owner,...data},rows);
  assert.equal(check([first]),first);
  assert.equal(check([first,{proactiveTest:true}]),first);
  assert.equal(check([]),null);
  assert.equal(check([first,{role:"user",type:"sticker"}]),null);
  assert.equal(check([first,{role:"assistant",followOf:key}]),null);
  assert.equal(check([first],{followScope:"b".repeat(32)}),null);
  assert.equal(check([first],{roleOwner:"player:2"}),null);
});

test("a plain reply changes the authenticated plan even with no topic hints, without transmitting message text",async()=>{
  const p=phone(),plans=[];
  await p.start();
  const parent=p.rows[0];
  parent.pushMessage=true;
  p.ctx.linePushReady=true;p.ctx.linePushHasDevice=()=>true;
  p.ctx.linePushApi=async(path,body)=>{assert.equal(path,"/push/daily");plans.push(body.plan);return {ok:true,lastSlot:key}};
  p.scheduleLineProactiveMessages();
  await new Promise(resolve=>setImmediate(resolve));
  p.ctx.time=parent.dailyFollow.at-1000;
  p.rows.push({role:"user",type:"text",content:"private-marker",time:p.ctx.time});
  p.scheduleLineProactiveMessages();
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(plans.map(plan=>plan.followClosed),[0,key]);
  assert.equal(plans[0].followScope,plans[1].followScope);
  assert.doesNotMatch(JSON.stringify(plans),/private-marker|guest:1/);
});
test("each greeting uses the current character's lines, without copying the original or creating a new source",()=>{
  const cfg=daily.normalize(plan);
  for(const row of globalThis.LINE_PROACTIVE_CORPUS[id]){
    if(row.category==="goodnight")continue;
    const job=daily.followFor(cfg,key,morning,row);
    assert.ok(job);
    const text=daily.followText(cfg,"local-device",job);
    assert.ok(text?.trim()&&text!==row.text);
    assert.doesNotMatch(text,/晚安|已讀|快點回|[。；]/);
  }
});

const corpus=globalThis.LINE_PROACTIVE_CORPUS[id];
const wakeWords=/起床|醒|還沒起來|起來了沒|棉被|賴|睡|做夢|鬧鐘/;
const petNames=/豬|寶貝|睡美人/;
function line(stage,day,slot,source,focus=[]){
  const k=key+day*10+slot;
  const cfg=daily.normalize({...plan,stage,focus:focus.map(name=>k+":"+name)});
  const job=daily.followFor(cfg,k,morning,source);
  return daily.followText(cfg,"local-device",job);
}
test("a missed morning greeting asks about waking, even when the first bubble was about breakfast",()=>{
  const breakfast=corpus.find(row=>row.category==="morning"&&/蛋餅|飯糰/.test(row.text));
  for(const stage of ["new","friends","close","romantic","dating","conflict","reunion"]){
    const lines=Array.from({length:14},(_,day)=>line(stage,day,0,breakfast));
    for(const text of lines)assert.match(text,wakeWords);
    assert.equal(new Set(lines.slice(0,7)).size,7);
    if(["dating","romantic","close"].includes(stage))assert.match(lines.join(" "),/小豬豬/);
    else for(const text of lines)assert.doesNotMatch(text,petNames);
  }
});
test("daytime and evening nudges ask for attention instead of another food, music or pet question",()=>{
  const topics=["lunch","reply-music","reply-cat","night"].map(tag=>corpus.find(row=>row.category===tag));
  for(const stage of ["friends","close","romantic","dating"]){
    const lines=Array.from({length:20},(_,i)=>line(stage,Math.floor(i/4),1+i%4,topics[i%4]));
    assert.equal(new Set(lines.slice(0,8)).size,8);
    assert.ok(lines.some(text=>/不理我/.test(text)));
    assert.ok(lines.some(text=>/忙/.test(text)));
    for(const text of lines)assert.doesNotMatch(text,/點歌|電影|貓派|飲料|早餐|吃|起床|賴床|已讀|快回|晚安/);
    if(stage==="dating")assert.ok(lines.includes("妳是不是還在忙呀？我有一點點想被妳理一下 🥺"));
  }
});
test("busy, already awake and tired cues keep a nudge gentle and tied to the right slot",()=>{
  const first=corpus.find(row=>row.category==="morning");
  for(const tag of ["examMorning","interview","meeting","travel","earlyMeal","tired","low"]){
    const row=corpus.find(row=>row.category==="reply-"+tag);
    for(let day=0;day<12;day++){
      const nudge=line("dating",day,0,row);
      assert.doesNotMatch(nudge,wakeWords);
      assert.equal(nudge,line("dating",day,0,first,[row.id]));
      if(tag!=="earlyMeal")assert.doesNotMatch(nudge,/不理我|忘記|忘了|不回我|怎麼都|寶貝/);
    }
  }
  assert.doesNotMatch(line("dating",0,0,first,["busy"]),wakeWords);
  assert.match(line("dating",0,0,first,[corpus.find(row=>row.category==="reply-poorSleep").id]),wakeWords);
  const cfg=daily.normalize({...plan,stage:"dating",focus:[(key+1)+":busy"]});
  const job=daily.followFor(cfg,key,morning,first);
  assert.equal(daily.followText(cfg,"local-device",job),line("dating",0,0,first));
});
test("a sign-off cannot start a follow-up even if restored under a daytime key",()=>{
  const signOff=corpus.find(row=>row.category==="goodnight");
  const job={key,source:signOff.id,scope:plan.followScope,at:morning+30*minute};
  assert.equal(daily.followFor(plan,key,morning,signOff),null);
  assert.equal(daily.followActive(plan,job,job.at),false);
  assert.equal(daily.followText(plan,"local-device",job),"");
});
test("phone bubble and Web Push agree on the actual wake-up message",async t=>{
  const p=phone();
  p.ctx.linePushLoadDevice=()=>({deviceId:"local-device"});
  p.ctx.lineProactiveCorpusStage=()=>"dating";
  await p.start();
  const {dailyFollow:job}=p.rows[0];
  const s=worker(t,{stage:"dating",followScope:job.scope});
  await s.sync();
  await s.tick(morning);
  await s.tick(job.at);
  await p.until(job.at);
  assert.equal(s.sent[0].dailyFollow.source,job.source);
  const text=p.rows[1].content;
  assert.match(text,wakeWords);
  assert.equal(s.sent[1].body,text);
  assert.deepEqual([...s.sent[1].parts],[text]);
  assert.equal(p.notifications[1][1],text);
});
test("the phone and scheduler keep a busy cue when the next sync stops listing the past slot",async t=>{
  const p=phone();
  const busy=[key+":busy"];
  p.ctx.lineProactiveCorpusStage=()=>"dating";
  p.ctx.lineDailyHints=()=>busy;
  p.ctx.linePushLoadDevice=()=>({deviceId:"local-device"});
  await p.start();
  const job=p.rows[0].dailyFollow;
  const s=worker(t,{stage:"dating",followScope:job.scope,focus:busy});
  await s.sync();
  await s.tick(morning);
  s.time=morning+15*minute;
  await s.sync({focus:[]});
  p.ctx.lineDailyHints=()=>[];
  await p.until(job.at);
  await s.tick(job.at);
  assert.equal(p.rows[1].content,s.sent[1].body);
  assert.doesNotMatch(p.rows[1].content,wakeWords);
  // A valid gentle line may say "慢慢來喔" without naming the busy slot.
  // Check the retained cue itself, regardless of which line the device draws.
  assert.equal(job.cue,"gentle");
  assert.equal(p.rows[1].content,daily.followText({...plan,stage:"dating",followScope:job.scope,focus:[]},"local-device",job));
  assert.match(p.rows[1].content,/忙|方便|抽不開身|時間|妳那邊還順利嗎？慢慢來喔/);
});
