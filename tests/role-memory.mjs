// node --test tests/role-memory.mjs. Real page functions, StoryPhone and /chat,
// with an in-memory device and a fake completion provider. No network access.
import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext,Script} from 'node:vm';
import worker from '../worker/index.js';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const html=read('index.html'),phone=html.match(/data-phone="(1128|1206)"/)[1];
const multi=phone==='1206',app=multi?'1206ashin':'1128hbd',login=app+'_player_social_v1';
const part=(start,end)=>{
  const i=html.indexOf(start),j=html.indexOf(end,i);
  assert(i>=0&&j>i,start);
  return html.slice(i,j);
};
const client=[
  part('  function loadLineSocialSession','  function saveLineSocialSession'),
  part('  function lineCallHistoryStorageId()', '  function lineCallHistoryFallbackKey()'),
  part('  let roleRoomId=', '  const roleAvatarDrafts='),
  part('  async function roleReply(', '  async function roleKickMember('),
  part('  function crossSurfaceRecallScore(', '  function dateMemoryClean('),
  part('  function lineStorySaveLocalKeyAllowed(', '  async function lineStorySaveReadAllFromDb('),
  `({key:roleKey,hkey:roleHistoryKey,legacy:roleLegacyKey,recover:(name,proof)=>roleRecoverLocal(roleKey(),name,proof),catalog:roleCatalog,allowed:lineStorySaveLocalKeyAllowed,
     recall:(id,q='',room=id)=>roleMemoryContext([id],q,room,true,900),
     send:(id,...args)=>{roleRoomId=id;return roleReply(...args)}})`
].join('\n');
const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222',c='third';
const named=id=>({id,name:'小雨',persona:'persona-'+id});
const catalog=()=>({friends:{[a]:named(a),[b]:named(b),[c]:named(c)},groups:{
  g:{id:'g',name:'朋友',members:[a,b]},h:{id:'h',name:'朋友',members:[b,c]}}});
