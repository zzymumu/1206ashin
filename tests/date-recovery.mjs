// Exercises the real archive reader/writer and history affordance. No network.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const html=read('index.html'),multi=html.includes('data-phone="1206"'),app=multi?'1206ashin':'1128hbd';
function part(from,to){
  const a=html.indexOf(from),b=html.indexOf(to,a);
  assert.ok(a>=0&&b>a,from);
  return html.slice(a,b);
}
const source=[
  part('  function dateBaseKey()', '  function dateRecordTimeLabel('),
  part('  function archiveDateScene(', '  function dateRelationshipMemoryKey('),
  '({base:dateBaseKey,key:dateStorageKey,history:readDateHistoryRecords,raw:dateLocalHistory,read:dateClaims,ledger:dateClaimsKey,archive:archiveDateScene,button:addDateRecovery,claim:recoverDateReplay})'
].join('\n');
const phrase='週三一起去買深藍色雨傘';
const replay=(archiveId,text=phrase)=>({archiveId,ids:['monster'],id:'monster',place:'花蓮',endedAt:300,createdAt:100,
  turns:[{role:'assistant',content:'今天想去哪裡逛一逛'},{role:'user',content:text}]});
function device(){
  const values=new Map(),buttons=[];
  let queue=Promise.resolve();
  const ctx={
    scope:'player:alice',story:'first',reset:0,activeApp:'date',dateHistoryView:'list',lineStorySaveBusy:false,datePending:null,
    roleGuestKey:app+':role-guest-v2',LINE_CHARACTERS:[{id:'monster'}],
    rolePlayerScope:()=>ctx.scope,roleKey:()=>ctx.story+'/'+ctx.scope,
    roleCheckScope:key=>{if(key!==ctx.roleKey())throw Error('玩家帳號或故事已變更')},
    lineStoryStorageKey:key=>key+'::story::'+ctx.story,
    lineStoryMemoryResetAt:()=>ctx.reset,lineMaydayCharacterId:id=>id,
    lineOwnsExperience:(owner,id)=>owner===id||(owner===undefined&&id.startsWith('guest:')),
    rememberDateInLine(){},showToast:msg=>assert.fail(msg),
    localStorage:{
      getItem:key=>values.get(ctx.story+'/'+key)??null,
      setItem(key,value){if(ctx.full)throw Error('full');values.set(ctx.story+'/'+key,value)}
    },
    navigator:{locks:{request:(key,fn)=>{
      assert.equal(key,api.ledger());
      const task=queue.then(fn);queue=task.catch(()=>{});return task;
    }}},
    appWindow:{querySelector:()=>({prepend:button=>buttons.push(button)})},
    document:{createElement:()=>({style:{},isConnected:true})},window:{prompt:()=>phrase},
    renderDateApp(){},dateReplayRecord:null
  };
  ctx.window.localStorage=ctx.localStorage;
  const api=runInNewContext(source,ctx);
  const seed=(rows,key=api.base())=>ctx.localStorage.setItem(key+':history-v1',JSON.stringify(rows));
  const claim=(proof=phrase,active=()=>true)=>api.claim(ctx.roleKey(),proof,active);
  return {ctx,buttons,api,seed,claim};
}
test('zero current replays still open history and offer private recovery, no details leaked',async()=>{
  const {api,ctx,buttons,seed}=device();
  assert.match(read('assets/date-ui.js'),/find\('#dateHistoryOpen'\)\.onclick=[^]*?history\(\)/);
  assert.match(html,/ui\.history\(view,[^]*?addDateRecovery\(\)/);
  assert.equal(api.history().length,0);
  api.button();assert.equal(buttons.length,0);
  seed([replay('old')]);
  api.button();assert.equal(buttons[0].textContent,'取回舊約會回憶');
  assert.doesNotMatch(JSON.stringify(buttons),/雨傘|花蓮/);
  await buttons[0].onclick();
  assert.equal(ctx.dateHistoryView,'replay');
  assert.equal(ctx.dateReplayRecord.key,api.key());
  assert.equal(ctx.dateReplayRecord.roleOwner,'player:alice');
  api.button();assert.equal(buttons.length,1);
});
test('only one user line from one eligible archive in this project and story can match',async()=>{
  const {ctx,api,seed,claim}=device();
  const wrong=multi?'1128hbd-date-v1':'1206ashin-date-v1';
  seed([replay('project')],wrong);
  seed([{...replay('story'),key:api.base()+'-other'},{...replay('player'),roleOwner:'player:bob'},
    {...replay('npc'),turns:[{role:'assistant',content:phrase}]},
    {...replay('split'),turns:[{role:'user',content:phrase.slice(0,5)},{role:'user',content:phrase.slice(5)}]}]);
  await assert.rejects(claim(),/唯一/);
  await assert.rejects(claim('一二三四五六七'),/連續/);
  await assert.rejects(claim('哈哈哈哈哈哈哈哈哈哈'),/連續/);
  seed([replay('x'),replay('y')]);await assert.rejects(claim(),/唯一/);
  seed([{...replay('x'),roleOwner:'guest:old'}]);
  await assert.rejects(claim(phrase,()=>false),/重新開啟/);
  const pending=claim();ctx.story='other';
  await assert.rejects(pending,/變更/);
  await assert.rejects(claim(),/唯一/);ctx.story='first';
  const waiting=claim();ctx.scope='player:bob';
  await assert.rejects(waiting,/變更/);
  assert.equal(api.history().length,0);
  ctx.scope='player:alice';await claim();
  assert.equal(api.history()[0].archiveId,'x');
});
test('atomic lock, full storage, replay deduplication, rolling limit, account isolation and reset',async()=>{
  const {ctx,api,seed,claim}=device();
  const old=[{...replay('old'),key:api.base()}];
  const existing=Array.from({length:60},(_,i)=>({...replay('new'+i),endedAt:500+i,roleOwner:ctx.scope,key:api.key()}));
  seed(old);seed(existing,api.key());
  ctx.full=true;await assert.rejects(claim(),/空間不足/);
  ctx.full=false;assert.equal(api.read().records.length,0);
  const results=await Promise.allSettled([claim(),claim()]);
  assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
  assert.equal(api.history().length,61);
  assert.equal(ctx.localStorage.getItem(api.key()+':history-v1'),JSON.stringify(existing));
  assert.equal(ctx.localStorage.getItem(api.base()+':history-v1'),JSON.stringify(old));
  api.archive({...replay('next'),roleOwner:ctx.scope,key:api.key()});
  assert.equal(api.raw().length,60);
  assert.ok(!api.raw().some(r=>r.archiveId==='old'));
  assert.equal(api.history().filter(r=>r.archiveId==='old').length,1);
  ctx.scope='player:bob';await assert.rejects(claim(),/唯一/);
  assert.equal(api.history().length,0);
  ctx.scope='player:alice';ctx.reset=301;
  assert.ok(!api.history().some(r=>r.archiveId==='old'));
  await assert.rejects(claim(),/唯一/);
});
