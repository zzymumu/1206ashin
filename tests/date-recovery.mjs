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
  'open:openDateApp,finish:finishDateScene,save:persistDate,recall:buildDateMemoryRecallContext,witness:lineWitnessDateScenes,outing:dateMatchOuting,',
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

test('full replays survive the old 60-visit limit and a failed write leaves the current scene and all older visits intact',()=>{
  const {api,ctx,own,seed,ids,get,warnings}=device();
  seed(own,Array.from({length:74},(_,i)=>date('old'+i,'完整原文'+i,{endedAt:i+1})));
  const scene=date('fresh','最新場景',{key:own,roleOwner:ctx.scope});
  api.save(scene);ctx.full=true;
  assert.equal(api.archive(scene),null);
  assert.equal(ids().length,74);
  assert.equal(get(own).turns[0].content,'最新場景');
  assert.match(warnings[0],/空間/);
  ctx.full=false;assert.ok(api.archive(scene));
  assert.equal(ids().length,75);
  assert.equal(api.history().find(r=>r.archiveId==='old0').turns[0].content,'完整原文0');
  assert.ok(api.archive(scene));assert.equal(ids().length,75);
});

test('a date witness finds a clue deep in the dialogue, its reply, later change, and the actual ending',()=>{
  const {api,seed,own}=device();
  const turns=['雨'.repeat(7900)+'藍色渡輪票收在哪裡？'+'風'.repeat(2000),'交給櫃檯了。',
    '繼續','海'.repeat(7100)+'後來改到週日下午，票已經退了。'+'燈'.repeat(400),
    '我跟你說再見','夜'.repeat(6600)+'最後在月台互相揮手。'].map((content,i)=>({role:i%2?'assistant':'user',content}));
  seed(own,[date('then','',{turns}),date('new','剛去買唱片',{endedAt:390})]);
  const query='还记得蓝色渡轮票吗？';
  const found=api.witness(alias,query,false);
  assert.ok(found[0].score>0);assert.equal(found[0].time,300);
  assert.equal(found[1].score,0);assert.equal(found[1].time,390);
  assert.ok(found.every(r=>r.text.length<=600&&!/[\r\n]/.test(r.text)));
  for(const text of [found[0].text,api.recall(lead,false,query,false)]){
    for(const part of ['花蓮','藍色渡輪票','交給櫃檯','改到週日下午','最後在月台'])assert.ok(text.includes(part),part);
  }
  const recent=api.witness(lead,'還記得上次約會嗎？');
  assert.equal(recent.length,1);assert.equal(recent[0].score,0);assert.match(recent[0].text,/買唱片/);
});

test('early personal and shared notes remain retrievable only by eligible witnesses, across scopes and resets',()=>{
  const {api,ctx,own}=device();
  const scene=date('both','兩人逛街',{key:own,roleOwner:ctx.scope,ids:[lead,'monster'],linePersonal:{}});
  for(let i=0;i<23;i++)api.update(scene,{sceneSummary:i?'普通場景'+i:'紫藤隧道',characters:[
    {characterId:lead,notableMemory:i?'其他想法'+i:'想買楓糖餅乾'},
    {characterId:'monster',notableMemory:'他自己的秘密'}
  ]});
  scene.turns[0].summary='雲'.repeat(360)+'孔雀明信片';
  scene.turns.push({role:'assistant',content:'回家',privateSummary:true,summary:'保密消息'});
  const record=api.archive(scene);assert.ok(record);
  for(const clue of ['紫藤隧道','孔雀明信片','楓糖餅乾']){
    const [hit]=api.witness(lead,clue);
    assert.ok(hit.score>0,clue);assert.ok(hit.text.includes(clue),clue);
    assert.doesNotMatch(hit.text,/他自己的秘密|保密消息/);
  }
  assert.equal(api.witness('monster','楓糖餅乾')[0].score,0);
  assert.doesNotMatch(api.witness('monster','楓糖餅乾')[0].text,/楓糖餅乾/);
  assert.doesNotMatch(api.recall('',true,'楓糖餅乾',false,[lead,'monster']),/楓糖餅乾|他自己的秘密|保密消息/);
  assert.equal(api.witness('unknown','紫藤隧道').length,0);
  ctx.scope='player:bob';assert.equal(api.witness(lead,'紫藤隧道').length,0);
  ctx.scope='player:alice';ctx.story='other';assert.equal(api.witness(lead,'紫藤隧道').length,0);
  ctx.story='first';ctx.reset=record.endedAt;assert.equal(api.witness(lead,'紫藤隧道').length,0);
});

