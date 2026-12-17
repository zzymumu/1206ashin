// Node 22.13+ for node:sqlite. Use an ephemeral database and mock the HTTP
// endpoint only. The actual request, scheduling, VAPID and push code run.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import worker from '../worker/index.js';

const key='a'.repeat(32), other='b'.repeat(32), device='first-device-1234', second='second-device-1234';
const start=1797491100000, ttl=900000;

async function fixture(t) {
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  db.exec(readFileSync(new URL('../migrations/0001_player_social.sql',import.meta.url),'utf8').repeat(2));
  const env={DB:{prepare(sql){
    const stmt=db.prepare(sql);
    return {bind(...args){
      return {
        run:async()=>({meta:stmt.run(...args)}),
        first:async()=>stmt.get(...args),
        all:async()=>({results:stmt.all(...args)})
      };
    }};
  }}};
  const timers=[], tasks=[], pushes=[], encoded=[], responses=[],calls=[],answers=[];
  const {encode}=TextEncoder.prototype;
  t.mock.method(TextEncoder.prototype,'encode',function(s){
    if (typeof s==='string' && s.startsWith('{"replyKey":')) encoded.push(JSON.parse(s));
    return encode.call(this,s);
  });
  let now=start;
  t.mock.method(Date,'now',()=>now);
  t.mock.method(globalThis,'fetch',async(url,{headers,body})=>{
    if (url==="https://api.deepseek.com/chat/completions") {
      calls.push(JSON.parse(body));
      const answer=await (answers.shift()??'我也想喝紅茶');
      if (answer instanceof Response) return answer;
      return Response.json({choices:[{message:{content:answer},finish_reason:'stop'}]});
    }
    pushes.push({url,headers,body});
    return new Response(null,{status:responses.shift()??201});
  });
  const ctx={waitUntil(task){tasks.push(task)}};
  const request=async(path,body,id=device,context=ctx)=>{
    const res=await worker.fetch(new Request('https://example.test/push/'+path,{
      method:'POST',headers:{Origin:'https://zzymumu.github.io','Content-Type':'application/json'},
      body:JSON.stringify({deviceId:id,token:id.repeat(3),...body})
    }),env,context);
    return {status:res.status,...await res.json()};
  };
  const pair=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
  const p256dh=Buffer.from(await crypto.subtle.exportKey('raw',pair.publicKey)).toString('base64url');
  const auth=Buffer.alloc(16,7).toString('base64url');
  for(const id of [device,second]){
    assert.equal((await request('subscribe',{subscription:{endpoint:'https://push.apple.com/'+id,keys:{p256dh,auth}}},id)).status,200);
  }
  t.mock.method(globalThis,'setTimeout',(fn,ms)=>{
    if(ms<=2000) return queueMicrotask(fn);
    timers.push({fn,due:now+ms});
  });
  const tick=elapsed=>{now=start+elapsed};
  return {
    calls,answers,read:(replyKey=key,id=device)=>request("reply-result",{replyKey},id),post:(...args)=>request('reply',...args), request, timers, tasks, pushes, encoded, responses, tick,
    rows:()=>db.prepare('SELECT * FROM line_reply_jobs ORDER BY device_id').all(),
    cron:()=>worker.scheduled({},env,{}),
    flush:async elapsed=>{tick(elapsed);for(const timer of timers) if(timer.due<=now) timer.fn();await Promise.all(tasks)}
  };
}

const apiConfig={provider:"deepseek",model:"deepseek-v4-pro",apiKey:"temporary-api-key-123"};
const boxKey=Buffer.alloc(32,88).toString("base64url");
const messages=[{role:"user",content:"我們一起喝紅茶嗎"}];
const chat={apiConfig,messages,characterId:"chen"};
const job={replyKey:key,boxKey,due:start,chat};

async function openBox(box,replyKey=key) {
  const bytes=Buffer.from(box,'base64url');
  const secret=await crypto.subtle.importKey('raw',Buffer.from(boxKey,'base64url'),'AES-GCM',false,['decrypt']);
  const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(0,12),additionalData:Buffer.from(replyKey)},secret,bytes.subarray(12));
  return JSON.parse(Buffer.from(data).toString());
}
async function registered(f,count=1) {
  // WebCrypto hashing runs off the JS thread. Wait for the actual registration,
  // irrespective of how many event-loop ticks run while other suites are busy.
  const stop=performance.now()+3000;
  while(f.tasks.length<count&&performance.now()<stop)await new Promise(resolve=>setImmediate(resolve));
  assert.equal(f.tasks.length,count);
}

