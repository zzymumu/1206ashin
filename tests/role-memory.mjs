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
  part('  function lineRecallRoom(', '  function lineClearRecall('),
  part('  let roleRoomId=', '  const roleAvatarDrafts='),
  part('  function voomName(', '  function lineVoomComposerHtml('),
  part('  async function lineReplyRoleSnapshot(', '  // Prepare the turn in page memory.'),
  part('  function linePurchaseNoticeForModel(', '  function lineMessageContextSuffix('),
  part('  async function roleReply(', '  async function roleKickMember('),
  part('  function crossSurfaceRecallScore(', '  function dateMemoryClean('),
  part('  function lineStorySaveLocalKeyAllowed(', '  async function lineStorySaveReadAllFromDb('),
  `({key:roleKey,hkey:roleHistoryKey,legacy:roleLegacyKey,history:id=>roleRead(roleHistoryKey(id),[]),catalog:roleCatalog,allowed:lineStorySaveLocalKeyAllowed,
     snapshot:lineReplyRoleSnapshot,recallRoom:lineRecallRoom,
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
    voomAuthorScope:()=>StoryPhone.id,lineVoomLoading:null,lineVoomLoaded:true,lineVoomPosts:[],lineVoomDateLabel:String,
    hydrateLineGroupHistory:async()=>{},roleRefresh(){},lineStoryForReply:()=>({}),lineStorySettingsForApi:()=>({}),hydrateLineHistories:async()=>{},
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
  ctx.linePersonaPayload=async()=>({});
  ctx.lineWitnessDateScenes=()=>[];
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
test('private follow-up sees the recent arrangement in order, only in the right member prompt',async()=>{
  const x=open();x.seed();
  const chat=['周六傍晚到淡水碼頭放風箏','好，我帶線','改到周日早上','好呀','昨晚下雨了','今天天晴','吃了拉麵','有加蔥','貓咪睡了','嗯哼'];
  x.put(a,[...chat.map((text,i)=>row(text,10,{speaker:i%2?a:'user'})),
    row('不許讀取',11,{visibleTo:[b]}),row('送出失敗',12,{deliveryStatus:'failed'}),
    row('別人的私事',13,{roleOwner:'player:P2'}),row('已經收回',14,{recalled:true})]);
  x.put(b,[row('另約山頂',13)]);
  await x.send('g','@小雨 還記得私聊那件事嗎？');
  assert.match(prompt(a),/淡水碼頭.*改到周日.*吃了拉麵.*嗯哼/);
  assert.doesNotMatch(prompt(a),/不許讀取|送出失敗|另約山頂|別人的私事|已經收回/);
  assert.doesNotMatch(prompt(b),/淡水碼頭|改到周日|吃了拉麵/);
  assert.match(prompt(b),/另約山頂/);
  assert.match(x.recall(a,'还记得那天的私讯吗','g'),/淡水碼頭/);
  x.put(a,[row('遠洋行李放哪裡',1),row('三號櫃旁',2,{speaker:a}),
    ...Array.from({length:13},(_,i)=>row('閒聊'.repeat(90),3+i))]);
  assert.match(x.recall(a,'私聊提過的遠洋行李呢？','g'),/遠洋行李[\s\S]*三號櫃旁/);
});
test('an unaddressed outburst reaches the recent confidant without naming the private incident',async()=>{
  const x=open(),cat=catalog(),now=Date.now();
  cat.friends.fourth={...named('fourth'),name:'小四'};
  cat.friends.fifth={...named('fifth'),name:'小五'};
  cat.groups.g.members=[a,b,c,'fourth','fifth'];x.seed(cat);
  const exchange=['刚才被同事放鸽子了','在门口等多久了？','半小时','进来坐好不好','我进来了','先喝口水','嗯','在这陪你'];
  const direct=exchange.map((text,i)=>row(text,now-50000+i*1000,{speaker:i%2?'fifth':'user',privateMeta:'never forward'}));
  x.put('fifth',direct);
  x.put(b,[row('另一回事',now-60000),row('知道了',now-59000,{speaker:b})]);
  x.put(c,[row('誤導的最新假對話',now-3000,{roleOwner:'player:P2'}),row('收到',now-2000,{speaker:c})]);
  const outburst='以后谁约我都不去了';
  x.put('g',[row(outburst,now,{id:'live',visibleTo:cat.groups.g.members})]);
  const snap=await x.snapshot('g','live');
  assert.equal(snap.recallSpeakerIds[0],'fifth');
  assert.match(snap.memberMemories.fifth,/放鸽子.*半小时.*先喝口水.*在这陪你/s);
  assert.doesNotMatch(JSON.stringify(snap),/never forward|includedRows|誤導的最新假對話/);
  assert.doesNotMatch(JSON.stringify(snap.transcript),/放鸽子/);
  x.put('g',[]);
  for(const text of [outburst,'我真的服了','算了，回家！','我才不等了','我自己走了']){
    await x.send('g',text);
    assert.equal(prompt('fifth').split('放鸽子').length-1,1);
    assert.doesNotMatch(prompt('fifth'),/另一回事|never forward/);
    for(const p of prompts)if(p.speaker!=='fifth')assert.doesNotMatch(p.text,/放鸽子|半小时|在这陪你/);
  }
  x.put('g',[row('@小五 '+outburst,now,{id:'asking'})]);
  assert.match((await x.snapshot('g','asking')).memberMemories.fifth,/放鸽子/);
  x.put('g',[row('@小四 聊聊吧',now,{id:'tagged'})]);
  assert.ok(!(await x.snapshot('g','tagged')).recallSpeakerIds.includes('fifth'));
  x.put('g',[row(outburst,now,{id:'late'})]);
  x.put('fifth',direct.map(m=>({...m,time:m.time-31*60000})));
  x.put(b,[]);
  assert.match((await x.snapshot('g','late')).memberMemories.fifth,/放鸽子/);
});
test('a resolved disagreement remains private history, never an imposed mood',async()=>{
  const x=open();x.seed();
  const then=Date.now()-18*86400000;
  const conversation=['我真的生你的氣','對不起','我需要冷靜','好，等你準備好再聊','我們和好了','好呀'];
  x.put(a,conversation.map((text,i)=>row(text,then+i,{speaker:i%2?a:'user'})));
  x.put(b,[row('另一件小事',then+12),row('好喔',then+13,{speaker:b})]);
  const history=Array.from({length:18},(_,i)=>row('其他話題'+i,then+50+i,{id:'p'+i}));
  const text='那次生氣的事，還記得嗎？';
  x.put('g',[...history,row(text,Date.now(),{id:'last',visibleTo:[a,b]})]);
  const snap=await x.snapshot('g','last');
  assert.ok(snap.memberMemories[a].startsWith('【你與玩家的共同經歷】\n'));
  assert.match(snap.memberMemories[a],/生你的氣.*對不起.*我需要冷靜.*我們和好了/s);
  assert.match(snap.memberMemories[b],/另一件小事/);
  assert.doesNotMatch(snap.memberMemories[a],/另一件小事|群內語氣|還沒完全和好/);
  assert.doesNotMatch(snap.memberMemories[b],/生你的氣|冷靜|我們和好了/);
  assert.doesNotMatch(JSON.stringify(snap.transcript),/生你的氣|我們和好了|另一件小事/);
  await x.send('g',text);
  assert.match(prompt(a),/生你的氣.*我們和好了/);
  assert.doesNotMatch(prompt(b),/生你的氣|冷靜|我們和好了/);
  assert.doesNotMatch(JSON.stringify(x.rows('g')),/共同經歷|生你的氣|我們和好了/);
});
test('group memories reach a DM across days and only include delivered, witnessed messages',async()=>{
  const x=open(),cat=catalog(),then=Date.now()-9*86400000;
  cat.groups.g.joinedAt={[a]:then};x.seed(cat);
  const group=['被同事放鸽子了','等很久嗎','一小時','先坐下','我坐下了','喝水','嗯','陪你'];
  const hidden=[row('入群前的事',then-1),row('別帳號的事',then+9,{roleOwner:'player:Q'}),
    row('撤回的事',then+10,{recalled:true}),row('刪掉的事',then+11,{deleted:true}),
    row('未發的事',then+12,{lineQueued:true}),row('失敗的事',then+13,{deliveryStatus:'failed'}),
    row('私下給乙的事',then+14,{visibleTo:[b]})];
  x.put('g',[...group.map((text,i)=>row(text,then+i,{speaker:i%2?b:'user'})),...hidden]);
  const forbidden=/入群前的事|別帳號的事|撤回的事|刪掉的事|未發的事|失敗的事|私下給乙的事/;
  assert.doesNotMatch(x.recall(a,'那件事'),forbidden);
  assert.doesNotMatch(JSON.stringify(x.recallRoom('role','g').rows),forbidden);
  await x.send(a,'以后谁约我都不去了');
  assert.match(prompt(a),/跨聊天室經歷.*放鸽子.*一小時.*陪你/);
  assert.doesNotMatch(prompt(a),forbidden);
  await x.send(c,'以后谁约我都不去了');
  assert.doesNotMatch(prompt(c),/放鸽子|一小時/);
  await x.send('g','還有人嗎？');
  assert.doesNotMatch(prompt(a),forbidden);
  assert.match(prompt(b),/私下給乙的事/);
});
test('a crowded room and long local digest cannot clip a changed private plan',async()=>{
  const x=open(),cat=catalog(),then=Date.now()-7*86400000;
  for(let i=0;i<18;i++){const id='p'+i;cat.friends[id]=named(id);cat.groups.g.members.push(id)}
  x.seed(cat);
  x.put(a,[row('約好要去月光海岸',then),row('約了就去沒關係',then+1,{speaker:a}),
    ...Array.from({length:2},(_,i)=>row('啊'.repeat(211)+i,then+2+i)),row('最後變更改去大稻埕',then+4)]);
  x.put('g',[row('月光海岸',Date.now(),{id:'q'})]);
  x.ctx.LineMemory={};
  x.ctx.lineRecallForPrompt=(_channel,_id,history)=>({rows:history,text:'群聊備忘'.repeat(1000)});
  const {memberMemories}=await x.snapshot('g','q');
  assert.ok(memberMemories[a].length<=900);
  assert.match(memberMemories[a],/約好要去月光海岸.*最後變更改去大稻埕/s);
  assert.match(memberMemories[a],/群聊備忘/);
  assert.doesNotMatch(memberMemories[b],/月光海岸|大稻埕/);
});
test('different rooms are interleaved chronologically; date recollections stay with participants',async()=>{
  const x=open(),cat=catalog(),then=Date.now()-86400000;
  cat.groups.g.members=[c,'monster'];
  cat.groups.h.members=[c,'monster'];x.seed(cat);
  x.ctx.LINE_GROUP_MEMBERS=[{id:'monster',nickname:'怪獸'}];
  x.ctx.lineVoomAcceptedMemberIds=()=>['monster'];
  x.ctx.lineGroupMemberDisplayName=()=> '怪獸';
  x.ctx.lineGroupMember=()=>({nickname:'怪獸'});
  x.ctx.lineGroupMessages=[];
  x.ctx.lineStore={chats:{monster:{messages:[
    {time:then+2,role:'user',content:'臺北車站碰面',roleOwner:'player:P1'},
    {time:then+4,role:'assistant',content:'最終決定去北投',roleOwner:'player:P1'}]}}};
  x.put('g',[row('說好淡水集合',then+1),row('改到西門',then+3)]);
  const order=/淡水集合.*臺北車站碰面.*改到西門.*北投/s;
  assert.match(x.recall('monster','集合','h'),order);
  x.ctx.lineWitnessDateScenes=id=>id==='monster'?[{time:then+5,score:5,text:'約會時去喝了琥珀奶茶'}]:[];
  await x.send('h','昨天的琥珀奶茶呢？');
  assert.match(prompt('monster'),order);
  assert.match(prompt('monster'),/去喝了琥珀奶茶/);
  assert.doesNotMatch(prompt(c),/去喝了琥珀奶茶|北投|臺北車站碰面/);
  await x.send(c,'琥珀奶茶真的好喝');
  assert.doesNotMatch(prompt(c),/去喝了琥珀奶茶|北投|臺北車站碰面/);
});
test('mixed groups use only the merchant when recalling legacy purchase notices',async()=>{
  const x=open(),cat=catalog();cat.groups.g.members=[a,'monster'];x.seed(cat);
  x.ctx.LINE_GROUP_MEMBERS=[{id:'monster',nickname:'怪獸'}];
  x.ctx.lineVoomAcceptedMemberIds=()=>['monster'];
  x.ctx.lineGroupMemberDisplayName=()=> '怪獸';
  x.ctx.lineGroupMember=()=>({nickname:'怪獸'});
  x.ctx.lineStore={chats:{monster:{messages:[
    {id:'card-purchase-1',role:'assistant',roleOwner:'player:P1',time:1,purchaseMerchant:'ÉCRIN',content:'暗紅小珍珠',text:'藍寶石戒指'},
    {id:'second',role:'assistant',roleOwner:'player:P1',time:2,purchaseNotice:true,purchaseContext:'她剛用你的附卡在商店甲下單私藏禮物',content:'送給怪獸的吉他'}
  ]}}};
  x.ctx.lineGroupMessages=[];
  await x.send('g','還記得私下的帳單嗎？');
  assert.match(prompt('monster'),/ÉCRIN.*商店甲/);
  assert.doesNotMatch(prompt('monster'),/暗紅小珍珠|藍寶石戒指|私藏禮物|送給怪獸的吉他/);
  assert.doesNotMatch(prompt(a),/ÉCRIN|商店甲/);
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
test('mixed groups give legacy conversations only to the original fixed participant',async()=>{
  const x=open(),cat=catalog();
  cat.groups.g.members=[a,'monster'];x.seed(cat);
  x.ctx.LINE_GROUP_MEMBERS=[{id:'monster',nickname:'怪獸'}];
  x.ctx.lineVoomAcceptedMemberIds=()=>['monster'];
  x.ctx.lineGroupMemberDisplayName=()=> '怪獸';
  x.ctx.lineGroupMember=()=>({nickname:'怪獸'});
  x.ctx.lineVoomPosts=[{id:'v',createdAt:70,author:'you',text:'好友限定的車票',roleOwner:'player:P1',comments:[]},
    {id:'q',createdAt:72,author:'you',text:'其他帳號的留言',roleOwner:'player:P2',comments:[]}];
  x.ctx.lineStore={chats:{monster:{messages:[row('未歸戶的私聊'),row('怪獸的私聊',2,{roleOwner:'player:P1'})]}}};
  x.ctx.lineGroupMessages=[row('未歸戶的群聊'),row('怪獸看過的群聊',3,{roleOwner:'player:P1'})];
  x.ctx.lineWitnessDateScenes=id=>id==='monster'?[{time:68,score:0,text:'怪獸的約會'}]:[];
  x.put(a,[row('個人行程')]);await x.send('g','週末 VOOM 留言');
  assert.match(prompt(a),/個人行程/);assert.doesNotMatch(prompt('monster'),/個人行程/);
  assert.doesNotMatch(prompt('monster'),/其他帳號的留言/);
  for(const w of ['好友限定的車票','怪獸的私聊','怪獸看過的群聊','怪獸的約會','未歸戶的私聊','未歸戶的群聊']){
    assert.ok(prompt('monster').includes(w));assert.ok(!prompt(a).includes(w));
  }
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
test('old rooms open without a form, under their original IDs and names, without copying storage',async()=>{
  const x=open(),{base,groupText,dmText}=legacy(x);
  const before=[...x.raw.entries()];
  assert.doesNotMatch(html,/role-recover|roleRecoverLocal|取回舊對話|取回舊約會回憶/);
  assert.equal(x.catalog().friends[a].remark,'老朋友');
  assert.equal(x.catalog().friends[b].name,'小雨');
  assert.equal(x.catalog().groups.g.name,'朋友');
  assert.equal(x.history(a)[0].text,dmText);
  assert.equal(x.recall(a).split(groupText).length,2);
  assert.ok(!x.recall(c).includes(groupText));
  assert.deepEqual([...x.raw.entries()],before);
  await x.send('g','接著說');
  assert.ok(prompt(a).includes(dmText));assert.ok(!prompt(b).includes(dmText));
  assert.equal(prompt(a).split(groupText).length,2);
  const next=open(x.raw);
  assert.ok(next.history('g').some(m=>m.text==='接著說'));
  assert.equal(next.recall(a).split(groupText).length,2);
  assert.equal(JSON.parse(next.storage.getItem(base+'/g')).length,2);
});
test('keep current edits, prior verified rooms, cleared histories and new messages',()=>{
  const x=open(),{base,dmText}=legacy(x);
  const active=catalog();active.friends[b].name='新名字';
  active.friends[a]={id:a,name:'小雨',recoveredPlaceholder:true};
  active.groups.g.members=[b];
  x.seed(active);x.put('g',[row('後來才說的話')]);
  x.storage.setItem(base+'/claimed/g',x.key());
  assert.equal(x.catalog().friends[b].name,'新名字');
  assert.match(x.catalog().friends[a].persona,/鹽酥雞/);
  assert.equal(x.history(a)[0].text,dmText);
  assert.equal(x.history('g').length,1);
  assert.ok(!x.recall(a).includes('後來才說的話'));
  x.put(a,[]);assert.equal(x.history(a).length,0);
  x.seed({friends:{},groups:{},skipOlderRooms:true});
  assert.deepEqual(Object.keys(x.catalog().friends),[]);
  assert.equal(x.history('h').length,0);
});
test('login on this phone can continue its own guest chats, never another player or unrelated guest',()=>{
  const guest=open(new Store(),null);guest.seed();
  guest.put(a,[row('訪客期間的約定')]);
  guest.raw.delete(app+':role-guest-v2');
  const user=open(guest.raw,'P1');
  assert.equal(user.history(a)[0].text,'訪客期間的約定');
  assert.ok(user.catalog().friends[a]);
  user.put(a,[...user.history(a),row('後來的約定')]);
  const other=open(user.raw,'P2');
  assert.ok(!other.catalog().friends[a]);assert.equal(other.history(a).length,0);
  const after=open(user.raw,null);
  assert.equal(after.history(a).length,0);
  assert.equal(open(user.raw,'P1').history(a).length,2);
});
test('deployed claim locks override device fallback and a second account stays isolated',()=>{
  const x=open(),{base}=legacy(x);
  const other=open(x.raw,'P2');
  x.storage.setItem(base+'/claimed/'+a,other.key());
  assert.ok(!x.catalog().friends[a]);assert.equal(x.history(a).length,0);
  assert.ok(!other.catalog().groups.g);assert.equal(other.history('g').length,0);
  other.seed();other.put(a,[row('已核對的舊對話')]);
  assert.equal(other.history(a)[0].text,'已核對的舊對話');
  assert.equal(open(x.raw,'P1').history(a).length,0);
});
test('legacy chats remain local to one story, respect reset, and require no free space for a second copy',()=>{
  const x=open();legacy(x);
  const write=x.raw.setItem.bind(x.raw);
  x.raw.setItem=()=>{throw Error('quota')};
  assert.ok(x.history(a).length);assert.ok(x.catalog().friends[a]);
  x.ctx.lineStoryMemoryResetAt=()=>3;
  assert.equal(x.history(a).length,0);
  x.raw.setItem=write;
  x.StoryPhone.enter('second','新故事');
  const y=open(x.raw);
  assert.equal(y.history(a).length,0);assert.ok(!y.catalog().friends[a]);
});
