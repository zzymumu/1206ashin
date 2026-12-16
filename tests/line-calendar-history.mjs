// Shared calendar UI and real room dispatch. No subscriptions or live messages.
import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import "../assets/line-calendar.js";
const get=f=>readFileSync(new URL("../"+f,import.meta.url),"utf8");
const html=get("index.html"),chen=html.includes('data-phone="1206"');
const lead=chen?"chen":"monster",now=new Date("2026-12-16T12:00:00").getTime();
const clock=globalThis.LineCalendar;
const noop=()=>{},context={window:{},document:{documentElement:{dataset:{phone:chen?"1206":"1128"}}},
  LineCalendar:clock,URL,Blob,Date:class extends Date{static now(){return now}},clearTimeout:noop,setTimeout:noop};
for(const file of ["line-share","line-calendar-view"])runInNewContext(get("assets/"+file+".js"),context);
const {LineShare:S,LineEventView:ui}=context.window;
const event=(id,day="2026-12-16",time="20:00")=>({kind:"event",id:id.repeat(32),name:"看電影",day,time,place:"台北"});
const active=event("a"),other=event("b","2026-12-17"),done=event("c","2026-12-15"),cancelled=event("d","2026-12-12");
const rows=()=>[{actor:"me",share:other},{actor:"me",share:active,reminded:true},{actor:"me",share:done},
  {actor:"me",share:cancelled,cancelled:now-50},{actor:"me",share:event("e"),unconfirmed:true}];
