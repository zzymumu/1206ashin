// node --test tests/date-recovery.mjs. Exercise the actual date reader and writer in memory.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const multi=html.includes('data-phone="1206"'),app=multi?'1206ashin':'1128hbd';
const lead=multi?'chen':'ashin',alias=multi?'ashin':'chen';
const part=(from,to)=>{
  const a=html.indexOf(from),b=html.indexOf(to,a);
  assert.ok(a>=0&&b>a,from);
  return html.slice(a,b);
};
const source=[
  html.match(/  function lineMaydayCharacterId[^\n]+/)[0],
  part('  function dateBaseKey()', '  function renderDateApp()'),
  '({base:dateBaseKey,key:dateStorageKey,history:readDateHistoryRecords,ledger:dateClaimsKey,archive:archiveDateScene,',
  'open:openDateApp,finish:finishDateScene,save:persistDate,recall:buildDateMemoryRecallContext,',
  'state:readDateRelationshipMemory,update:saveDateRelationshipUpdates,payload:buildDateRelationshipMemoryPayload})'
].join('\n');
const date=(archiveId,text=archiveId,extra={})=>({
  archiveId,id:alias,ids:[alias],place:'花蓮',endedAt:300,createdAt:100,
  turns:[{role:'assistant',content:text}],...extra
});
function device(){
  const values=new Map(),warnings=[];
  const key=k=>ctx.story+'/'+k;
  const ctx={
    scope:'player:alice',story:'first',reset:0,dateScene:null,dateHistoryView:'plan',
    dateReplayRecord:null,dateNavState:{},LINE_CHARACTERS:[{id:lead,name:'陳信宏'},{id:'monster',name:'溫尚翊'}],
    rolePlayerScope:()=>ctx.scope,lineStoryStorageKey:k=>k+'::story::'+ctx.story,
    lineOwnedScopes:(id=ctx.scope)=>id==='player:alice'?[id,'guest:old']:[id],
    lineOwnsExperience:(owner,id=ctx.scope)=>owner===undefined
      ? ['guest:old','player:alice'].includes(id):ctx.lineOwnedScopes(id).includes(owner),
    lineStoryMemoryResetAt:()=>ctx.reset,renderDateApp(){},getLineDeviceDateTime:()=>({}),
    showToast:msg=>warnings.push(msg),
    localStorage:{
      getItem:k=>values.get(key(k))??null,
      setItem(k,v){if(ctx.full)throw Error('full');values.set(key(k),v)},
      removeItem(k){values.delete(key(k))}
    }
  };
  const api=runInNewContext(source,ctx);
  const put=(k,v)=>ctx.localStorage.setItem(k,JSON.stringify(v));
  const get=k=>JSON.parse(ctx.localStorage.getItem(k));
  const seed=(k,rows)=>put(k+':history-v1',rows);
  const ids=()=>Array.from(api.history(),r=>r.archiveId);
  const state=k=>k+':relationship-memory-v1';
  return {ctx,api,put,get,seed,ids,state,values,warnings,base:api.base(),own:api.key()};
}

