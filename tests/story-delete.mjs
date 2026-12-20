import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const multi=html.includes('data-phone="1206"'),app=multi?'1206ashin':'1128hbd';
const hero=multi?'chen':'monster',owner='player:me',guest='guest:old',other='player:other';
const target=multi?'encore':'main',suffix=multi?'::story::'+target:'';
const root=scope=>app+':role-friends:v2:'+scope+':'+hero+suffix+'::call-history';
const meta=app+'_line_meta_v2'+suffix,room=hero+suffix;
const facts=scope=>root(scope)+'/recall-v1/dm/'+hero;
const own={roleOwner:owner,time:9},old={roleOwner:guest,time:9},foreign={roleOwner:other,time:9},claimed={time:2};
const mixed=[own,old,claimed,foreign],kept=[claimed,foreign];
const slot=(id,extra={})=>({id,sourceStoryId:target,app,branchId:target,roleOwner:owner,...extra});
function section(from,to){
  const a=html.indexOf('  '+from),b=html.indexOf('  '+to,a);
  assert(a>=0&&b>a,from);
  return html.slice(a,b);
}
const source=section('function roleKeyForStory(','const roleKey=')+
  section('function lineOwnedScopes(','function lineJournalExperience(')+
  section('function lineFixedRoom(','function lineMergeFixedRows(')+
  section('function lineOwnsSave(','async function readLineStorySaveSlots(')+
  section('function bookStorySlot(','async function deleteStoryRelatedData(')+
  section('async function removeLineStorySaveSlot(','function lineStorySaveCurrentStoryId(')+
  section('async function lineStorySaveReplaceRecords(','async function lineStorySavePackVoomPosts(');
function database(rows){
  return {objectStoreNames:{contains:()=>true},transaction(){
    const pending=new Map(rows),ids=pending.keys(),tx={abort(){tx.aborted=true;tx.onabort()}};
    tx.objectStore=()=>({openCursor(){
      const req={};
      function step(){
        if(tx.aborted)return;
        const {value:id,done}=ids.next();
        req.result=done?null:{value:pending.get(id),delete:()=>pending.delete(id),
          update:item=>pending.set(id,item),continue:()=>queueMicrotask(step)};
        req.onsuccess();
        if(done&&!tx.aborted){
          rows.clear();for(const [k,v] of pending)rows.set(k,v);
          tx.oncomplete();
        }
      }
      queueMicrotask(step);
      return req;
    }});
    return tx;
  }};
}
function fixture({alias=false,active='playing',cancel=false,failFlush=false}={}){
  const saved=[slot('manual'),slot('auto',{auto:true}),slot('before-new-'+target,{auto:true,branchId:undefined}),
    slot('another',{branchId:'second',sourceStoryId:multi?'second':'main'}),slot('theirs',{roleOwner:other})];
  if(!multi)saved.push(slot(target,{branch:true,livePhone:true}),slot('independent',{branchId:undefined}));
  const saves=new Map(saved.map(s=>[s.id,s])),chats=new Map();
  for(const id of [room,'mayday-group'+suffix,'masa'+suffix])chats.set(id,{id,messages:mixed});
  if(multi)chats.set('chen::story::other',{id:'chen::story::other',messages:[own]});
  const data=new Map(),log=[];
  const store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k),
    keys:()=>[...data.keys()],async flush(){if(failFlush)throw Error('storage failed');log.push('flush')}};
  const put=(k,v)=>store.setItem(k,JSON.stringify(v));
  put('local-fixed-claims-v1/'+app+'/'+target+'/'+hero,[{source:null,until:5,owner:other}]);
  put(meta,{memories:[own,old,foreign],storySettings:{plot:'secret'},chats:{[hero]:{messages:mixed}}});
  for(const id of [owner,guest,other]){
    put(root(id),{friends:{one:{id:'one'}},groups:{}});
    put(root(id)+'/one',[own]);put(facts(id),{memory:'one'});
  }
  const legacy=app+':role-friends:'+hero+suffix+'::call-history';
  put(legacy,{friends:{one:{id:'one'},two:{id:'two'}},groups:{}});
  put(legacy+'/one',[own]);put(legacy+'/two',[foreign]);
  store.setItem(legacy+'/claimed/two',root(other));
  const phone={id:target,device:alias?'playing':'',localStorage:store,sessionStorage:{removeItem(){}}};
  const StoryPhone={id:active,device:'playing',assertCurrent(){},forStory:()=>phone,
    withStore:async(p,name,table,fn)=>{assert.equal(p,phone);return fn(database(chats))}};
  const context={StoryPhone,bookDraftKey:'draft',bookBeforeNewPrefix:'before-new-',bookRequireIdle(){},
    lineOriginalGuest:guest,lineFirstPlayer:owner,rolePlayerScope:()=>owner,roleCanonicalId:x=>x,
    LINE_STORY_SAVE_APP:app,LINE_STORY_SAVE_IS_1206:multi,LINE_CALL_CHARACTER_ID:hero,
    LINE_STORAGE_KEY:app+'_line_meta_v2',LINE_LEGACY_STORAGE_KEY:app+'_line_state_v1',
    LINE_GROUP_STORAGE_KEY:app+'_line_group_v1',LINE_HISTORY_DB_NAME:app+'-line-history',
    lineStoryHistoryId:multi?()=>{}:undefined,lineStoryProfiles:[{id:target,name:'my story'},{id:'playing'}],
    saveLineStoryProfiles:()=>true,showToast(){log.push('done')},window:{confirm:()=>!cancel},
    deleteStoryRelatedData:async p=>{assert.equal(p,phone);log.push('related')},
    readLineStorySaveSlots:async()=>[...saves.values()].filter(s=>s.roleOwner===owner),
    openLineStorySaveDB:async()=>database(saves)};
  const api=Function(...Object.keys(context),source+';return {deleteLineStory,removeLineStorySaveSlot,clearStorySnapshotsForReset}')(...Object.values(context));
  return {...api,data,log,chats,saves,legacy};
}

