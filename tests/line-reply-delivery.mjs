// Reproduce closed-app pushes without a push subscription, a paid API or real
// credentials. Each transaction starts at the end of the previous one.
import assert from "node:assert/strict";
import {test} from "node:test";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const source=readFileSync(new URL("../assets/line-reply.js",import.meta.url),"utf8");
function fixture(){
  const now=1797491100000,replyKey="b".repeat(32),api="https://example.test/chat";
  const row={owner:"guest:first",storyId:"s",reset:0,id:"bubble",replyKey,due:now,room:"dm:lead",title:"小藍"};
  const stored=new Map([["player",row.owner],["active",row.storyId]]);
  const calls=[],notices=[],tabs=[],messages=[];
  const indexedDB={open(){
    const r={result:{close(){},transaction(){
      const gets=[];
      const tx={objectStore:()=>({
        get(k){const req={};gets.push([k,req]);return req},
        delete(k){stored.delete(k)},put(x,k){stored.set(k,structuredClone(x))}
      })};
      queueMicrotask(()=>{
        for(const [k,r] of gets){r.result=structuredClone(stored.get(k));r.onsuccess?.()}
        tx.oncomplete();
      });
      return tx;
    }}};
    queueMicrotask(()=>r.onsuccess());return r;
  }};
  const ctx={indexedDB,TextEncoder,TextDecoder,crypto,AbortSignal,TypeError,atob,Uint8Array,URL,
    Date:{now:()=>now},setTimeout:fn=>queueMicrotask(fn),
    fetch:async(url,init)=>{calls.push(JSON.parse(init.body));return Response.json({state:"missing"})}};
  runInNewContext(source,ctx);
  const lib=ctx.LineReplyDelivery,box=lib.storage("test-app");
  const sw={registration:{scope:"https://example.test/app/",showNotification:(title,opts)=>notices.push({title,...opts})},
    clients:{matchAll:async()=>tabs}};
  const secret=crypto.getRandomValues(new Uint8Array(32));
  const boxKey=Buffer.from(secret).toString("base64url");
  const payload={replyKey,expires:now+900000};
  const push=(p={})=>box.receive({...payload,...p},api,sw);
  async function setup(data={reply:"妳等我一下喔"}){
    row.device={deviceId:"test",token:"device-only"};
    assert.ok(await box.prepare(row,boxKey));
    const key=await crypto.subtle.importKey("raw",secret,"AES-GCM",false,["encrypt"]);
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const encrypted=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:Buffer.from(replyKey)},key,Buffer.from(JSON.stringify(data)));
    payload.box=Buffer.concat([iv,Buffer.from(encrypted)]).toString("base64url");
    assert.ok(!JSON.stringify([...stored.values()]).includes(boxKey));
  }
  return {now,row,box,lib,calls,notices,stored,ctx,push,setup,tabs,messages,payload,sw};
}
test("only finished replies notify, with one separate notification per bubble in order and no replay",async()=>{
  const d=fixture();await d.setup({reply:"要下雨了\n記得拿傘\n我去接妳"});
  assert.equal(d.notices.length,0);
  await Promise.all([d.push(),d.push()]);
  assert.deepEqual(d.notices.map(n=>n.body),["要下雨了","記得拿傘","我去接妳"]);
  assert.equal(new Set(d.notices.map(n=>n.tag)).size,3);
  assert.equal(d.calls.length,0);
  assert.equal(d.notices[0].title,d.row.title);
  assert.deepEqual(Object.keys(d.notices[0].data),["type","replyKey"]);
  assert.equal(d.stored.get("reply-v1/"+d.row.replyKey).key,null);
  const cached=await d.box.take(d.row,true);
  assert.equal(cached.data.reply,d.notices.map(n=>n.body).join("\n"));
  assert.equal(cached.notified,true);
  assert.equal((await d.box.route(d.row.replyKey)).room,d.row.room);
  await d.push();assert.equal(d.notices.length,3);
});
test("cross-account, old story, expired and cancelled notifications stay invisible",async()=>{
  for(const kind of ["player","active","expired","cancel","id"]){
    const d=fixture();await d.setup();
    if(kind==="cancel")await d.box.drop(d.row);
    else d.stored.set(kind,"other");
    await d.push(kind==="expired"?{expires:d.now}:kind==="id"?{replyKey:"invalid"}:{});
    assert.equal(d.calls.length,0);assert.equal(d.notices.length,0);
    assert.equal(await d.box.route(d.row.replyKey),undefined);
  }
});
test("a foreground claim suppresses a late push and a visible scope uses the in-game banner",async()=>{
  const d=fixture();await d.setup();
  assert.equal(await d.box.take(d.row,false),null);
  await d.push();assert.equal(d.notices.length,0);
  await d.setup();
  d.tabs.push({url:"https://example.test/app/",visibilityState:"visible",postMessage:m=>d.messages.push(m)});
  await d.push();
  assert.equal(d.notices.length,0);assert.equal(d.messages.length,1);
  assert.equal((await d.box.take(d.row,false)).notified,false);
});
test("no typing, error or blank push on failed, missing, tampered or empty result",async()=>{
  const d=fixture();await d.setup({reply:" "});
  await d.push({box:undefined});await d.push();
  await assert.rejects(()=>d.push({box:"not-valid"}));
  assert.equal(d.notices.length,0);
  assert.equal(d.calls.length,1);
  assert.deepEqual(Object.keys(d.calls[0]).sort(),["deviceId","replyKey","token"]);
});
test("tap on first bubble stops the series, keeps all replies, and labels each speaker",async()=>{
  const d=fixture();Object.assign(d.row,{room:"band",group:true,names:{a:"阿甲",b:"阿乙"}});
  await d.setup({groupMessages:[{speaker:"a",text:"晚安"},{speaker:"b",text:"明天見"}]});
  d.sw.registration.showNotification=async(title,opts)=>{
    d.notices.push(opts.body);
    await d.box.route(opts.data.replyKey,true);
  };
  await d.push();
  assert.deepEqual(d.notices,["阿甲：晚安"]);
  assert.equal((await d.box.take(d.row,true)).data.groupMessages.length,2);
  const labels=d.lib.previews({roleReplies:[{speaker:"a",text:"先說"},{speaker:"b",text:"後說"}]},
    {...d.row,room:"role:abc"});
  assert.deepEqual([...labels],["阿甲：先說","阿乙：後說"]);
});
test("long encrypted results can be retrieved on this device without a second model request",async()=>{
  const d=fixture();await d.setup();
  d.ctx.fetch=async()=>Response.json({state:"ready",box:d.payload.box});
  await d.push({box:undefined});
  assert.equal(d.notices[0].body,"妳等我一下喔");
});