test('active witness uses completed turns only and can be excluded',()=>{
  const {api,ctx,own}=device();
  ctx.dateScene=date('active','一起聽現場',{key:own,roleOwner:ctx.scope,draft:'草稿',unfinished:{text:'未完成'},
    linePersonal:{[lead]:{roleOwner:'player:bob',notes:['別人的秘密']}}});
  assert.equal(api.witness(lead,'現場',false).length,0);
  const [item]=api.witness(lead,'現場');
  assert.match(item.text,/一起聽現場/);
  assert.doesNotMatch(item.text,/草稿|未完成|別人的秘密/);
});

test('the visit roster outranks names in the dialogue and distinguishes repeated visits to the same venue',()=>{
  const {api,ctx,own,seed}=device();
  Object.assign(ctx.LINE_CHARACTERS[0],{nickname:'阿信'});
  Object.assign(ctx.LINE_CHARACTERS[1],{nickname:'怪獸'});
  const visit=(n,id,text,ids=[lead])=>date(id,text,{ids,createdAt:new Date(2026,3,n,9).getTime(),endedAt:new Date(2026,3,n,21).getTime()});
  seed(own,[
    visit(1,'early','第一次撿貝殼'),
    visit(2,'pair','放了風箏',[alias,'monster']),
    visit(3,'last','阿信說下次邀怪獸去看花。'),
    visit(4,'other','看花了',['monster']),
    {...visit(5,'foreign','不該讀到'),roleOwner:'player:bob'}
  ]);
  const active=ctx.dateScene={...visit(6,'active','現在正在等公車'),key:own,roleOwner:ctx.scope};
  const history=[active,...api.history()];
  const outing=(q,targets=[])=>api.outing(q,history,active,targets)?.archiveId;
  assert.equal(outing('我上次跟谁去约会？'),'other');
  assert.equal(outing('上回我跟誰約會？',[alias]),'last');
  assert.equal(outing('還記得我跟怪兽和阿信那次花蓮約會嗎？'),'pair');
  assert.equal(outing('第一次去花莲是跟谁？'),'early');
  assert.equal(outing('4月2日我和谁约会了？'),'pair');
  assert.equal(outing('2026-04-02 的約會還記得嗎？'),'pair');
  assert.equal(outing('4月5号我和谁约会了？'),undefined);
  assert.equal(outing('還記得花蓮那次嗎？',['monster',alias]),'pair');
  assert.equal(outing('昨天真的很累'),undefined);
  assert.equal(outing('明天想跟谁去约会？'),undefined);
  assert.equal(outing('我在VOOM上回了谁？'),undefined);
  assert.equal(outing('還記得花蓮那篇動態我回覆誰嗎？'),undefined);
  assert.equal(outing('現在跟誰約會？'),'active');
  assert.equal(outing('现在跟谁约会？'),'active');
  const today=date('today','在公園',{createdAt:Date.now(),endedAt:Date.now()});
  assert.equal(api.outing('今天跟誰約會？',[today],null)?.archiveId,'today');
  assert.equal(api.outing('昨天跟誰約會？',[today],null),null);
  assert.equal(outing('嗨，阿信'),undefined);
  const pair=api.witness(lead,'上次跟怪兽一起去花莲的约会呢？');
  assert.equal(pair.length,1);
  assert.match(pair[0].text,/同行：妳、陳信宏、溫尚翊.*放了風箏/);
  assert.doesNotMatch(pair[0].text,/邀怪獸|等公車|看花了|不該/);
  assert.match(api.recall(alias,false,'我上次跟誰約會？',true),/同行：妳、陳信宏】[\s\S]*邀怪獸/);
  assert.doesNotMatch(api.recall(alias,false,'我上次跟誰約會？',true),/放了風箏|等公車|看花了/);
  assert.match(api.recall(lead,false,'4月2日我跟誰去了花蓮？',true),/放了風箏/);
  assert.equal(api.witness('monster','4月1号去花莲跟谁约会了？').length,0);
  ctx.reset=active.endedAt;
  assert.equal(outing('上次跟谁约会？'),undefined);
});

test('a shared venue does not turn a witness of one date into a witness of another, even at identical times',()=>{
  const {api,own,seed,ctx}=device();
  const left=date('left','小提琴',{ids:[alias],roleOwner:ctx.scope});
  const right=date('right','魚市場',{ids:['monster'],roleOwner:ctx.scope});
  seed(own,[left,right]);
  const all=api.history();
  assert.equal(api.outing('上次跟誰約會？',all,null),null);
  assert.equal(api.outing('還記得花蓮那次嗎？',all,null,['monster']).archiveId,'right');
  assert.equal(api.outing('還記得花蓮那次嗎？',all,null,[lead,'monster']),null);
  assert.doesNotMatch(api.recall(lead,false,'小提琴',false),/魚市場/);
  assert.equal(api.recall('group',true,'還記得花蓮那次嗎？',false,[lead,'monster']),'');
  ctx.scope='player:bob';
  assert.equal(api.outing('還記得花蓮那次嗎？',all,null,[lead]),null);
});