const ids=items=>Array.from(items,e=>e.p.id);
test("separate upcoming, completed and cancelled entries by identity even for identical titles",()=>{
  const data=ui.entries(rows(),now);
  assert.deepEqual(ids(data.filter(e=>e.state==="next")),[active.id,other.id]);
  assert.deepEqual(ids(ui.history(data,"done")),[done.id]);
  assert.deepEqual(ids(ui.history(data,"cancelled")),[cancelled.id]);
  const reminded=clock.start(active)-300000;
  assert.ok(ui.entries(rows(),reminded).some(e=>e.reminded&&e.state==="next"));
  assert.deepEqual(ids(ui.history(ui.entries(rows(),clock.start(active)),"done")),[active.id,done.id]);
  assert.match(S.card(active,"",null,{calendarCancelledAt:1}),/已取消行程/);
  assert.match(S.card(active),/已建立行程/);assert.match(S.card(done),/已完成行程/);
  assert.ok(!S.card({...active,name:"<img src=x>"}).includes("<img"));
  assert.equal(ui.monthGrid("2028-02-02").includes("2028-02-29"),true);
  assert.equal(ui.monthGrid("2026-02-01").length,28);
  assert.ok(ui.monthGrid("2027-01-01").includes("2026-12-31"));
});
const start=html.indexOf("  const lineCalendarChanging="),stop=html.indexOf("  function lineShareOpen(",start);
assert.ok(start>0&&stop>start);
const bridge=html.slice(start,stop)+"\nlineCancelSharedEvent";
function phone(view="chat",args={}){
  const sent=[],written=[],wakes=[],isRole=view==="role-chat",group=view==="group-chat";
  const id=isRole?"friend":group?"mayday":lead;
  const initial=[active,other].map((share,i)=>({id:"m"+i,time:now-50000+i,roleOwner:args.owner||"me",
    role:"user",speaker:"user",type:"share",content:S.caption(share),share:{...share},calendarAsk:"欸，電影快開始了，妳到了嗎？"}));
  const store={loaded:structuredClone(initial),current:true,busy:false};
  const api={LineShare:S,LineCalendar:clock,Date:{now:()=>now},navigator:{},lineStorySaveBusy:false,
    window:{lineEventWake:()=>wakes.push(true)},roleCheckScope:key=>assert.ok(["owner","room"].includes(key)),
    roleHistoryKey:()=>"room",roleCatalog:()=>({groups:{},friends:{friend:{id:"friend"}}}),
    roleRead:()=>structuredClone(store.loaded),rolePlayerScope:()=>"me",lineStoryMemoryResetAt:()=>0,
    localStorage:{setItem:(key,value)=>{assert.equal(key,"room");store.loaded=JSON.parse(value);written.push("role")}},
    lineOwnedRows:messages=>messages.filter(m=>m.roleOwner==="me"),lineStore:{chats:{[id]:{messages:initial}}},
    lineGroupMessages:initial,linePushHistoryStorageId:(id,s)=>id+s,linePushStoryId:()=>"one",
    writeLineHistory:async(key,ms)=>{written.push(key);store.loaded=structuredClone(ms);args.afterSave?.(store)},
    saveLineGroupHistory:async()=>{store.loaded=structuredClone(initial);written.push("band");return true},
    roleReply:async(...data)=>{sent.push(["role",data[0],data[6]])},
    sendLinePayload:async p=>{sent.push(["direct",p.content,p.calendarCancelId]);if(args.failed)throw Error("offline")},
    sendLineGroupPayload:async p=>{sent.push(["band",p.content,p.calendarCancelId])},
    renderLine:noop,showToast:noop};
  const run=runInNewContext(bridge,api);
  const ctx={id,view,owner:"owner",valid:()=>store.current,busy:()=>store.busy};
  return {initial,store,written,sent,wakes,cancel:(notify=true,card=active,retry=false)=>run(ctx,card,notify,retry)};
}
test("one confirmed cancellation remains on the original card and notifies only its original character room",async()=>{
  for(const [kind,channel] of [["chat","direct"],["role-chat","role"],["group-chat","band"]]){
    const p=phone(kind);
    await Promise.all([p.cancel(),p.cancel()]);await p.cancel();
    assert.equal(p.sent.length,1);assert.equal(p.sent[0][0],channel);
    assert.match(p.sent[0][1],/2026\/12\/16 20:00.*看電影.*取消/);
    assert.equal(p.sent[0][2],active.id);
    assert.equal(p.store.loaded[0].calendarCancelledAt,now);
    assert.equal(p.store.loaded[0].calendarAsk,undefined);
    assert.equal(p.store.loaded[1].calendarCancelledAt,undefined);
    assert.equal(p.store.loaded.length,2);
    assert.equal(clock.candidate(p.store.loaded[0],{id:lead}),null);
    assert.ok(clock.candidate(p.store.loaded[1],{id:lead}));
    if(kind!=="group-chat")assert.ok(p.wakes.length);
  }
});
test("opt-out, late room switches, expired cards and real players never send an extra notice",async()=>{
  const quiet=phone();await quiet.cancel(false);
  assert.equal(quiet.sent.length,0);assert.equal(quiet.store.loaded[0].calendarNotify,false);
  const switched=phone("chat",{afterSave:s=>s.current=false});
  await switched.cancel();assert.equal(switched.sent.length,0);
  const late=phone();late.initial[0].calendarStart=now;
  await assert.rejects(late.cancel(),/結束/);
  for(const p of [phone("social-chat"),phone("chat",{owner:"other"})]){
    await assert.rejects(p.cancel());assert.equal(p.written.length+p.sent.length,0);
  }
  const f=phone();f.store.busy=true;await assert.rejects(f.cancel());
  assert.equal(f.initial[0].calendarCancelledAt,undefined);
  const changed=phone();await assert.rejects(changed.cancel(true,{...active,name:"別的行程"}));
  assert.equal(changed.written.length,0);
});
test("even an offline model cannot re-arm a clock or expose a late lock-screen push",async()=>{
  const p=phone("chat",{failed:true});
  const jobs=p.initial.map(m=>clock.candidate(m,{id:lead,title:"好友"}));
  const plan={scope:"me",storyId:"one",jobs};
  const orig=clock.advance(null,plan,null,now);
  await assert.rejects(p.cancel(),/offline/);
  const source=p.store.loaded[0];
  assert.equal(source.calendarCancelledAt,now);assert.ok(p.wakes.length);
  assert.equal(clock.candidate(source,{id:lead}),null);
  const stopped=clock.advance(orig.state,{...plan,jobs:jobs.slice(1),stops:[{key:jobs[0].key,end:jobs[0].end}]},null,now);
  const stale=clock.advance(stopped.state,plan,null,now);
  assert.deepEqual(stale.future.map(j=>j.key),[other.id]);
  const separate=clock.advance(stale.state,{...plan,scope:"someone-else",storyId:"two"},null,now);
  assert.deepEqual(separate.future.map(j=>j.key),[active.id,other.id]);
  assert.equal(clock.advance(stale.state,null,{key:active.id,storyId:"one",expires:jobs[0].end},jobs[0].at),null);
});
test("calendar header, month, date, detail, overflow, confirmation and two history filters are navigable",async()=>{
  const head={},main={},anchor={},handlers={},cancelledCalls=[],layers=[];
  let closed=false,checked=true;
  const root={
    classList:{add:noop},addEventListener:(type,fn)=>{handlers[type]=fn},
    querySelector:q=>q==="header"?head:q==="main a"?anchor:q==="[data-notify]"?{checked}:
      layers.find(n=>n.className.split(" ").includes(q.slice(1))),
    appendChild:el=>layers.push(el)
  };
  context.document.createElement=()=>({dataset:{},setAttribute:noop,querySelector:()=>({focus:noop}),
    remove(){layers.splice(layers.indexOf(this),1)},addEventListener:noop});
  context.document.addEventListener=noop;
  const click=(lc,extra={})=>handlers.click({target:{closest:()=>({dataset:{lc,...extra},closest:()=>true})}});
  const data=rows();
  const env={calendarHome:true,calendarAsk:true,recipient:"朋友",rows:()=>data,busy:()=>false,
    cancelEvent:(p,notify)=>{cancelledCalls.push([p.id,notify]);data[1].cancelled=now},toast:assert.fail};
  const mount=()=>ui.mount({env,root,main,alive:()=>!closed,close:()=>{closed=true},signal:{addEventListener:noop},
    esc:String,icon:()=>"<svg/>",ics:S.ics});
  mount();
  assert.match(head.innerHTML,/歷史紀錄/);assert.match(main.innerHTML,/lc-grid/);
  assert.doesNotMatch(main.innerHTML,new RegExp(done.id+"|"+cancelled.id));
  click("history");assert.match(main.innerHTML,new RegExp(cancelled.id));
  click("done");assert.match(main.innerHTML,new RegExp(done.id));assert.doesNotMatch(main.innerHTML,new RegExp(cancelled.id));
  click("back");click("",{date:active.day});click("",{event:active.id});
  assert.match(main.innerHTML,/已提醒/);assert.match(head.innerHTML,/更多選項/);
  click("more");assert.match(layers.at(-1).innerHTML,/取消行程/);
  click("cancel");assert.match(layers.at(-1).innerHTML,/checked data-notify/);
  click("dismiss");assert.equal(cancelledCalls.length,0);
  click("more");click("cancel");click("confirm");click("confirm");
  assert.deepEqual(cancelledCalls,[[active.id,true]]);
  closed=false;mount();assert.doesNotMatch(main.innerHTML,new RegExp(active.id));
  click("history");assert.match(main.innerHTML,new RegExp(active.id));
  click("",{event:active.id});assert.doesNotMatch(main.innerHTML,/加入行事曆/);
  click("more");assert.doesNotMatch(layers.at(-1).innerHTML,/取消行程/);
});
