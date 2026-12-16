import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import worker from "../worker/index.js";
import "../assets/x-world.js";

const W=globalThis.XWorld;
const read=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8");
const html=read("index.html"), chen=html.includes('data-phone="1206"');
const hero=chen?"阿信":"怪獸";
const now=Date.parse("2026-12-16T12:05:00+08:00"),day=86400000;
function settings(relationship,other={}){
  const data=chen?{relationship:{status:relationship},worldline:"現代平行世界，唱片行"}:
    {relationship,storyWorld:"modern"};
  return W.setting({...data,storyPeriod:"2026",...other},chen);
}
const normal=settings(chen?"朋友":"friends");
const maybe=settings(chen?"曖昧中":"ambiguous");
const couple=settings(chen?"交往中":"dating");
const start=(c=couple)=>{const s=W.create();W.evolve(s,c,now);return s};
const find=(s,id)=>s.posts.find(p=>p.id===id);
const fan=(s,id)=>s.posts.find(p=>p.a===id&&!p.p&&!p.q);
const alternate=s=>W.account(s,{name:"誰來管我",tag:"mysecond",avatar:"rose"});
test("Only the matching modern storyline and the actual relationship start speculation",()=>{
  assert.equal(couple.hero,hero);
  assert.equal(couple.stage,"new");assert.equal(maybe.stage,"maybe");
  assert.equal(normal.stage,"");
  assert.equal(settings(chen?"穩定交往":"long_term").stage,"steady");
  assert.equal(settings(chen?"已婚":"married").stage,"married");
  if(!chen)assert.equal(settings("conflict").stage,"cold");
  for(const status of chen?["已分手","初次認識","其他","破鏡重圓／重新認識"]:["reunion","exes","crush","custom","strangers"]){
    assert.equal(settings(status).stage,"");
  }
  for(const overrides of [{currentStoryYear:1997},chen?{worldline:"校園"}:{storyWorld:"campus"}]){
    const c=settings(chen?"交往中":"dating",overrides);
    assert.equal(c.stage,"");assert.equal(start(c).posts.some(p=>p.arc),false);
  }
});
test("Before dating, ordinary fans have reply chains, quotes and distinct CP threads",()=>{
  const s=start(normal),all=W.visible(s,normal,now);
  assert.ok(all.every(p=>!p.arc&&!p.clue));
  for(const id of ["dream","salt","ship","side","bass","trade","kick","cut","guard"]){
    assert.ok(all.some(p=>p.a===id),id);
  }
  const lead=fan(s,"dream");
  assert.ok(all.some(r=>r.q===lead.id));
  assert.ok(all.some(r=>W.ancestors(all,r).length>=3));
  const cp=fan(s,"ship"), reply=W.publish(s,normal,now,{parent:cp.id,text:"我也在嗑這一對！"});
  assert.equal(reply.payload.speakers[0],"ship");
  assert.ok(reply.payload.context.some(m=>m.text.includes("#信獸")));
  assert.equal(reply.payload.debate,false);
  const quote=W.publish(s,normal,now+1,{quote:fan(s,"salt").id,text:"嫌完還不是照買"});
  assert.equal(quote.payload.speakers[0],"salt");assert.equal(quote.entry.q,fan(s,"salt").id);
  const n=s.posts.length;assert.equal(W.evolve(s,normal,now+100),false);assert.equal(s.posts.length,n);
  for(let i=1;i<6;i++)W.evolve(s,normal,now+i*day);
  for(const tag of ["信獸","獸信","石莎","冠莎","信石","信莎","獸石"])assert.ok(s.posts.some(p=>p.t.includes("#"+tag)),tag);
  for(const p of s.posts){
    if(p.p||p.q)assert.ok(find(s,p.p||p.q).at<=p.at);
    assert.ok(W.person(s,p.a));assert.ok(Array.from(p.t).length<=280);
  }
});
test("A small ambiguous clue stays unconfirmed, then fans can dig up that actual post after acceptance",()=>{
  const s=start(normal);
  W.evolve(s,maybe,now+1000);
  const prior=s.posts.find(p=>p.clue);
  assert.ok(prior.early&&!prior.topic);
  assert.ok(s.posts.filter(p=>p.arc).every(p=>p.early&&!p.q));
  const comment=W.publish(s,maybe,now+2000,{text:"誰知道他為什麼笑",parent:prior.id});
  assert.equal(comment.payload.subtle,true);assert.equal(comment.payload.debate,false);
  assert.equal(comment.plans.length,1);
  W.evolve(s,couple,now+day);
  const arc=s.posts.find(p=>p.clue&&!p.early);
  assert.match(arc.t,chen?/阿信.*小人/:/怪獸.*我們/);
  assert.ok(s.posts.some(p=>p.a==="archive"&&p.q===prior.id));
  assert.ok(s.posts.some(p=>p.a==="dream"&&p.q===arc.id));
  const n=s.posts.length;
  W.evolve(s,couple,now+day+200);assert.equal(s.posts.length,n);
  W.evolve(s,couple,now+day*2);assert.notEqual(s.posts.filter(p=>p.clue).at(-1).topic,arc.topic);
  assert.ok(W.visible(s,maybe,now+day*3).every(p=>!p.arc||p.early));
  assert.ok(W.visible(s,normal,now+day*3).every(p=>!p.arc));
});
test("Hints get a public reply, a dissenting quote and a nested argument, without sending photos or real settings",()=>{
  const s=start();
  const job=W.publish(s,couple,now,{text:"晚餐不小心買了兩份",photo:"data:image/jpeg;base64,YWJj"});
  assert.equal(job.payload.photo,true);
  assert.ok(job.payload.context.some(p=>p.text.includes(hero)));
  assert.doesNotMatch(JSON.stringify(job.payload),/base64|YWJj|唱片行|latewind|relationship|currentStoryYear/);
  assert.equal(job.plans.length,3);
  const [direct,q,counter]=job.plans.map(k=>find(s,k));
  assert.equal(direct.p,job.entry.id);assert.equal(q.q,job.entry.id);assert.equal(counter.p,q.id);
  assert.match(q.t,/便當/);assert.notEqual(q.t,direct.t);
  assert.equal(W.notices(s,couple,now+2300).length,0);
  assert.equal(W.notices(s,couple,now+18000).length,3);
  assert.equal(W.notices(s,normal,now+18000).length,0);
  const reply=W.publish(s,couple,now+18500,{text:"你先看看是誰在腦補",parent:q.id});
  assert.equal(reply.payload.speakers[0],q.a);
  assert.ok(reply.payload.context.some(r=>r.text===job.entry.t));
  assert.equal(reply.payload.context.at(-1).text,q.t);
  assert.throws(()=>W.publish(s,couple,now,{photo:"https://invalid.test/fake.jpg"}));
});
test("An alternate identity shares only public threads. Likes, DMs, posting context, bookmarks and alerts stay separate",()=>{
  const s=start(),a=W.me(s),lead=fan(s,"loop");
  const a1=W.publish(s,couple,now,{text:"原帳號專屬暗示"});
  const dm=W.publish(s,couple,now+20,{mail:"hot",text:"本帳私訊內容"},true);
  assert.equal(dm.payload.speakers.length,1);
  const b=alternate(s);
  assert.notEqual(b.id,a.id);assert.equal(W.me(s).id,b.id);
  assert.throws(()=>W.account(s,{name:"冒名",tag:"MYSECOND"}));
  assert.throws(()=>W.account(s,{name:"冒名",tag:W.people.dream.tag}));
  W.toggle(b.likes,lead.id);W.toggle(b.marks,lead.id);W.toggle(b.reposts,lead.id);
  assert.deepEqual([a.likes,a.marks,a.reposts],[[],[],[]]);
  const bdm=W.publish(s,couple,now+55,{mail:"hot",text:"分身私訊內容"});
  assert.deepEqual(bdm.payload.context,[]);
  const job=W.publish(s,couple,now+60,{text:"我們剛剛一起吃過了"},true);
  assert.doesNotMatch(JSON.stringify(job.payload),/原帳號|私訊內容|mysecond|latewind/);
  assert.ok(W.visible(s,couple,now+100).some(p=>p.id===a1.entry.id));
  const again=W.publish(s,couple,now+120,{mail:"hot",text:"等一下"});
  assert.deepEqual(again.payload.context,[{speaker:"author",text:"分身私訊內容"}]);
  s.active=a.id;
  W.settle(s,job,["什麼我們","你又知道了","好好笑"],now+300);
  const alerts=W.notices(s,couple,now+18000);
  assert.ok(alerts.every(r=>r.to===a.id));
  assert.ok(!alerts.some(r=>r.source===job.entry.id));
  s.active=b.id;
  assert.equal(W.notices(s,couple,now+18000).length,3);
  assert.ok(s.mail.filter(m=>m.source===dm.entry.id).every(m=>m.to===a.id));
  W.toggle(b.muted,"hot");
  assert.throws(()=>W.publish(s,couple,now+22000,{mail:"hot",text:"靜音"}));
  assert.ok(W.visible(s,couple,now+day).every(p=>p.a!=="hot"));
});
test("A late completion cannot duplicate, resurrect or overwrite an already visible reply",()=>{
  const s=start(),lead=fan(s,"loop");
  const job=W.publish(s,couple,now,{text:"你確定？",parent:lead.id},true);
  const n=s.posts.length;
  assert.ok(W.settle(s,job,["我沒這樣說","你再看一次","我也有看到"],now+80));
  assert.equal(W.settle(s,job,["重複"],now+14000),false);
  assert.equal(s.posts.length,n);assert.equal(find(s,job.plans[0]).t,"我沒這樣說");
  s.posts=s.posts.filter(r=>r.id!==job.entry.id);
  assert.equal(W.settle(s,job,["晚到"],now+500),false);
  const late=W.publish(s,couple,now+15000,{text:"還在嗎",parent:lead.id},true);
  assert.equal(W.settle(s,late,["過期"],now+70000),false);
  assert.ok(!s.posts.some(p=>p.t==="過期"));
});