test("only authenticated LINE text is accepted, other device cannot read a response",async t=>{
  const f=await fixture(t);
  for (const bad of [{boxKey:'oops'},{replyKey:'bad'},{due:start+45001},{chat:{}},
    ...[{apiConfig:null},{channelMode:'date'},{gameMode:'draw'},{groupPoll:{}},{xFandom:{}},{novelSimulator:{}},{image:'x'},
      {messages:[{role:'user',content:[{type:'image_url'}]}]},{voiceRequested:true}].map(extra=>({chat:{...chat,...extra}}))]){
    assert.equal((await f.post({...job,...bad})).status,400);
  }
  assert.equal((await f.post({...job,token:'wrong'.repeat(20)})).status,403);
  assert.equal(f.tasks.length,0);
  await f.post(job);
  assert.equal((await f.read(key,second)).state,'missing');
  assert.equal((await f.read()).state,'ready');
  assert.equal((await f.request("reply-result",{replyKey:key,token:"wrong".repeat(20)})).status,403);
});

test("one model request at due, never push until valid output, cancel while running does not replay",async t=>{
  const f=await fixture(t);
  let release;
  f.answers.push(new Promise(resolve=>{release=resolve}));
  const request=f.post({...job,due:start+30000});
  await registered(f);
  assert.equal((await f.read()).state,"waiting");
  assert.equal((await f.post({...job,due:start+1000})).state,"waiting");
  assert.equal(f.tasks.length,1);assert.equal(f.calls.length,0);
  assert.equal(f.timers[0].due,start+30000);
  f.tick(29999);await f.cron();assert.equal(f.pushes.length,0);
  f.tick(30000);f.timers[0].fn();
  for(let i=0;i<200&&!f.calls.length;i++)await new Promise(resolve=>setImmediate(resolve));
  assert.equal(f.calls.length,1);assert.equal(f.pushes.length,0);
  assert.equal((await f.post({replyKey:key,cancel:true})).state,'running');
  release("我也想喝紅茶");
  const result=await request;
  assert.equal(result.state,"ready");assert.equal(f.pushes.length,1);
  assert.equal(f.encoded[0].replyKey,key);assert.equal(f.encoded[0].expires,start+30000+ttl);
  assert.equal(f.encoded[0].box,result.box);
  assert.equal((await openBox(result.box)).reply,"我也想喝紅茶");
  await assert.rejects(()=>openBox(result.box,other));
  assert.equal((await f.post({replyKey:key,cancel:true})).box,result.box);
  assert.equal((await f.post({...job,due:start+30000})).box,result.box);
  assert.equal(f.calls.length,1);assert.equal(f.pushes.length,1);
  for(const field of [apiConfig.apiKey,boxKey,messages[0].content,"我也想喝紅茶"]){
    assert.equal(JSON.stringify([f.rows(),f.encoded]).includes(field),false);
  }
  f.tick(30000+ttl);await f.cron();assert.equal(f.rows().length,0);
});

test("cancellation can precede registration and wins atomically while waiting",async t=>{
  const f=await fixture(t);
  await f.post({replyKey:key,cancel:true});
  assert.equal((await f.post(job)).state,"cancelled");
  const pending=f.post({...job,replyKey:other,due:start+30000});
  await registered(f);
  assert.equal((await f.post({replyKey:other,cancel:true})).state,'cancelled');
  await f.flush(30000);
  assert.equal((await pending).state,'cancelled');
  assert.equal(f.calls.length,0);assert.equal(f.pushes.length,0);
});

test("group and custom chat are encrypted using their native response shapes",async t=>{
  const f=await fixture(t);
  f.answers.push(JSON.stringify({messages:[{speaker:"ashin",text:"我要一杯"}]}));
  const group=await f.post({...job,chat:{...chat,characterId:"group",groupMode:true}});
  assert.equal((await openBox(group.box)).groupMessages.at(-1).text,"我要一杯");
  f.answers.push(JSON.stringify({replies:[{speaker:"extra",text:"還要珍珠"}]}));
  const role=await f.post({...job,replyKey:other,chat:{apiConfig,roleFriendChat:true,members:[{id:"extra",name:"小軒"}],
    transcript:[{speaker:"user",text:"飲料呢",visibleTo:["extra"]}]}});
  assert.equal((await openBox(role.box,other)).roleReplies.at(-1).text,"還要珍珠");
  assert.equal(f.pushes.length,2);
});

test("oversized encrypted reply stays retrievable even when Web Push fails",async t=>{
  const f=await fixture(t);
  f.responses.push(410);
  f.answers.push("喝珍珠奶茶".repeat(200));
  const reply=await f.post(job);
  assert.ok(reply.box.length>2600);
  assert.deepEqual(f.encoded,[{replyKey:key,expires:start+ttl}]);
  assert.equal((await f.read()).box,reply.box);
  assert.equal(f.calls.length,1);
});

