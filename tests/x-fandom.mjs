import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import worker from "../worker/index.js";
import {validateFeed} from "../worker/mayday-recent.js";
import {xFanTurn} from "../worker/x-fans.js";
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

test("Five member timelines advance every ten minutes without replay on reopen, preserving saved threads",()=>{
  const s=start(normal);
  assert.equal(W.period,600000);
  const visible=W.visible(s,normal,now);
  for(const [i,id] of W.bands.entries()){
    const thread=visible.find(p=>p.cycle&&!p.news&&p.focus===id&&!p.p&&!p.q);
    assert.ok(thread&&thread.t.includes(W.names[id]));
    const job=W.publish(s,normal,now+i,{text:W.names[id]+"粉集合，有沒有人還醒著"});
    assert.equal(job.payload.speakers[0],["pick","pen","bass","wood","kick"][i]);
  }
  assert.ok(visible.some(p=>p.a==="wine"&&p.spicy));
  assert.ok(!W.visible(s,{...normal,year:2002},now).some(p=>p.spicy));
  assert.deepEqual(W.members("温尚翊 陈信宏 蔡昇晏 石锦航 刘冠佑"),W.bands);
  const original=visible.find(p=>p.p&&p.cycle);
  W.toggle(W.me(s).marks,original.id);
  assert.equal(W.evolve(s,normal,now+W.period-1),false);
  assert.equal(W.evolve(s,normal,now+W.period),true);
  assert.equal(s.turn,1);
  const count=s.posts.length;
  assert.equal(W.evolve(s,normal,now+W.period+19),false);
  assert.equal(s.posts.length,count);
  W.evolve(s,normal,now+11*W.period);
  assert.equal(s.turn,11);assert.equal(s.nextTick,now+12*W.period);
  assert.ok(s.posts.length-count<60);
  for(let i=12;i<111;i++)W.evolve(s,normal,now+i*W.period);
  assert.equal(find(s,original.id).id,original.id);assert.ok(find(s,original.p));
  assert.ok(s.posts.filter(p=>p.cycle).length<1200);
  assert.ok(s.posts.some(p=>p.cycle&&p.q&&p.at-find(s,p.q).at>W.period));
  assert.equal(s.mail.length,0);
});
test("Only validated, in-period public records from this game enter the thread and a reply context",()=>{
  const s=start(normal),doc=JSON.parse(read("assets/mayday-recent.json"));
  const rows=validateFeed(doc,normal.project,"2099-12-31").filter(r=>r.published<="2026-12-16");
  assert.ok(rows.length);doc.entries=rows;
  assert.equal(W.ingest(s,normal,{...doc,project:"unrelated"},now),false);
  assert.equal(s.feed,undefined);
  assert.ok(W.ingest(s,normal,doc,now));
  const before=s.posts.length;
  assert.equal(W.ingest(s,normal,doc,now+10),false);
  assert.equal(before,s.posts.length);
  const all=W.visible(s,normal,now);
  const news=all.find(p=>p.news&&!p.p&&!p.news.startsWith("bin-"));
  assert.ok(news);
  const fact=doc.entries.find(e=>e.id===news.news);
  assert.equal(W.itemFor(s,normal,news,now).url,fact.sources[0]);
  assert.ok(!W.visible(s,{...normal,bound:"2004-01-01"},now).some(p=>p.news));
  assert.ok(!W.visible(s,{...normal,skipPublic:true},now).some(p=>p.news));
  assert.ok(!W.visible(s,{...normal,project:"other"},now).some(p=>p.id===news.id));
  const job=W.publish(s,normal,now+100,{text:"原來是這樣",parent:news.id},true);
  assert.ok(job.payload.context.some(c=>c.speaker==="public"&&c.text===fact.date+" "+fact.text));
  assert.ok(!JSON.stringify(job.payload).includes("https://"));
  const revised={...fact,text:fact.text.slice(0,70)+"，補充資料"};
  W.ingest(s,normal,{...doc,entries:rows.map(row=>row===fact?revised:row)},now+1000);
  assert.ok(!W.visible(s,normal,now+1000).some(p=>p.fact===fact.text));
  assert.ok(W.visible(s,normal,now+1000).some(p=>p.fact===revised.text));
  W.ingest(s,normal,{...doc,entries:rows.filter(r=>r!==fact)},now+2000);
  assert.ok(!W.visible(s,normal,now+2000).some(p=>p.news===fact.id));
});
test("A hint attracts a request only on its posting handle. Heated replies stay in that private thread",()=>{
  const s=start(),original=W.me(s),alt=alternate(s);
  const hint=W.publish(s,couple,now,{text:"今天是兩人份的晚餐"});
  assert.equal(s.mail.length,1);
  const req=s.mail[0];
  assert.equal(req.post,hint.entry.id);assert.equal(req.to,alt.id);
  assert.ok(req.request&&req.hostile);assert.match(req.t,/幹|他媽|操/);
  assert.ok(req.at>now&&req.at<now+25000);
  assert.equal(W.mailFor(s,req.at-1).length,0);
  assert.equal(W.requestPending(s,req.a,req.at),true);
  s.active=original.id;
  assert.equal(W.mailFor(s,req.at).length,0);
  const theirJob=W.publish(s,couple,req.at+1,{mail:req.a,text:"哈囉"});
  assert.deepEqual(theirJob.payload.context,[]);assert.equal(theirJob.payload.heated,false);
  s.active=alt.id;
  W.mailAction(s,req.a,"accept",req.at+2);
  assert.equal(W.requestPending(s,req.a,req.at+3),false);
  const fight=W.publish(s,couple,req.at+4,{mail:req.a,text:"干妳屁事啊，幹"});
  assert.equal(fight.payload.mode,"mail");assert.equal(fight.payload.heated,true);
  assert.deepEqual(fight.payload.speakers,[req.a]);
  assert.ok(fight.payload.context.some(r=>r.text===hint.entry.t));
  assert.ok(fight.payload.context.some(r=>r.text===req.t));
  assert.ok(!JSON.stringify(fight.payload).includes("哈囉"));
  const answer=s.mail.find(m=>m.source===fight.entry.id);
  assert.match(answer.t,/屁事|放餌/);
  const reply=W.publish(s,couple,answer.at+2,{mail:req.a,text:"妳自己腦補還想怪我"});
  assert.match(s.mail.find(m=>m.source===reply.entry.id).t,/腦補|明講/);
  const pub=W.publish(s,couple,answer.at+5,{text:"還有人醒著嗎"});
  assert.doesNotMatch(JSON.stringify(pub.payload),/干妳屁事|自己腦補還/);
  assert.ok(!s.posts.some(p=>p.t===req.t||p.t===answer.t));
  const stop=W.publish(s,couple,answer.at+600,{mail:req.a,text:"別再傳給我了"});
  assert.equal(stop.plans.length,0);assert.ok(req.closed);
  assert.ok(!s.mail.some(m=>m.source===reply.entry.id));
});
test("Blocking cancels queued messages and late model responses, ignoring suppresses repeat requests",()=>{
  const s=start();
  W.publish(s,couple,now,{text:"某人送的，別問"});
  const req=s.mail[0];
  W.mailAction(s,req.a,"block",now+100);
  assert.ok(!s.mail.includes(req));assert.ok(W.hidden(W.me(s),req.a));
  W.publish(s,couple,now+200,{text:"晚餐兩份"});
  const next=s.mail[0];
  assert.notEqual(req.a,next.a);
  W.mailAction(s,next.a,"ignore",next.at);
  assert.ok(!s.mail.includes(next));
  W.me(s).hintCount=0;
  W.publish(s,couple,next.at+10,{text:"今天也是某人送的"});
  const third=s.mail[0];assert.ok(![req.a,next.a].includes(third.a));
  const job=W.publish(s,couple,third.at+50,{mail:third.a,text:"妳在罵三小"},true);
  W.mailAction(s,third.a,"block",third.at+60);
  assert.equal(W.settle(s,job,["晚來的回覆"],third.at+90),false);
  assert.throws(()=>W.publish(s,couple,third.at+100,{mail:third.a,text:"重送"}));
  assert.equal(W.mailFor(s,third.at+50000).length,0);
  W.mailAction(s,third.a,"unblock",third.at+51000);
  assert.equal(W.hidden(W.me(s),third.a),false);
  assert.ok(!s.mail.some(m=>m.source===job.entry.id));
});
test("No abuse from ordinary posts, a photo, shipping, or an unconfirmed relationship",()=>{
  const s=start();
  for(const text of ["咖啡真好喝","有人也喜歡瑪莎嗎","每天一起聽歌","他說吉他換弦了","今天嗑信獸","好累……",""]){
    W.publish(s,couple,now,{text,photo:"data:image/jpeg;base64,YWJj"});
  }
  assert.equal(s.mail.length,0);
  const early=start(maybe);
  W.publish(early,maybe,now,{text:"某人送的喔"});
  assert.ok(early.mail.length&&!early.mail[0].hostile);
  const ordinary=start(normal);
  W.publish(ordinary,normal,now,{text:"某人送的喔"});
  assert.equal(ordinary.mail.length,0);
});
test("X keeps per-account crops and ignores obsolete avatar frame sizes",()=>{
  const s=start(),first=W.me(s),avatar="shot-"+crypto.randomUUID(),cover="shot-"+crypto.randomUUID();
  Object.assign(first,{avatar,cover,size:56});
  const alt=W.account(s,{name:"另一個",tag:"another_x",avatar:"cat",size:32});
  assert.equal(alt.size,undefined);
  assert.equal(alt.avatar,"cat");
  assert.equal(alt.cover,undefined);
  s.active=first.id;
  W.account(s,{...first,bio:"只改簡介"},true);
  assert.equal(first.size,undefined);
  assert.equal(first.avatar,avatar);
  assert.equal(first.cover,cover);
  assert.equal(alt.avatar,"cat");
  const app=read("assets/x-app.js");
  assert.doesNotMatch(app,/頭像大小|xx-scale|sizeOf\(a\)|name="size"/);
  assert.match(app,/LineAvatarCrop\.open\(/);
  assert.match(app,/調整照片/);
});
test("The worker allows an in-character retort and rejects threats without importing story data",async()=>{
  let system="",line="幹，妳他媽先把自己的文看一次再回我啦";
  const execute=()=>xFanTurn({mode:"mail",heated:true,text:"妳在講三小",speakers:["match"],context:[]},async messages=>{
    system=messages[0].content;
    return Response.json({choices:[{message:{content:JSON.stringify({replies:[line]})}}]});
  },v=>v,(body,status)=>({body,status}));
  const ok=await execute();
  assert.equal(ok.status,200);assert.deepEqual(ok.body.replies,[line]);
  assert.ok(["怪獸","阿信","瑪莎","石頭","冠佑","互嗆"].every(word=>system.includes(word)));
  assert.doesNotMatch(system,/1128hbd|1206ashin|私密LINE/);
  line="感謝您的留言，理解您的感受";assert.equal((await execute()).status,502);
  line="我要去堵妳";assert.equal((await execute()).status,502);
});

test("X fan identities and the preset picker never use band profile photos",()=>{
  const app=read("assets/x-app.js"),css=read("assets/x-app.css");
  assert.doesNotMatch(JSON.stringify(W.people)+app+css,/\big-|(?:^|[/"'(])ig\//m);
  const art=["pick","pen","wood","bass","kick"].map(id=>W.people[id].avatar);
  assert.equal(new Set(art).size,5);
  for(const key of art){
    assert.ok(app.includes('"'+key+'"'));
    assert.ok(css.includes(".xx-"+key+"{background:"));
  }
  assert.ok(app.includes('artTypes.includes(key)?key:"cat"'));
});
test("A week of ten-minute updates survives reloads and pruning without repeating posts or reskinning the same joke",()=>{
  let s=W.create();s.seed=4201;
  const doc=JSON.parse(read("assets/mayday-recent.json"));
  doc.entries=validateFeed(doc,couple.project,"2099-12-31").filter(r=>r.published<="2026-12-16");
  const ids=new Set(),seen=new Set(),news=new Set(),authors=new Set();
  const clean=t=>t.normalize("NFKC").toLowerCase()
    .replace(/[#@][\p{L}\p{N}_]+|怪獸|阿信|瑪莎|石頭|冠佑|五月天|陳信宏|溫尚翊|[\p{N}\p{P}\p{S}\s]/gu,"");
  let recycled=false,previous=0;
  for(let i=0;i<=7*day/W.period;i++){
    const time=now+i*W.period;
    if(i%37===0)s=JSON.parse(JSON.stringify(s));
    assert.ok(W.evolve(s,couple,time));
    W.ingest(s,couple,doc,time);
    assert.equal(W.evolve(s,couple,time+1),false);
    let newLead=false;
    for(const p of s.posts){
      if(ids.has(p.id))continue;
      ids.add(p.id);
      if(!p.cycle)continue;
      assert.ok(W.people[p.a]);
      const key=clean(p.t);
      assert.ok(key&&!seen.has(key),i+" repeated "+p.t);
      seen.add(key);
      if(p.p||p.q){assert.ok(find(s,p.p||p.q));continue}
      if(p.news){
        assert.ok(!news.has(p.news),p.news);
        news.add(p.news);
      }else{
        authors.add(p.a);
        if(p.at<=time)newLead=true;
      }
    }
    assert.ok(newLead,"no new conversation at tick "+i);
    if(s.posts.length<previous)recycled=true;
    previous=s.posts.length;
  }
  assert.ok(recycled&&news.size>5&&authors.size>10);
});
test("Home collapses legacy copies and near-copies, preserving original threads and player interactions",()=>{
  const s=W.create(),line="散場之後我跟朋友一直在門口找車，才想到今天是搭捷運來的";
  const old=(id,a,t)=>({id,a,t,at:now,cycle:true,fan:true});
  const rows=[old("1","pen","阿信！"+line+" #歌迷"),old("2","pick","怪獸 "+line+"！ #演出"),
    old("3","wood",line.replace("門口","路邊")),old("4","bass",line),old("5","me",line),
    old("6","trade",line),old("7","rain",line),old("8","lens","把今天的底片拿去沖洗")];
  s.posts=[...rows,{a:"me",p:"6",id:"my-reply",t:"我也是",at:now},{a:"me",q:"7",id:"my-quote",t:"笑死",at:now}];
  W.me(s).marks.push("4");
  const before=JSON.stringify(s);
  assert.deepEqual(W.homeRows(rows,s).map(p=>p.id),["1","4","5","6","7","8"]);
  assert.equal(JSON.stringify(s),before);
  assert.ok(W.visible(s,normal,now).some(p=>p.id==="2"));
});
test("Upgrading a saved timeline keeps the next wave and prevents a pruned news item coming back as new",()=>{
  const s=start(normal);
  const p=s.posts.find(p=>p.news&&!p.p);
  assert.ok(p);
  delete s.rotation;delete s.coverage;delete s.phrases;
  for(const post of s.posts)delete post.fresh;
  assert.equal(W.evolve(s,normal,now+1),true);
  assert.ok(Object.hasOwn(s.coverage,p.news));
  s.posts=s.posts.filter(post=>post.news!==p.news);
  for(let i=1;i<=72;i++)W.evolve(s,normal,now+1+i*W.period);
  assert.equal(s.posts.some(post=>post.news===p.news),false);
  assert.ok(s.posts.some(post=>post.fresh&&post.cycle));
});