test('history opens automatically, even for a single short assistant turn, with no proof UI or data copy',()=>{
  const {ctx,api,seed,ids,values,base,own}=device();
  assert.doesNotMatch(html,/取回舊約會回憶|addDateRecovery|dateRecoveryCandidates|recoverDateReplay|dateProof/);
  assert.match(html,/ui\.history\(view,readDateHistoryRecords\(\)/);
  assert.equal(own,base+':player:alice');
  seed(base,[date('legacy','嗨',{key:base}),date('guest','海風',{roleOwner:'guest:old'}),
    date('otherGuest','秘密',{roleOwner:'guest:later'}),date('foreign','秘密',{roleOwner:'player:bob'}),
    date('wrongStory','秘密',{key:'different'})]);
  seed(own,[date('new','新約會',{key:own,endedAt:450,roleOwner:ctx.scope})]);
  seed(base+':guest:old',[date('linked','舊遊客',{roleOwner:'guest:old',endedAt:350})]);
  seed(multi?'1128hbd-date-v1':'1206ashin-date-v1',[date('otherApp')]);
  const before=[...values];
  assert.deepEqual(ids(),['new','linked','legacy','guest']);
  for(const row of api.history()){assert.equal(row.key,own);assert.equal(row.id,lead)}
  assert.deepEqual([...values],before);
  ctx.story='other';assert.deepEqual(ids(),[]);
  ctx.story='first';ctx.scope='player:bob';assert.deepEqual(ids(),[]);
  ctx.scope='guest:later';assert.deepEqual(ids(),[]);
  ctx.scope='guest:old';assert.equal(api.key(),base);
  assert.deepEqual(ids(),['linked','legacy','guest']);
});

test('existing verified replays stay exclusive to their owners and are deduplicated',()=>{
  const {ctx,api,ids,seed,put,base,own}=device();
  seed(base,[date('A'),date('B'),date('C')]);
  seed(own,[date('C','latest',{key:own,roleOwner:ctx.scope})]);
  put(api.ledger(),{records:[
    date('A','A-checked',{key:own,roleOwner:ctx.scope}),date('C','C-checked',{key:own,roleOwner:ctx.scope}),
    date('B','B-checked',{key:base+':player:bob',roleOwner:'player:bob'})
  ]});
  assert.deepEqual(ids().sort(),['A','C']);
  assert.equal(api.history().find(r=>r.archiveId==='C').turns[0].content,'latest');
  assert.match(api.recall(alias,false,'',false),/A-checked|latest/);
  assert.doesNotMatch(api.recall(alias,false,'',false),/B-checked/);
  ctx.scope='player:bob';assert.deepEqual(ids(),['B']);
  ctx.reset=310;assert.deepEqual(ids(),[]);
  ctx.scope='player:alice';assert.deepEqual(ids(),[]);
});

test('resume scoped scene first, then continue the old scene in the current account without reopening it',()=>{
  const {ctx,api,put,get,seed,ids,base,own}=device();
  const old=date('oldScene','等妳',{key:base,draft:'散步',linePersonal:{[alias]:{feeling:'開心'}}});
  const recent=date('recent','電影',{key:own,roleOwner:ctx.scope});
  put(base,old);put(own,recent);seed(base,[date('past')]);
  api.open();assert.equal(ctx.dateScene.archiveId,'recent');
  assert.ok(api.archive(ctx.dateScene));assert.ok(api.finish(ctx.dateScene));ctx.dateScene=null;
  api.open();assert.equal(ctx.dateScene.draft,'散步');assert.equal(ctx.dateScene.id,lead);
  assert.equal(ctx.dateScene.key,own);assert.equal(ctx.dateScene.roleOwner,ctx.scope);
  assert.equal(ctx.dateScene.linePersonal[lead].feeling,'開心');
  ctx.dateScene.draft='改去看海';api.save(ctx.dateScene);ctx.dateScene=null;
  api.open();assert.equal(ctx.dateScene.draft,'改去看海');
  assert.ok(api.archive(ctx.dateScene));assert.ok(api.finish(ctx.dateScene));ctx.dateScene=null;
  api.open();assert.equal(ctx.dateScene,null);
  assert.deepEqual(ids().sort(),['oldScene','past','recent']);
  assert.deepEqual(get(base),old);
  assert.deepEqual(get(base+':history-v1'),[date('past')]);
  assert.equal(get(own+':history-v1').length,2);
});

test('preserve relationship fields, aliases and compact memories, exclude other players and keep writes local',()=>{
  const {ctx,api,put,get,state,base,own}=device();
  const old={characters:{[alias]:{feeling:'早先的心情',memories:[{text:'舊約定'}],lineDates:[
    {archiveId:'compact',endedAt:100,ids:[alias],place:'台北',summary:'去唱片行'},
    {archiveId:'foreign',endedAt:110,ids:[alias],summary:'禁止讀取',roleOwner:'player:bob'}
  ]},monster:{roleOwner:'player:bob',feeling:'禁止讀取'}},
    events:[{participants:[alias,'monster'],summary:'一起錄音'}]};
  put(state(base),old);
  put(state(own),{characters:{[lead]:{bond:'新關係'}}});
  const payload=JSON.stringify(api.payload(own,[lead]));
  assert.match(payload,/新關係/);assert.match(payload,/早先的心情/);assert.match(payload,/舊約定/);
  assert.match(JSON.stringify(api.payload(own,[lead,'monster'])),/一起錄音/);
  assert.doesNotMatch(JSON.stringify(api.state(own)),/禁止讀取/);
  assert.match(api.recall(lead,false,'唱片',false),/去唱片行/);
  assert.doesNotMatch(api.recall('monster',false,'唱片',false),/去唱片行/);
  api.update({id:lead,ids:[lead],key:own,roleOwner:ctx.scope,place:'台北'},
    {characters:[{characterId:lead,feeling:'今天的心情'}]});
  assert.equal(api.state(own).characters[lead].feeling,'今天的心情');
  assert.deepEqual(get(state(base)),old);
  assert.doesNotMatch(JSON.stringify(get(state(own))),/唱片行|舊約定|一起錄音/);
  ctx.scope='player:bob';
  assert.equal(api.recall(lead,false,'唱片',false),'');
  assert.equal(JSON.stringify(api.state(own).characters),'{}');
});

test('story reset and storage failures never resurrect an older scene or overwrite an unreadable archive',()=>{
  const {ctx,api,put,get,seed,ids,state,base,own,warnings}=device();
  put(base,date('inProgress','舊的',{key:base}));
  put(state(base),{characters:{[lead]:{feeling:'舊的',lineDates:[{archiveId:'compact',endedAt:80,ids:[lead],summary:'舊的'}]}}});
  seed(base,[date('old')]);
  ctx.reset=350;api.open();assert.equal(ctx.dateScene,null);assert.deepEqual(ids(),[]);
  assert.equal(api.recall(lead,false,'舊的',false),'');
  assert.doesNotMatch(JSON.stringify(api.state(own)),/舊的/);
  ctx.reset=0;ctx.full=true;
  assert.equal(api.archive(date('new','new',{key:own,roleOwner:ctx.scope})),null);
  ctx.full=false;assert.deepEqual(get(base+':history-v1'),[date('old')]);
  ctx.localStorage.setItem(own+':history-v1','malformed');
  assert.equal(api.archive(date('new','new',{key:own,roleOwner:ctx.scope})),null);
  assert.equal(ctx.localStorage.getItem(own+':history-v1'),'malformed');
  assert.equal(warnings.length,2);
});