test("X storage uses the actual phone namespace, player, game and reset scope",()=>{
  const raw=new Map();
  const storage={getItem:k=>raw.get(k)??null,setItem:(k,v)=>raw.set(k,v)};
  const window={localStorage:storage,sessionStorage:storage,addEventListener(){}};
  const vm={window,document:{documentElement:{dataset:{phone:chen?"1206":"1128"}}}};
  runInNewContext(read("assets/story-phone.js"),vm);
  const phone=window.StoryPhone;
  const keys=html.slice(html.indexOf("  function roleKeyForStory("),html.indexOf("  function roleCheckScope("));
  const env=html.slice(html.indexOf("  function xEnvironment("),html.indexOf("  function xBadge("));
  function record(storyId,player,reset){
    const StoryPhone=phone.forStory(storyId);
    const context={StoryPhone,LINE_CALL_CHARACTER_ID:chen?"chen":"monster",rolePlayerScope:()=>player,
      roleCheckScope:()=>{},lineStoryMemoryResetAt:()=>reset,showToast(){},goHome(){},hasPlayerApiSettings(){}};
    if(chen)context.lineStoryHistoryId=()=>{};
    const e=runInNewContext(keys+env+"\nxEnvironment()",context);
    const key=e.key();
    assert.ok(key.startsWith((chen?"1206ashin":"1128hbd")+":role-friends:"));
    return {key,store:e.store};
  }
  const first=record(phone.id,"guest:alice",0);first.store.setItem(first.key,"first X post");
  for(const [id,owner,reset] of [[phone.id,"guest:bob",0],["other-branch","guest:alice",0],[phone.id,"guest:alice",7331]]){
    const next=record(id,owner,reset);assert.equal(next.store.getItem(next.key),null);
  }
  assert.equal(first.store.getItem(first.key),"first X post");
});
test("Worker uses the correct game, accepts the public conversation only, and rejects fake cast and unsafe replies",async t=>{
  const calls=[];
  t.mock.method(console,"info",()=>{});
  let replies=["我有說我信嗎","還不是第一個轉","你明明也有按心"];
  t.mock.method(globalThis,"fetch",async(_,opts)=>{
    const data=JSON.parse(opts.body);calls.push(data);
    return Response.json({choices:[{message:{content:JSON.stringify({replies})},finish_reason:"stop"}]});
  });
  const send=(xFandom,origin="https://zzymumu.github.io")=>worker.fetch(new Request("https://local.invalid/chat",{
    method:"POST",headers:{Origin:origin,"Content-Type":"application/json"},
    body:JSON.stringify({xFandom,apiConfig:{provider:"deepseek",model:"deepseek-v4-pro",apiKey:"offline-only"},
      storySettings:{worldline:"不該出現的身份背景"},messages:[{role:"user",content:"私密LINE對話"}]})
  }),{});
  const s=start(),{payload}=W.publish(s,couple,now,{text:"兩份晚餐",photo:"data:image/jpeg;base64,AAAA"},true);
  const res=await send(payload);
  assert.equal(res.status,200);
  assert.deepEqual((await res.json()).replies,replies);
  assert.equal(calls.length,1);
  const prompt=JSON.stringify(calls[0]);
  assert.ok(prompt.includes(hero));assert.ok(prompt.includes("兩份晚餐"));
  assert.doesNotMatch(prompt,/不該出現的身份背景|私密LINE對話|offline-only|base64|latewind_/);
  assert.equal((await send({...payload,speakers:["__proto__"]})).status,400);
  assert.equal((await send({...payload,speakers:["dream","dream"]})).status,400);
  assert.equal((await send({...payload,mode:"mail"})).status,400);
  assert.equal((await send({...payload,subtle:true})).status,400);
  assert.equal(calls.length,1);
  const alt=start(normal);
  const comment=W.publish(alt,normal,now,{parent:fan(alt,"ship").id,text:"我也想剪信獸"},true);
  replies=["那個慢動作我存了","也幫我留前面兩秒啦"];
  assert.equal((await send(comment.payload)).status,200);
  assert.match(JSON.stringify(calls.at(-1)),/剪輯/);
  replies=["@invalid 肉搜","https://invalid.test"];
  assert.equal((await send(comment.payload)).status,502);
  replies=["都一樣","都一樣"];assert.equal((await send(comment.payload)).status,502);
});

test("CP posts and tagged fans still get ordinary conversations during the dating arc",()=>{
  const s=start();
  const cp=W.publish(s,couple,now,{text:"有人想一起嗑信獸嗎"});
  assert.equal(cp.payload.debate,false);assert.equal(cp.payload.speakers[0],"ship");
  assert.ok(!cp.payload.context.some(r=>r.speaker==="loop"));
  const tag=W.publish(s,couple,now+200,{text:"@count_in_4 你有聽到鼓手那一小段嗎"});
  assert.equal(tag.payload.speakers[0],"kick");assert.equal(tag.payload.debate,false);
  const early=start(maybe);
  const hint=W.publish(early,maybe,now,{text:"那天他說要早點收工👀"});
  assert.equal(hint.payload.debate,false);assert.equal(hint.payload.subtle,true);
  assert.equal(hint.plans.length,1);
  assert.equal(W.notices(early,maybe,now+5000).length,1);
  assert.equal(W.notices(early,normal,now+5000).length,0);
  const initialCount=s.posts.length;
  assert.equal(W.evolve(s,couple,now+6*3600000),true);
  assert.ok(s.posts.length>initialCount);
  assert.equal(s.posts.filter(p=>p.clue).length,1);
});