test("failed and interrupted requests produce no push",async t=>{
  const f=await fixture(t);
  f.answers.push(new Response(null,{status:401}));
  assert.equal((await f.post(job)).state,"failed");
  assert.equal((await f.post(job)).state,"failed");
  const pending=f.post({...job,replyKey:other,due:start+30000});
  for(let i=0;i<200&&f.tasks.length<2;i++)await new Promise(resolve=>setImmediate(resolve));
  f.tick(45000);
  assert.equal((await f.read(other)).state,'failed');
  await f.flush(45000);
  assert.equal((await pending).state,'failed');
  assert.equal(f.calls.length,1);
  assert.equal(f.pushes.length,0);
});

test("discard tardy provider output after the phone recovers a stale running request",async t=>{
  const f=await fixture(t);
  let release;
  f.answers.push(new Promise(resolve=>{release=resolve}));
  const pending=f.post(job);
  await registered(f);
  for(let i=0;i<200&&!f.calls.length;i++) await new Promise(resolve=>setImmediate(resolve));
  assert.equal((await f.read()).state,'running');
  f.tick(145000);
  assert.equal((await f.read()).state,'failed');
  release("這則訊息來遲了");
  assert.equal((await pending).state,'failed');
  assert.equal(f.pushes.length,0);
  assert.equal(f.rows()[0].box,null);
});

test("early registration keeps the first deadline and only the newest short-text revision fires, even with packet loss",async t=>{
  const f=await fixture(t);
  const next=(i,text)=>({...job,early:true,due:start+30000,replyKey:'f'.repeat(26)+String(i).padStart(6,'0'),
    chat:{...chat,messages:[{role:'user',content:text}]}});
  const a=next(1,'一起'),b=next(2,'一起去吃'),c=next(3,'一起去吃冰');
  const first=f.post(a);await registered(f);
  f.tick(18000);
  // The second revision and both separate cancellations never arrive.
  const latest=f.post(c);await registered(f,2);
  assert.equal((await f.read(a.replyKey)).state,'cancelled');
  assert.equal((await f.post(b)).state,'cancelled');
  assert.equal((await f.post(c)).state,'waiting');
  assert.equal(f.tasks.length,2);
  assert.equal(f.timers[0].due,f.timers[1].due);
  assert.ok(f.timers[0].due>=start+30000&&f.timers[0].due<=start+31000);
  f.tick(29999);
  assert.equal(f.calls.length,0);
  assert.equal(f.pushes.length,0);
  await f.flush(31000);
  assert.equal((await first).state,'cancelled');
  assert.equal((await latest).state,'ready');
  assert.equal(f.calls.length,1);
  assert.match(JSON.stringify(f.calls[0].messages),/一起去吃冰/);
  assert.equal(f.pushes.length,1);
  assert.equal(f.encoded[0].replyKey,c.replyKey);
  assert.ok(!JSON.stringify(f.rows()).includes("一起去吃冰"));
});

test("a foreground claim at 30 seconds cancels its backup without touching another room or device",async t=>{
  const f=await fixture(t);
  const backup={...job,early:true,due:start+30000};
  const first=f.post(backup);await registered(f);
  const concurrent=f.post({...backup,replyKey:other});await registered(f,2);
  const anotherDevice=f.request('reply',backup,second);await registered(f,3);
  f.tick(30000);
  assert.equal((await f.post({cancel:true,replyKey:key})).state,'cancelled');
  assert.equal(f.calls.length,0);
  assert.equal((await f.read(other)).state,'waiting');
  assert.equal((await f.read(key,second)).state,'waiting');
  await f.flush(31000);
  assert.equal((await first).state,'cancelled');
  assert.equal((await concurrent).state,'ready');
  assert.equal((await anotherDevice).state,'ready');
  assert.equal(f.pushes.length,2);
  assert.equal(f.calls.length,2);
});

test("a blank DeepSeek group turn exhausts one repair, never sends a push or restarts on return",async t=>{
  const f=await fixture(t);
  const group={...job,chat:{...chat,characterId:"group",groupMode:true,messages:[{role:"user",content:"wo mei shi a"}]}};
  f.answers.push("   ","\n ");
  const first=await f.post(group);
  assert.equal(first.state,"failed");
  assert.equal(first.groupExhausted,true);
  assert.equal(first.box,undefined);
  assert.equal((await f.read()).groupExhausted,true);
  assert.equal((await f.post({replyKey:key,cancel:true})).groupExhausted,true);
  assert.equal((await f.post(group)).groupExhausted,true);
  assert.equal((await f.read(key,second)).state,"missing");
  assert.deepEqual(f.calls.map(c=>c.thinking.type),["enabled","disabled"]);
  assert.ok(f.calls.every(c=>!c.response_format));
  assert.doesNotMatch(JSON.stringify(f.rows()),/wo mei shi a|temporary-api-key/);
  assert.equal(f.pushes.length,0);
});