test('deleting a story purges all linked saves, old guest rooms, recall and every fixed chat, respecting claims',async()=>{
  const f=fixture();
  await f.deleteLineStory(target);
  assert.deepEqual(f.log,['related','flush','done']);
  assert.deepEqual([...f.saves.keys()],multi?['another','theirs']:['another','theirs','independent']);
  assert.deepEqual(JSON.parse(f.data.get(meta)),{memories:[foreign],chats:{[hero]:{messages:kept}}});
  for(const scope of [owner,guest]){
    for(const key of [root(scope),root(scope)+'/one',facts(scope)])assert.equal(f.data.has(key),false,key);
  }
  assert.ok(f.data.has(facts(other)));
  assert.ok(f.data.has(f.legacy+'/two'));
  assert.equal(f.data.has(f.legacy+'/one'),false);
  assert.deepEqual(f.chats.get(room).messages,kept);
  assert.deepEqual(f.chats.get('masa'+suffix).messages,[foreign]);
  assert.deepEqual(f.chats.get('mayday-group'+suffix).messages,[foreign]);
  if(multi)assert.deepEqual(f.chats.get('chen::story::other').messages,[own]);
});
test('deleting one save never deletes the live branch, sibling saves or another player’s data',async()=>{
  const f=fixture(),before=[...f.data];
  await f.removeLineStorySaveSlot('manual');
  assert.equal(f.saves.has('manual'),false);
  assert.ok(f.saves.has('auto'));
  await assert.rejects(f.removeLineStorySaveSlot('theirs'));
  if(!multi)await assert.rejects(f.removeLineStorySaveSlot(target));
  assert.deepEqual([...f.data],before);
  assert.deepEqual(f.log,[]);
});
test('a reset drops snapshots while keeping the current route and unrelated saves',async()=>{
  const f=fixture({active:target});
  if(!multi)Object.assign(f.saves.get(target),{historyRecords:[own],localStorageEntries:[[meta,"secret"]],storySettings:{plot:"old"}});
  await f.clearStorySnapshotsForReset();
  assert.deepEqual([...f.saves.keys()],multi?['another','theirs']:['another','theirs',target,'independent']);
  if(!multi){
    const row=f.saves.get(target);
    assert.ok(row.livePhone&&row.branch);
    for(const key of ['historyRecords','localStorageEntries','storySettings'])assert.ok(!(key in row));
  }
});
test('cancellation, active phones and aliased phones are protected, failed writes keep saves for retry',async()=>{
  const f=fixture({cancel:true});
  await f.deleteLineStory(target);
  assert.deepEqual(f.log,[]);
  await assert.rejects(fixture({active:target}).deleteLineStory(target));
  if(!multi)await assert.rejects(fixture({alias:true}).deleteLineStory(target),/共用/);
  const broken=fixture({failFlush:true});
  await assert.rejects(broken.deleteLineStory(target),/storage failed/);
  assert.ok(broken.saves.has('manual'));
  assert.ok(!broken.log.includes('done'));
});