test("returning mid-series transfers only the unseen bubbles and never repeats the provider call",async()=>{
  for(const first of [1,2]){
    const d=fixture();
    const parts=["等妳喔","在轉角","妳慢慢來"];
    await d.setup({reply:parts.join("\n")});
    let during;
    d.sw.registration.showNotification=async(title,opts)=>{
      d.notices.push(opts.body);
      if(d.notices.length===first){
        d.tabs.push({url:d.sw.registration.scope,visibilityState:"visible",postMessage:m=>d.messages.push(m)});
        during=await d.box.take(d.row,true);
      }
    };
    await d.push();
    assert.equal(during?.delivering,true);
    assert.deepEqual(d.notices,parts.slice(0,first));
    assert.equal(d.messages.length,1);
    const resumed=await d.box.take(d.row,false);
    assert.equal(resumed.notified,false);
    assert.equal(resumed.notifiedCount,first);
    assert.deepEqual([...d.lib.previews(resumed.data,d.row)].slice(resumed.notifiedCount),parts.slice(first));
    assert.equal(await d.box.take(d.row,false),null);
    assert.equal(d.calls.length,0);
  }
});

test("retry a dropped connection once with the original key and skip a superseded turn",async()=>{
  for(const cancelled of [false,true]){
    const d=fixture();await d.setup();
    const body={replyKey:d.row.replyKey,deviceId:d.row.device.deviceId,due:d.row.due+10000};
    d.row.due=body.due;
    d.stored.get("reply-v1/"+d.row.replyKey).due=body.due;
    const keys=[];
    d.ctx.fetch=async(url,init)=>{
      keys.push(JSON.parse(init.body).replyKey);
      if(keys.length===1){
        if(cancelled)await d.box.drop(d.row);
        throw new TypeError("offline");
      }
      return Response.json({state:"waiting"});
    };
    await d.box.start("https://example.test",body);
    assert.deepEqual(keys,cancelled?[body.replyKey]:[body.replyKey,body.replyKey]);
  }
});
