// Run the registered worker listeners against a real, isolated IndexedDB.
// Notifications and clients stay in this page. No provider or device is used.
import assert from "node:assert/strict";
import {existsSync,readFileSync} from "node:fs";
import {createRequire} from "node:module";
import test from "node:test";

let chromium;
try{({chromium}=createRequire(import.meta.url)("playwright"))}catch{}
const executablePath=process.env.CHROMIUM_PATH||"/usr/bin/chromium";
const worker=readFileSync(new URL("../sw.js",import.meta.url),"utf8");
const owner="guest:43a87c3d-1171-4b78-b38e-f232987598ca",other="player:other";
const pushId="daily-210015",storyId="story-travel",characterId="chen";

async function deliver({worker,owner,other,pushId,storyId,characterId,mode}){
  const scope=location.href,listeners={},shown=[],signals=[],opened=[];
  const clients=[{url:scope,focus(){},postMessage:m=>signals.push(m)}];
  const self={
    addEventListener:(type,fn)=>listeners[type]=fn,
    registration:{scope,showNotification:async(title,options)=>shown.push({title,...options})},
    clients:{matchAll:async()=>clients,openWindow:async url=>opened.push(url)}
  };
  new Function("self",worker)(self);
  function dispatch(type,event){
    let task;
    listeners[type]({...event,waitUntil:p=>task=p});
    if(!task)throw Error("Worker did not register a task for "+type);
    return task;
  }
  function open(name,store,options){
    return new Promise((resolve,reject)=>{
      const req=indexedDB.open("1206ashin-"+name,1);
      req.onupgradeneeded=()=>req.result.createObjectStore(store,options);
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>reject(req.error);
    });
  }
  const routes=await open("push-route-v1","routing");
  const history=await open("line-history","chats",{keyPath:"id"});
  const id=storyId==="default"?characterId:characterId+"::story::"+storyId;
  const initial={id:"older",role:"user",content:"原本的對話",roleOwner:other,time:Date.now()-60000};
  const routing=routes.transaction("routing","readwrite").objectStore("routing");
  routing.put(storyId,"active");
  if(mode!=="missing")routing.put(owner,"player");
  const follow={owner:other,storyId,scope:"a".repeat(32),closed:0};
  if(mode==="stale")routing.put(follow,"follow");
  history.transaction("chats","readwrite").objectStore("chats").put({id,messages:[initial]});
  const read=()=>new Promise((resolve,reject)=>{
    const req=history.transaction("chats").objectStore("chats").getAll();
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
  // A device can reject the transaction after the put request was queued.
  // Abort that real transaction to check that no preview escapes on failure.
  let aborted=0,badgeErrors=0;
  const {put,get}=IDBObjectStore.prototype;
  if(mode==="abort"||mode==="retry")IDBObjectStore.prototype.put=function(...args){
    const request=put.apply(this,args);
    if(this.name==="chats"&&(mode==="abort"||!aborted)){aborted++;this.transaction.abort()}
    return request;
  };
  if(mode==="badge")IDBObjectStore.prototype.get=function(...args){
    if(this.name==="chats"&&this.transaction.mode==="readonly"){
      badgeErrors++;
      throw new DOMException("Badge storage unavailable","UnknownError");
    }
    return get.apply(this,args);
  };
  const push=body=>dispatch("push",{data:{json:()=>({
    id:mode==="stale"?"daily-210010":pushId,characterId,storyId,body,parts:[body],title:"LINE",sentAt:Date.now(),
    // A payload cannot choose the local owner, even if the ID is well formed.
    roleOwner:"player:untrusted",
    ...(mode==="stale"?{dailyFollow:{scope:follow.scope,key:210010}}:{})
  })}});
  try{
    if(mode==="owners"){
      routes.transaction("routing","readwrite").objectStore("routing").put(other,"player");
      await push("另一個人的訊息");
      routes.transaction("routing","readwrite").objectStore("routing").put(owner,"player");
      await Promise.all([push("今天去車站嗎"),push("今天去車站嗎")]);
      await push("重送時不應改寫內容");
    }else await push("今天去車站嗎");
    if(mode==="tap"&&shown.length){
      const tap=()=>dispatch("notificationclick",{notification:{data:shown[0].data,close(){}}});
      const unrelated=()=>{throw Error("Tapped a frame or a different page")};
      clients.unshift({url:scope,frameType:"nested",focus:unrelated,postMessage:unrelated},
        {url:scope+"other/index.html",focus:unrelated,postMessage:unrelated});
      await tap();
      clients.pop();
      await tap();
    }
    return {records:await read(),initial,shown,signals,opened,aborted,badgeErrors};
  }finally{
    IDBObjectStore.prototype.put=put;
    IDBObjectStore.prototype.get=get;
    routes.close();
    history.close();
  }
}

test("Proactive LINE pushes belong to the current local phone",{
  skip:!chromium||!existsSync(executablePath)
},async t=>{
  const browser=await chromium.launch({executablePath,headless:true,args:["--no-sandbox","--disable-dev-shm-usage"]});
  t.after(()=>browser.close());
  async function run(mode,story=storyId){
    const page=await browser.newPage({serviceWorkers:"block"});
    try{
      await page.route("**/*",r=>r.fulfill({contentType:"text/html",body:"<!doctype html>"}));
      await page.goto("https://phone.test/1206/");
      return await page.evaluate(deliver,{worker,mode,owner,other,pushId,storyId:story,characterId});
    }finally{await page.close()}
  }
  for(const [mode,name] of [
    ["abort","an aborted history write cannot announce a missing message"],
    ["missing","a missing local player cannot create an unowned message"],
    ["stale","a follow route for another player cannot reassign the greeting"]
  ])await t.test(name,async()=>{
    const result=await run(mode);
    if(mode==="abort")assert.equal(result.aborted,2);
    assert.deepEqual(result.records,[{id:"chen::story::"+storyId,messages:[result.initial]}]);
    assert.deepEqual(result.shown,[]);
    assert.deepEqual(result.signals,[]);
  });
  await t.test("a temporary abort recovers with one stored message and one notification",async()=>{
    const result=await run("retry");
    assert.equal(result.aborted,1);
    assert.deepEqual(result.records[0].messages.map(m=>m.content),[result.initial.content,"今天去車站嗎"]);
    assert.equal(result.shown.length,1);
    assert.equal(result.signals.length,1);
  });
  await t.test("an optional badge read cannot suppress a committed greeting",async()=>{
    const {records,badgeErrors,shown,signals}=await run("badge");
    assert.ok(badgeErrors>0);
    assert.equal(records[0].messages.at(-1).roleOwner,owner);
    assert.deepEqual(shown.map(n=>n.data.pushId),[pushId]);
    assert.deepEqual(signals.map(m=>m.pushId),[pushId]);
  });
  await t.test("two owners may share an ID, including simultaneous retries for one owner",async()=>{
    const {records,initial,shown,signals}=await run("owners","default");
    assert.deepEqual(records.map(r=>r.id),[characterId]);
    const [first,...pushes]=records[0].messages;
    assert.deepEqual(first,initial);
    assert.deepEqual(pushes.map(m=>[m.id,m.roleOwner,m.content]),[
      ["push-"+pushId+"-0",other,"另一個人的訊息"],
      ["push-"+pushId+"-0",owner,"今天去車站嗎"]
    ]);
    assert.deepEqual(shown.map(n=>n.body),["另一個人的訊息","今天去車站嗎"]);
    assert.deepEqual(signals.map(m=>m.pushId),[pushId,pushId]);
  });
  await t.test("tapping a stored greeting passes its exact ID to either a live or a new window",async()=>{
    const {records,shown,signals,opened}=await run("tap");
    assert.deepEqual(records.map(r=>r.id),[characterId+"::story::"+storyId]);
    const row=records[0].messages.at(-1);
    assert.deepEqual([row.id,row.roleOwner,row.content],["push-"+pushId+"-0",owner,"今天去車站嗎"]);
    assert.equal(shown.length,1);
    const route=m=>[m.type,m.characterId,m.storyId,m.pushId];
    const target=["LINE_OPEN_CHARACTER_CHAT",characterId,storyId,pushId];
    assert.deepEqual(route(shown[0].data),target);
    assert.deepEqual(signals.map(route),[["LINE_PUSH_RECEIVED",characterId,storyId,pushId],target]);
    assert.equal(opened.length,1);
    const params=new URL(opened[0]).searchParams;
    assert.deepEqual(["lineNotification","lineStory","linePushId"].map(k=>params.get(k)),target.slice(1));
    assert.ok(!decodeURIComponent(opened[0]).includes(row.content));
  });
});
