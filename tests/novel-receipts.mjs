// Two real receipt controllers sharing one logical phone and one book.
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import test from "node:test";
import assert from "node:assert/strict";
const code=readFileSync(new URL("../assets/chapter-jobs.js",import.meta.url),"utf8");
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function harness({requestId,phone,beforeWrite}={}){
  const saved=new Map(),calls=[],events=[],clock={now:()=>now};
  let book={id:"story",rev:4,chapterAction:{action:"初始行動",requestId}},now=1;
  const guards=[];
  const restore=requestId=>book={id:"story",rev:4,chapterAction:{action:"回檔後的新行動",requestId}};
  const preferences={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)};
  const db={get:async()=>book,save:async(next,remove,receipt)=>{
    guards.push(receipt);
    beforeWrite?.(restore);
    if(receipt&&receipt.requestId!==book.chapterAction?.requestId)throw Error("書架已經切換");
    return book={...next,rev:book.rev+1};
  }};
  const responders={},held=new Set();
  const locks={async request(name,options,fn){
    if(held.has(name))return fn(null);
    held.add(name);
    try{return await fn({name})}finally{held.delete(name)}
  }};
  function tab(name,StoryPhone=phone){
    const window={StoryPhone,addEventListener(){},navigator:{locks}},document={addEventListener(){}};
    runInNewContext(code,{window,document,crypto,Date:clock,queueMicrotask,setTimeout(){},clearTimeout(){}});
    const env={direct:()=>new Promise(resolve=>{calls.push("direct");responders.direct=resolve}),dbName:"offline",preferences,settings:()=>({}),post:async req=>{
      calls.push(req.op);
      if(req.op==="start"||req.op==="status")return new Promise(resolve=>responders[name]=resolve);
    }};
    return window.createChapterJobs(env,db,(item,r,body)=>({...item,chapter:body.chapter}));
  }
  const a=tab("A"),b=tab("B");
  const start=()=>a.start(book,{writing:{words:300}},false);
  const r=start();
  b.watch(r,event=>{if(event.done)events.push(event)});
  return {a,b,r,calls,events,start,tab,restore,guards,saved,answer:(name,event)=>responders[name](event),read:()=>book,
    expire(){now+=86400001}};
}
const valid={state:"ready",body:{chapter:"外頭的雨停了。"}};
test("completion in one window notifies another reader once even with a late status",async()=>{
  const {a,b,r,answer,events,calls,read}=harness();
  b.wake();
  answer("A",valid);await tick();
  b.wake();await tick();
  answer("B",{state:"expired"});await tick();
  b.wake();await tick();
  assert.equal(events.length,1);
  assert(!events[0].error);
  assert.equal(a.byRun(r.run).error,"");
  assert.equal(read().rev,5);
  assert.equal(calls.filter(op=>op==="start").length,1);
  assert.equal(calls.filter(op=>op==="ack").length,1);
});
test("a consumed receipt is recovered from the matching saved chapter without a second generation",async()=>{
  const {a,b,r,answer,events,calls,read}=harness();
  answer("A",valid);await tick();
  a.consume(r);
  b.wake();await tick();b.wake();await tick();
  assert.equal(events.length,1);
  assert(!events[0].error);
  assert.equal(read().receivedChapter,r.id);
  assert.equal(calls.filter(op=>op==="start").length,1);
  assert.equal(b.byRun(r.run),undefined);
});
test("expiration ends the waiting state without submitting the old action",async()=>{
  const {b,calls,events,expire}=harness();
  expire();b.wake();await tick();
  assert.equal(events.length,1);
  assert.match(events[0].error,/保留/);
  assert.deepEqual(calls,["start"]);
});
test("a replacement does not inherit old listeners, a late reply cannot finish the new job",async()=>{
  const {a,b,r,start,answer,events,read}=harness();
  b.wake();
  a.cancel(r);const fresh=start();
  answer("B",valid);await tick();
  b.wake();await tick();
  assert.equal(events.length,1);assert(events[0].error);
  assert.equal(a.byRun(r.run).id,fresh.id);
  assert.equal(read().rev,4);
  answer("A",valid);await tick();
  assert.equal(read().receivedChapter,fresh.id);
  assert.equal(events.length,1);
});

