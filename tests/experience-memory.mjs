// node --test tests/experience-memory.mjs. Exercise page code with local history
// and intercepted requests. No actual accounts, network calls or provider keys.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const multi=html.includes('data-phone="1206"'),app=multi?'1206ashin':'1128hbd';
const ash=multi?'chen':'ashin';
const part=(start,end)=>{
  const i=html.indexOf(start),j=html.indexOf(end,i);
  assert.ok(i>=0&&j>i,start);
  return html.slice(i,j);
};
const source=[
  readFileSync(new URL('../assets/date-story.js',import.meta.url),'utf8'),
  html.match(/  function lineMaydayCharacterId[^\n]+/)[0],
  part('  const roleCanonicalId=', '  const roleLegacyKey='),
  part('  function dateBaseKey()', '  function renderDateApp()'),
  part('  async function sendDateTurn(', '  const DRAW_GAME_STORAGE_KEY'),
  part('  async function requestLineVoomAI(', 'async function appendLineVoomPrivateMessage('),
  '({collect:lineExperience,band:lineBandRecall,games:lineGameRecall,history:lineOwnedRows,key:dateStorageKey,private:buildLineCrossSurfaceMemoryContext,turn:sendDateTurn,update:saveDateRelationshipUpdates,payload:buildDateRelationshipMemoryPayload,social:requestLineVoomAI})'
].join('\n');
function setup(guest=false){
  // 1128's StoryPhone wraps localStorage, 1206 additionally embeds the active story in date keys.
  const store=new Map(),deviceKey=k=>ctx.story+'/'+k;
  const localStorage={getItem:k=>store.get(deviceKey(k))??null,setItem:(k,v)=>store.set(deviceKey(k),v),removeItem:k=>store.delete(deviceKey(k))};
  const band=['monster','ashin','masa','stone','guanyou'].map(id=>({id,nickname:id,name:id}));
  const friends={extra:{id:'extra',name:'阿信'}};
  const groups={room:{id:'room',name:'練團小組',members:['monster','ashin','extra'],joinedAt:{ashin:30}}};
  const ctx={localStorage,window:{localStorage},roleGuestKey:app+'-guest',lineSocialSession:guest?null:{token:'test'},
    lineStorySaveBusy:false,lineActiveStoryId:'first',scope:guest?'guest:device':'player:p',rolePlayerScope:()=>ctx.scope,story:'first',reset:0,
    roleLegacyKey:()=>app+"-old-"+ctx.story,roleKey:()=>ctx.story+ctx.scope,roleCheckScope:k=>assert.equal(k,ctx.roleKey()),
    LINE_STORY_SAVE_APP:app,lineStorySaveCurrentStoryId:()=>ctx.story,lineStoryMemoryResetAt:()=>ctx.reset,
    lineStoryStorageKey:k=>k+'::story::'+ctx.story,
    LINE_GROUP_MEMBERS:band,LINE_CHARACTERS:band.map(p=>({...p,id:p.id==='ashin'?ash:p.id})),
    roleCatalog:()=>({friends,groups:ctx.scope==='player:p'&&ctx.story==='first'?groups:{}}),
    roleHistoryKey:id=>'room/'+ctx.scope+'/'+ctx.story+'/'+id,
    roleRead:(k,d)=>JSON.parse(localStorage.getItem(k)||JSON.stringify(d)),
    lineStore:{chats:{}},lineGroupMessages:[],dateScene:null,datePending:null,lineCallHistory:[],
    instagramMemory:id=>'IG-'+id,lineDisplayNameFor:id=>id,lineCanonicalCharacterNameFor:id=>id,
    activeApp:'date',dateNavState:{},renderDateApp(){},lineHistoryLoaded:true,
    lineApiRequestContext:async()=>({}),hydrateLineCallHistory:async()=>{},getLineDeviceDateTime:()=>({}),
    lineStorySettingsForApi:()=>({}),lineStoryForReply:()=>({}),lineChenMemoriesForPrompt:()=>[{text:'LONG-ASH'}],
    lineMonsterMemoriesForPrompt:()=>[{text:'LONG-MON'}],lineGroupMemoriesForPrompt:()=>[],
    requestDateCompletion:async body=>{ctx.dateBody=body;return {reply:'回覆'}},
    lineVoomAcceptedMemberIds:()=>['monster','ashin'],hydrateLineHistories:async()=>{},hydrateLineGroupHistory:async()=>{},
    buildLineApiHistory:rows=>rows,appendLineVoomPrompt:(rows,prompt)=>rows.push({role:'user',content:prompt}),
    lineVoomContextForPrompt:async()=>'public',LINE_API_URL:'offline',lineAiEndpoint:()=>'',lineAiHeaders:()=>({}),
    lineGroupMemberDisplayName:id=>id,cleanLineAssistantResponse:x=>x,showToast:msg=>assert.fail(msg)};
  ctx.lineAiFetch=ctx.fetch=async (url,opt)=>{ctx.socialBody=JSON.parse(opt.body);return Response.json({reply:'收到'})};
  const api=runInNewContext(source,ctx),roleOwner=ctx.scope,key=api.key();
  const save=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
  const say=(content,owner=roleOwner)=>({role:'user',time:96,content,roleOwner:owner});
  ctx.lineStore.chats[ash]={messages:[say('ASH-DM'),say('OTHER-ACCOUNT','player:q')]};
  ctx.lineStore.chats.monster={messages:[say('MON-DM')]};
  ctx.lineGroupMessages=[say('MAYDAY'),say('WRONG-GROUP','player:q')];
  const msg=(id,text,time,extra={})=>({speaker:'user',id,text,time,...extra});
  save(ctx.roleHistoryKey('room'),[msg('0','BEFORE-JOIN',10),msg('1','BOTH',40),msg('1','BOTH',40),
    msg('2','RESTRICTED',45,{visibleTo:['monster']}),msg('3','FAILED',55,{deliveryStatus:'failed'})]);
  const outing={key,roleOwner,ids:['monster',ash],place:'花蓮',archiveId:'H',endedAt:75,
    turns:[{role:'user',content:'花蓮看海'}],memoryNotes:['海邊撿石頭'],
    linePersonal:{[ash]:{feeling:'ASH-PRIVATE'},monster:{feeling:'MON-PRIVATE'}}};
  save(key+':history-v1',[outing,{...outing,archiveId:'S',ids:['stone'],place:'新竹',
    turns:[{role:'user',content:'STONE-DATE'}],linePersonal:{},memoryNotes:[]},
    {...outing,archiveId:'Q',roleOwner:'player:q',memoryNotes:['OTHER-ACCOUNT']}]);
  const note={id:'n',at:85,audience:'ashin|monster',by:'user',text:'買相機\n帶雨傘',checklist:true,checked:[0],
    comments:[{id:'c',by:'ashin',text:'下週去買底片',at:87},{id:'d',by:'extra',text:'FAKE',at:88}]};
  const folder={id:'f',owner:roleOwner,name:'器材清單',members:['ashin','monster'].map(id=>({id,name:id})),
    notes:[note,{...note,id:'stale',text:'OLD-ROSTER',audience:'ashin'}]};
  const journals=[folder,{...folder,id:'q',owner:'player:q',notes:[{...note,id:'n2',text:'OTHER-ACCOUNT'}]}];
  const flush=()=>save(app+'-shared-journal-v1::story::first',{v:1,folders:journals});flush();
  return {ctx,api,folder,flush,key,roleOwner,save,groups};
}
test('fixed and custom witnesses, aliases, event time, scoped DM and duplicates',()=>{
  const {ctx,api}=setup(),one=api.collect([ash],'花蓮',{direct:true});
  for(const word of ['ASH-DM','海邊撿石頭','ASH-PRIVATE','已完成 買相機','待辦 帶雨傘','下週去買底片','MAYDAY'])assert.ok(one.includes(word),word);
  assert.equal(one.match(/BOTH/g)?.length,1);
  assert.doesNotMatch(one,/MON-|OTHER-|WRONG-|RESTRICTED|BEFORE-JOIN|FAILED|FAKE|OLD-ROSTER|STONE-/);
  assert.match(api.private('monster',false,'花蓮'),/MON-PRIVATE/);
  assert.doesNotMatch(api.private('monster',false,'花蓮'),/ASH-PRIVATE|ASH-DM|STONE-DATE/);
  assert.match(api.collect(['extra'],'花蓮'),/BOTH/);
  assert.doesNotMatch(api.collect(['extra'],'花蓮'),/花蓮|相機|MAYDAY|RESTRICTED|ASH-/);
  assert.match(api.collect(['stone'],''),/STONE-DATE/);
  assert.doesNotMatch(api.collect(['stone'],''),/花蓮|相機|BOTH/);
  ctx.scope='player:q';
  assert.doesNotMatch(api.collect([ash],'花蓮',{direct:true}),/MAYDAY|ASH-DM|花蓮|買相機|BOTH/);
});
test('live folder edits, membership change, reset, story isolation and guest rollover',()=>{
  const {ctx,folder,api,flush}=setup();
  const notes=()=>api.collect(['ashin','monster'],'器材');
  assert.match(notes(),/底片/);
  assert.doesNotMatch(api.collect(['ashin'],'',{skipFolder:'f'}),/底片/);
  folder.members.push({id:'extra'});flush();assert.doesNotMatch(notes(),/底片/);
  folder.members.pop();folder.notes[0].comments=[];flush();assert.doesNotMatch(notes(),/底片/);
  folder.notes=[];flush();assert.doesNotMatch(notes(),/相機/);
  ctx.story='other';assert.doesNotMatch(notes(),/BOTH|花蓮/);
  ctx.story='first';ctx.reset=100;assert.equal(notes(),'');
  const guest=setup(true),key=guest.api.key();
  assert.equal(guest.api.history([{content:'legacy'}]).length,1);
  guest.ctx.scope='guest:next';assert.notEqual(guest.api.key(),key);
  assert.equal(guest.api.history([{content:'legacy'}]).length,0);
});
test('Mayday current audience and targeted place, room, notes and nonparticipant',()=>{
  const {api}=setup();
  const trip=api.band('還記得花蓮那次嗎',[]);
  assert.deepEqual([...trip.groupRecallSpeakers],['monster','ashin']);
  assert.match(trip.text,/海邊撿石頭/);assert.doesNotMatch(trip.text,/PRIVATE|DM|相機/);
  assert.doesNotMatch(api.band('花蓮',[{id:'masa'}]).text,/花蓮|海邊/);
  assert.match(api.band('練團小組說過什麼',[]).text,/BOTH/);
  assert.match(api.band('備忘錄的事',[{id:'ashin'}]).text,/帶雨傘/);
  assert.doesNotMatch(api.band('大家好',[{id:'ashin'}]).text,/雨傘|私人|海邊|BOTH/);
});
test('solo and shared game payloads keep the correct people and private turns apart',()=>{
  const {api}=setup();
  const shared=api.games([{id:'monster'},{id:'ashin'}],'','flight',900);
  assert.equal(shared.memberMemories,undefined);
  assert.deepEqual([...shared.sharedGameRecall.ids],['monster','ashin']);
  const {text}=shared.sharedGameRecall;
  assert.ok(text.length<=1400);
  for(const w of ['BOTH','MAYDAY','帶雨傘','花蓮'])assert.ok(text.includes(w),w);
  assert.doesNotMatch(text,/PRIVATE|DM|RESTRICTED|BEFORE-JOIN/);
  const solo=api.games([{id:'ashin'}],'','pixel-town',1500);
  assert.match(solo.memberMemories.ashin,/ASH-DM/);
});
test('real date request and relationship events use the exact earlier audience',async()=>{
  const {api,ctx,key,roleOwner}=setup();
  const scene=ids=>({ids,id:ids[0],key,roleOwner,place:'海邊',turns:[{role:'assistant',content:'到了'}]});
  for(const [ids,summary] of [[['monster',ash],'ONLY-PAIR'],[['monster',ash,'masa'],'THREE']]){
    api.update(scene(ids),{characters:[{characterId:ash,feeling:'SOLO-FEELING'}],
      dynamics:[{between:['monster',ash],event:summary,summary}],sceneSummary:summary});
  }
  const trio=JSON.stringify(api.payload(key,['monster',ash,'masa']));
  assert.match(trio,/THREE/);assert.doesNotMatch(trio,/ONLY-PAIR|SOLO-FEELING/);
  ctx.dateScene=scene(['monster',ash]);await api.turn(ctx.dateScene,'之前在花蓮');
  assert.equal(ctx.dateNavState.error,undefined);
  const pair=ctx.dateBody;
  assert.equal(pair.dateParticipantContext,'');
  assert.match(pair.sharedDateContext,/BOTH/);assert.match(pair.sharedDateContext,/買相機/);
  assert.doesNotMatch(JSON.stringify(pair),/PRIVATE|-DM|RESTRICTED|SOLO-FEELING|LONG-|OTHER-ACCOUNT/);
  ctx.dateScene=scene([ash]);await api.turn(ctx.dateScene,'之前在花蓮');
  assert.equal(ctx.dateNavState.error,undefined);
  const single=ctx.dateBody;
  assert.match(single.dateParticipantContext,/ASH-DM/);assert.match(single.dateParticipantContext,/BOTH/);
  assert.doesNotMatch(JSON.stringify(single),/MON-PRIVATE|MON-DM|OTHER-ACCOUNT/);
});
test('IG direct replies have personal history, public IG and VOOM keep it out',async()=>{
  const {api,ctx}=setup();
  await api.social('ashin','花蓮',[],false,false,'dm');
  assert.match(ctx.socialBody.historyRecallContext,/花蓮/);
  assert.match(JSON.stringify(ctx.socialBody),/ASH-DM/);
  for(const mode of ['public','']){
    await api.social('ashin','公開',[],false,false,mode);
    assert.doesNotMatch(JSON.stringify(ctx.socialBody),/買相機|花蓮|BOTH|ASH-DM|OTHER-ACCOUNT|MAYDAY/);
  }
});
test('fixed LINE and Mayday histories are available immediately, with existing claims and resets respected',()=>{
  const {ctx,api,save}=setup();
  const text='去年我們一起去花蓮海邊玩';
  const old={role:'user',time:12,content:text};
  ctx.lineStore.chats[ash].messages.push(old,{...old,content:'另一個帳號的私訊',roleOwner:'player:q'});
  ctx.lineGroupMessages.push({...old,content:'五月天一起出門的日子'});
  const first=api.collect([ash],'',{direct:true});
  assert.match(first,/海邊玩/);assert.match(first,/一起出門的日子/);
  assert.doesNotMatch(first,/另一個帳號的私訊/);
  assert.equal(old.roleOwner,undefined);
  assert.doesNotMatch(api.collect(['monster'],'',{direct:true}),/海邊玩/);
  save('local-fixed-claims-v1/'+app+'/first/mayday',[{owner:'player:q',source:null,until:15}]);
  assert.doesNotMatch(api.collect([ash],'',{direct:true}),/一起出門的日子/);
  ctx.scope='player:q';
  assert.doesNotMatch(api.collect([ash],'',{direct:true}),/海邊玩/);
  assert.match(api.collect(['monster'],''),/一起出門的日子/);
  ctx.reset=100;
  assert.doesNotMatch(api.collect(['monster'],''),/一起出門的日子/);
});
test('untagged local journals are readable by the same phone owner while other accounts and nonmembers stay out',()=>{
  const {ctx,api,folder,save}=setup();
  delete folder.owner;
  save(app+'-shared-journal-v1::story::first',{v:1,legacyGuest:null,folders:[folder]});
  assert.match(api.collect([ash],''),/底片/);
  assert.doesNotMatch(api.collect(['stone'],''),/底片/);
  ctx.scope='player:q';assert.doesNotMatch(api.collect([ash],''),/底片/);
});
