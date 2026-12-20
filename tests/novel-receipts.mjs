// Two real receipt controllers sharing one logical phone and one book.
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import test from "node:test";
import assert from "node:assert/strict";
const code=readFileSync(new URL("../assets/chapter-jobs.js",import.meta.url),"utf8");
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function harness(){
  const saved=new Map(),calls=[],events=[],clock={now:()=>now};
  let book={id:"story",rev:4},now=1;
  const preferences={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)};
  const db={get:async()=>book,save:async next=>book={...next,rev:book.rev+1}};
  const responders={},held=new Set();
  const locks={async request(name,options,fn){
    if(held.has(name))return fn(null);
    held.add(name);
    try{return await fn({name})}finally{held.delete(name)}
  }};
  function tab(name){
    const window={addEventListener(){},navigator:{locks}},document={addEventListener(){}};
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
  return {a,b,r,calls,events,start,answer:(name,event)=>responders[name](event),read:()=>book,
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