test("opening the same book elsewhere cannot interrupt a live foreground fallback",async()=>{
  const {a,b,r,calls,events,answer,read}=harness();
  answer("A",{state:"unavailable"});
  await tick();
  assert(a.byRun(r.run).direct);
  b.wake();await tick();
  assert.equal(events.length,0);
  assert(!a.byRun(r.run).done);
  answer("direct",valid.body);await tick();
  b.wake();await tick();
  assert.equal(read().chapter,valid.body.chapter);
  assert.equal(events.length,1);assert(!events[0].error);
  assert.equal(calls.filter(op=>op==="direct").length,1);
});

test("only the precise submitted action can receive a result after a reload, even on the same revision",async()=>{
  for(const [sent,reloaded] of [["first","second"],["first",undefined],[undefined,"new"]]){
    const {restore,tab,answer,read,guards,calls,r}=harness({requestId:sent});
    assert.equal(r.requestId,sent);
    restore(reloaded);
    const fresh=tab("fresh");
    fresh.wake();
    answer("fresh",valid);await tick();
    assert.equal(read().rev,4);
    assert.equal(read().chapter,undefined);
    assert.equal(read().chapterAction.action,"回檔後的新行動");
    assert.equal(guards.length,0);
    assert.match(fresh.byRun(r.run).error,/已保留/);
    assert.equal(calls.filter(op=>op==="start").length,1);
  }
});

test("matching legacy and current receipts both survive reload without copying private fields",async()=>{
  for(const requestId of [undefined,"same"]){
    const {tab,r,answer,read,guards,saved}=harness({requestId});
    assert.doesNotMatch([...saved.values()].join(""),/初始行動/);
    tab("fresh").wake();
    answer("fresh",valid);await tick();
    assert.equal(read().receivedChapter,r.id);
    assert.equal(guards.length,1);
    assert.equal(guards[0].requestId,requestId);
    assert.equal(guards[0].token,undefined);
    assert.equal(read().rev,5);
  }
});

test("the transaction also checks the action if restoration happens after reading the save",async()=>{
  const {answer,guards,read,b,r}=harness({requestId:"first",beforeWrite:restore=>restore("second")});
  answer("A",valid);await tick();
  assert.equal(guards[0].requestId,"first");
  assert.equal(read().rev,4);
  assert.equal(read().chapter,undefined);
  b.wake();answer("B",valid);await tick();
  assert.match(b.byRun(r.run).error,/已保留/);
  assert.equal(guards.length,1);
});

test("a phone change hides pending and completed receipts and stops old tabs committing",async()=>{
  let account="player:a";
  const phone=owner=>({accountAtLaunch:()=>owner,assertCurrent(){if(owner!==account)throw Error("已切換帳號")}});
  const {a,tab,answer,read,calls,r,guards}=harness({requestId:"shared",phone:phone(account)});
  account="player:b";
  const b=tab("other",phone(account));
  assert.equal(a.has(r.id),false);
  assert.equal(b.has(r.id),false);
  assert.equal(b.byRun(r.run),undefined);
  b.wake();
  answer("A",valid);await tick();
  assert.equal(guards.length,0);
  assert.deepEqual(calls,["start"]);
  account="player:a";
  a.wake();answer("A",valid);await tick();
  assert.equal(read().receivedChapter,r.id);
  account="player:b";
  assert.equal(b.has(r.id),false);
});

test("the original guest receipt remains available after the first account adopts it",async()=>{
  const {tab,answer,read,r}=harness({requestId:"guest",phone:{accountAtLaunch:()=>"guest:original"}});
  const adopted=tab("first",{accountAtLaunch:()=>"player:first",owns:o=>o==="guest:original"});
  assert.equal(adopted.has(r.id),true);
  adopted.wake();answer("first",valid);await tick();
  assert.equal(read().receivedChapter,r.id);
});