class Store extends Map {
  getItem(k){return this.get(k)??null}
  setItem(k,v){this.set(k,String(v))}
  removeItem(k){this.delete(k)}
  key(i){return [...this.keys()][i]??null}
  get length(){return this.size}
}
const session=id=>id?{token:'fake-token-'+id,profile:{id,displayName:'同名玩家'}}:null;
const row=(text,time=1,extra={})=>({speaker:'user',text,time,...extra});
const savedFetch=globalThis.fetch;
after(()=>{globalThis.fetch=savedFetch});
let prompts=[];
globalThis.fetch=async (_,init)=>{
  const {messages}=JSON.parse(init.body);
  const speaker=messages[0].content.match(/本次發言角色 ID：([\w-]+)/)?.[1];
  assert(speaker);
  prompts.push({speaker,text:JSON.stringify(messages)});
  const own={speaker,text:'收到-'+speaker};
  const replies=[{speaker:speaker===a?b:a,text:'冒名訊息'},own,own];
  return Response.json({choices:[{message:{content:JSON.stringify({replies})}}]});
};
const prompt=id=>prompts.find(p=>p.speaker===id)?.text||'';
function open(raw=new Store(),player='P1'){
  raw.setItem(login,JSON.stringify(session(player)));
  raw.setItem(app+'_story_profiles_v1',JSON.stringify({profiles:[{id:'second'}]}));
  const window={localStorage:raw,sessionStorage:new Store(),addEventListener(){}};
  runInNewContext(read('assets/story-phone.js'),{window,document:{documentElement:{dataset:{phone}}},location:{reload(){}}});
  const StoryPhone=window.StoryPhone,storage=StoryPhone.localStorage;
  const ctx={lineStorySaveBusy:false,StoryPhone,window,localStorage:storage,crypto,LINE_SOCIAL_STORAGE_KEY:login,
    LINE_CALL_CHARACTER_ID:multi?'chen':'monster',LINE_STORY_SAVE_APP:app,STORY_BRANCH_KEY:'branch',
    lineSocialSession:session(player),LINE_GROUP_MEMBERS:[],lineVoomAcceptedMemberIds:()=>[],
    roleRefresh(){},lineStoryForReply:()=>({}),lineStorySettingsForApi:()=>({}),hydrateLineHistories:async()=>{},
    lineStoryMemoryResetAt:()=>0,lineStorySaveCurrentStoryId:()=>StoryPhone.id,buildDateMemoryRecallContext:()=>"",
    lineMaydayCharacterId:id=>id,LINE_API_URL:'https://example.test/chat',
    lineApiRequestContext:async()=>({apiConfig:{provider:'deepseek',model:'deepseek-v4-pro',apiKey:'offline-only'}}),
    fetch:async(url,init)=>{
      prompts=[];
      const res=await worker.fetch(new Request(url,{...init,headers:{...init.headers,Origin:'https://zzymumu.github.io'}}),{});
      if(ctx.afterReply)ctx.afterReply();
      return res;
    }};
  if(multi)ctx.lineStoryHistoryId=id=>StoryPhone.id==='default'?id:id+'::story::'+StoryPhone.id;
  const api=runInNewContext(client,ctx);
  return {...api,ctx,raw,storage,StoryPhone,
    put:(id,rows)=>storage.setItem(api.hkey(id),JSON.stringify(rows)),
    rows:id=>JSON.parse(storage.getItem(api.hkey(id))||'[]'),
    seed:(cat=catalog())=>storage.setItem(api.key(),JSON.stringify(cat))};
}
test('all inline scripts parse',()=>{
  for(const [,src] of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi))new Script(src);
});
test('DM → group → DM through roleReply, /chat and separate model calls',async()=>{
  const x=open();x.seed();
  await x.send(a,'私約CODE-9087');
  await x.send(b,'乙方保密');
  await x.send('g','九點見');
  assert.equal(prompts.length,2);
  assert.match(prompt(a),/私約CODE-9087/);
  assert(!prompt(a).includes('乙方保密')&&!prompt(a).includes('persona-'+b));
  assert.match(prompt(b),/乙方保密/);
  assert(!prompt(b).includes('私約CODE-9087')&&!prompt(b).includes('persona-'+a));
  assert.deepEqual(x.rows('g').map(m=>m.speaker),['user',a,b]);
  assert.equal(new Set(x.rows('g').map(m=>m.id)).size,3);
  await x.send(a,'幾點呀');
  assert.match(prompt(a),/九點見/);
  assert.doesNotMatch(prompt(a),/乙方保密|冒名訊息/);
  await x.send(c,'幾點呀');
  assert.doesNotMatch(prompt(c),/九點見|私約CODE|乙方保密/);
});
test('short memories, full-history matching, both directions under 900 chars',()=>{
  const x=open();x.seed();x.put('g',[row('九點見')]);
  assert.match(x.recall(a),/九點見/);
  x.put('g',[row('月光海岸'),...Array.from({length:95},(_,i)=>row('後來'+i,2+i))]);
  x.put(a,[row('海邊車票'),...Array.from({length:60},(_,i)=>row('啊'.repeat(220),200+i))]);
  const result=x.recall(a,'月光海岸');
  assert(result.length<=900);assert.match(result,/月光海岸/);
  assert.match(x.recall(a,'海邊車票','g'),/海邊車票/);
  assert.match(x.recall(a),/後來94/);
});
test('first membership, absence, rejoin, restricted audience and undated rows',async()=>{
  const x=open(),cat=catalog();
  cat.groups.g.memberPeriods={[a]:[{joinedAt:0,leftAt:10},{joinedAt:30,leftAt:0}]};
  cat.groups.g.joinedAt={[a]:30,[b]:15};x.seed(cat);
  x.put('g',[row('初次見面',2),row('離群期間',20),row('限乙可見',31,{visibleTo:[b]}),
    row('無日期',0),row('失敗列',32,{deliveryStatus:'failed'}),row('重聚',40)]);
  for(const id of [a,b]){
    const text=x.recall(id);
    assert.match(text,/重聚/);assert.doesNotMatch(text,/無日期|失敗列/);
    if(id===a){assert.match(text,/初次見面/);assert.doesNotMatch(text,/離群期間|限乙可見/)}
    else{assert.doesNotMatch(text,/初次見面/);assert.match(text,/限乙可見/)}
  }
  await x.send('g','午安');
  assert.doesNotMatch(prompt(a),/離群期間|限乙可見|無日期|失敗列/);
  assert.match(prompt(b),/離群期間/);assert.doesNotMatch(prompt(b),/初次見面/);
});
test('message IDs before transcript split, legacy fallback and distinct repeats',async()=>{
  const x=open();x.seed();
  const once=row('重送',2,{id:'x'}),older=row('舊回覆',3,{speaker:b});
  x.put('g',[once,once,older,older,row('再說',4,{id:'y'}),row('再說',4,{id:'z'})]);
  const text=x.recall(a);
  for(const [word,n] of [['重送',1],['舊回覆',1],['再說',2]])assert.equal(text.split(word).length-1,n);
  x.put('g',[once,...Array.from({length:47},(_,i)=>row('後續'+i,i+3)),once]);
  await x.send('g','哈囉');assert.equal(prompt(a).split('重送').length-1,1);
});
test('account IDs, guest, foreign project, story and snapshot ownership',()=>{
  const x=open();x.seed();x.put(a,[row('個人記憶')]);
  const key=x.hkey(a),story=x.StoryPhone.id;
  assert(x.allowed(key,story));
  const other=multi?'1128hbd':'1206ashin';
  assert(!x.allowed(key.replace(app,other),story));
  x.raw.setItem(app+':role-friends:'+(multi?'chen':'monster')+'::call-history',JSON.stringify(catalog()));
  const y=open(x.raw,'P2');assert(!y.allowed(key,story));assert(!y.catalog().friends[a]);
  y.seed();assert.equal(y.rows(a).length,0);
  const guest=open(x.raw,null);assert(!guest.catalog().friends[a]);assert(!guest.allowed(key,story));
  const back=open(x.raw);assert.equal(back.rows(a)[0].text,'個人記憶');
  back.StoryPhone.enter('second','故事二');
  const next=open(x.raw);assert.equal(next.StoryPhone.id,'second');
  assert(!next.catalog().friends[a]);assert(!next.rows(a).length);
});
test('account changes while awaiting provider or hydrating abort writes and requests',async()=>{
  const x=open();x.seed();
  x.ctx.afterReply=()=>x.raw.setItem(login,JSON.stringify(session('P2')));
  await assert.rejects(x.send('g','換帳號'),/帳號/);
  assert.equal(x.rows('g').length,1);assert.equal(open(x.raw,'P2').rows('g').length,0);
  const y=open(x.raw);prompts=[];
  y.ctx.hydrateLineHistories=async()=>{y.ctx.lineSocialSession=session('P2')};
  await assert.rejects(y.send(a,'測試'),/帳號/);
  assert.equal(prompts.length,0);
});
test('invites, private removal reaction, remaining group and disband',async()=>{
  const x=open();x.seed();await x.send('g','',[a,b]);
  assert.equal(prompts.length,2);
  await x.send('g','原先群聊');
  await x.send('g','',null,null,false,b);
  assert.deepEqual([...x.catalog().groups.g.members],[a]);
  assert.equal(x.rows(b).length,1);
  assert.deepEqual(x.rows('g').at(-1).visibleTo,[a]);
  await x.send('g','移除之後');
  assert.match(x.recall(b),/原先群聊/);assert.doesNotMatch(x.recall(b),/移除之後/);
  await x.send('g','',null,null,true);assert(x.rows('g').at(-1).closed);
});
test('large group prioritizes matching member and keeps private history out of other requests',async()=>{
  const x=open(),cat=catalog();
  for(const id of ['fourth','fifth'])cat.friends[id]=named(id);
  cat.groups.g.members=[a,b,c,'fourth','fifth'];x.seed(cat);
  x.put('fifth',[row('藍色風箏放在東門寄物櫃')]);
  await x.send('g','藍色風箏在哪裡');
  assert.equal(prompts.length,3);assert.match(prompt('fifth'),/東門寄物櫃/);
  for(const {speaker,text} of prompts)if(speaker!=='fifth')assert(!text.includes('東門寄物櫃'));
});
test('Worker denies unscoped memory and private rows even for a one-person group',async()=>{
  const x=open();
  const res=await x.ctx.fetch(x.ctx.LINE_API_URL,{method:'POST',body:JSON.stringify({
    ...await x.ctx.lineApiRequestContext(),roleFriendChat:true,roleGroup:true,members:[named(a)],
    memberMemories:{[b]:'乙的記憶'},memory:'舊共用記憶',
    transcript:[row('沒有範圍'),row('限乙閱讀',2,{visibleTo:[b]}),row('共同訊息',3,{visibleTo:[a]})]
  })});
  assert.equal(res.status,200);
  assert.match(prompt(a),/共同訊息/);assert.doesNotMatch(prompt(a),/舊共用記憶|乙的記憶|限乙閱讀|沒有範圍/);
});
test('conflicting duplicate audiences cannot expand visibility',()=>{
  const x=open();x.seed();
  x.put('g',[row('爭議副本',1,{id:'same'}),row('爭議副本',1,{id:'same',visibleTo:[b]})]);
  assert.equal(x.recall(a),'');
});
test('mixed groups do not pass unscoped built-in archives or other members’ DMs',async()=>{
  const x=open(),cat=catalog();
  cat.groups.g.members=[a,'monster'];x.seed(cat);
  x.ctx.LINE_GROUP_MEMBERS=[{id:'monster',nickname:'怪獸'}];
  x.ctx.lineVoomAcceptedMemberIds=()=>['monster'];
  x.ctx.lineGroupMemberDisplayName=()=> '怪獸';
  x.ctx.lineGroupMember=()=>({nickname:'怪獸'});
  x.ctx.lineStore={chats:{monster:{messages:[row('未歸戶的私聊'),row('怪獸的私聊',2,{roleOwner:'player:P1'})]}}};
  x.ctx.lineGroupMessages=[row('未歸戶的群聊'),row('怪獸看過的群聊',3,{roleOwner:'player:P1'})];
  x.ctx.buildDateMemoryRecallContext=id=>id==='monster'?'怪獸的約會':'';
  x.put(a,[row('個人行程')]);await x.send('g','週末');
  assert.match(prompt(a),/個人行程/);assert.doesNotMatch(prompt('monster'),/個人行程/);
  for(const w of ['怪獸的私聊','怪獸看過的群聊','怪獸的約會']){
    assert.ok(prompt('monster').includes(w));assert.ok(!prompt(a).includes(w));
  }
  for(const request of prompts)assert(!request.text.includes('未歸戶'));
});
test('same room ID across projects and accounts only reads the active namespace',()=>{
  const x=open();x.seed();x.put('g',[row('本專案')]);
  const prefix=x.key(),other=multi?'1128hbd':'1206ashin';
  assert(prefix.startsWith(app+':role-friends:'));assert(!prefix.includes('fake-token'));
  x.storage.setItem(x.hkey('g').replace(app,other),JSON.stringify([row('另一專案')]));
  const y=open(x.raw,'P2');y.seed();y.put('g',[row('別的帳號')]);
  const back=open(y.raw);
  assert.match(back.recall(a),/本專案/);assert.doesNotMatch(back.recall(a),/另一專案|別的帳號/);
});
function legacy(x){
  const base=x.legacy(),cat=catalog();
  const groupText='上週我們相約下雨也要照常見面';
  const dmText='我想去只有我們兩人的祕密花園';
  cat.friends[a].persona='喜歡在放學路上買一大袋鹽酥雞';
  cat.friends[a].remark='老朋友';
  x.storage.setItem(base,JSON.stringify(cat));
  x.storage.setItem(base+'/g',JSON.stringify([row(groupText,1,{id:'g1'}),row(groupText,1,{id:'g1'})]));
  x.storage.setItem(base+'/'+a,JSON.stringify([row(dmText),row('只有角色說過的話',2,{speaker:a})]));
  return {base,groupText,dmText};
}
test('per-room local recovery checks original text and never brings in other DMs',()=>{
  const x=open(),{base,groupText,dmText}=legacy(x);
  const copy=x.storage.getItem(base);
  assert.throws(()=>x.recover('小雨','只有角色說過的話'));
  assert.throws(()=>x.recover('朋友',dmText));
  assert.throws(()=>x.recover('朋友','短'));
  assert.equal(x.catalog().friends[a],undefined);
  assert.equal(x.recover('朋友',groupText.slice(1,10)),'g');
  assert.deepEqual(x.rows('g').map(r=>r.id),['g1']);
  assert(!x.catalog().friends[a].persona);
  assert.equal(x.rows(a).length,0);
  assert(!x.catalog().groups.h);
  x.put(a,[row('新訊息',99)]);
  assert.equal(x.recover('老朋友',dmText),a);
  assert.equal(x.recover('小雨',dmText),a);
  assert.equal(x.rows(a).length,3);
  assert.match(x.recall(a),/上週我們相約/);
  assert.equal(x.rows(a).at(-1).text,'新訊息');
  assert.equal(x.storage.getItem(base),copy);
  const y=open(x.raw,'P2');
  assert.throws(()=>y.recover('小雨',dmText));
  assert.throws(()=>y.recover('朋友',groupText));
  assert(!y.catalog().friends[a]);
});
test('recovery supports a persona excerpt and rejects ambiguous matches',()=>{
  const x=open(),{base,dmText}=legacy(x);
  x.storage.setItem(base+'/'+b,JSON.stringify([row(dmText)]));
  assert.throws(()=>x.recover('小雨',dmText),/唯一/);
  assert.equal(x.recover('小雨','放學路上買一大袋鹽酥雞'),a);
  assert(!x.catalog().friends[b]);
});
test('full storage rolls back the ownership lock and incomplete copies',()=>{
  const x=open(),{base,dmText}=legacy(x),save=x.raw.setItem.bind(x.raw);
  x.raw.setItem=(k,v)=>{if(k===x.key())throw Error('quota');save(k,v)};
  assert.throws(()=>x.recover('小雨',dmText),/可用空間/);
  assert.equal(x.storage.getItem(base+'/claimed/'+a),null);
  assert.equal(x.storage.getItem(x.hkey(a)),null);
  assert(x.storage.getItem(base+'/'+a));
  x.raw.setItem=save;
  assert.equal(x.recover('小雨',dmText),a);
});
test('old guest rooms need proof again after sign-in and stay isolated from other users',()=>{
  const guest=open(new Store(),null);guest.seed();
  const original='原本是訪客寫的假日出遊計畫';
  guest.put(a,[row(original)]);
  const user=open(guest.raw,'P1');
  assert.equal(user.rows(a).length,0);
  assert.equal(user.recover('小雨',original),a);
  const other=open(user.raw,'P2');
  assert.throws(()=>other.recover('小雨',original));
  assert.equal(other.rows(a).length,0);
});
test('local recovery rejects a different story and a stale tab',()=>{
  const x=open(),{dmText}=legacy(x);
  x.raw.setItem(login,JSON.stringify(session('P2')));
  assert.throws(()=>x.recover('小雨',dmText),/帳號/);
  x.StoryPhone.enter('second','新故事');
  const y=open(x.raw);
  assert.throws(()=>y.recover('小雨',dmText),/唯一/);
});
