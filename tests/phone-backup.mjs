// Run with node --test tests/phone-backup.mjs. No network or player data.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {webcrypto} from 'node:crypto';
import {File} from 'node:buffer';

const script=readFileSync(new URL('../assets/phone-backup.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const phone=html.match(/data-phone="(\d+)"/)[1],other=phone==='1128'?'1206':'1128';
const app=phone==='1128'?'1128hbd':'1206ashin';
const key=app+':role-guest-v2',pw='祕密的海岸線123';
function storage(store){
  return {
    get length(){return store.size},key:i=>[...store.keys()][i],getItem:k=>store.get(k)??null,
    setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)
  };
}
function fixture(edition=phone,owner='guest:reader',secondary=false){
  const store=new Map([[key+'/original','guest:reader']]);
  const win={addEventListener(){},crypto:webcrypto,localStorage:storage(store),sessionStorage:storage(new Map()),
    indexedDB:{cmp:(a,b)=>a<b?-1:a>b?1:0}};
  const story={accountAtLaunch:()=>owner,secondary,id:edition==="1206"?"default":"main",prefix:""};
  const doc={documentElement:{dataset:{phone:edition}}};
  // Expose the private storage adapters only inside the test instance.
  const source=script.replace('window.PhoneBackup=Object.freeze',`window.test={
    identity,serialize,crypt,localPath,dbPath,localValue,includeRow,visibleValue,journalMedia,
    relocate,validate,summary,addPendingNotes,listDatabases,collect,apply,restoredTables,
    mockDatabases(fn){readDatabase=async()=>null;journal=fn}
  };window.PhoneBackup=Object.freeze`);
  Function('window','document','StoryPhone','navigator','crypto','File',source)(win,doc,story,{},webcrypto,File);
  return {...win.test,win,store,story,doc,phoneBackup:win.PhoneBackup};
}
test('both directions live together in Settings and maintenance precedes game hydration',()=>{
  const settings=readFileSync(new URL('../assets/phone-settings.js',import.meta.url),'utf8');
  assert.match(settings,/備份與移轉/);
  const transfer=settings.slice(settings.indexOf('function transferPage('),settings.indexOf('function preview()'));
  assert.ok(transfer.includes('從檔案還原'));
  assert.ok(!transfer.includes(other),'Backup instructions must only name this edition');
  for(const label of ['建立備份','從檔案還原'])assert.ok(settings.includes(label));
  const start=html.indexOf('window.PhoneBackup.resume()');
  assert.ok(start>0&&start<html.lastIndexOf('hydrateLineHistories()'));
});
test('multipart file authenticates header, password and all bytes; media survives the journal',async()=>{
  const f=fixture(),big=Uint8Array.from({length:1056000},(_,i)=>i%251);
  const original={big:big.buffer,image:new Blob([big.slice(-113)],{type:'image/png'}),
    track:new File(['錄音'],'demo.m4a',{type:'audio/mp4',lastModified:4321}),date:new Date(1000)};
  const {plain,metadata}=f.serialize(original);
  const encrypted=await f.crypt(plain,pw,()=>{},metadata);
  const unpacked=await f.crypt(encrypted,pw,()=>{});
  const stored=await f.journalMedia(unpacked,true);
  assert.equal(stored.image instanceof Blob,false);
  const restored=await f.journalMedia(structuredClone(stored),false);
  assert.deepEqual(restored.big,big.buffer);
  assert.deepEqual(new Uint8Array(await restored.image.arrayBuffer()),big.slice(-113));
  assert.equal(restored.image.type,'image/png');
  assert.equal(restored.track.name,'demo.m4a');
  assert.equal(restored.track.lastModified,4321);
  assert.equal(await restored.track.text(),'錄音');
  assert.equal(restored.date.getTime(),1000);
  await assert.rejects(f.crypt(encrypted,'wrong-password',()=>{}));
  await assert.rejects(f.crypt(encrypted.slice(0,-1),pw,()=>{}));
  const bytes=new Uint8Array(await encrypted.arrayBuffer());
  bytes[bytes.length-19]^=1;
  await assert.rejects(f.crypt(new Blob([bytes]),pw,()=>{}));
  await assert.rejects(fixture(other).crypt(encrypted,pw,()=>{}),e=>e.message.includes(other)&&!e.message.includes(phone));
});
test('credentials, ephemeral replies, foreign records and sibling databases are out of scope',async()=>{
  const f=fixture(),user=f.identity();
  for(const k of [app+'_player_social_v1',app+'_line_push_device_v1',app+':role-guest-v2',app+':role-friends:v2:player:other:chen',app+':x/text-windows-v1/123','seaside-kitchen-v1:'+other]){
    assert.ok(!f.localPath(k,user,true));
  }
  assert.ok(!f.localPath(app+'_player_api_v1',user,false));
  assert.ok(f.localPath(app+'_player_api_v1',user,true));
  assert.ok(!f.dbPath('shared-photos:other',user));
  assert.ok(!f.includeRow('accounts',['other:ig:v1:0','media','x'],{},user));
  assert.ok(!f.includeRow('saves','a',{roleOwnerKey:app+':role-friends:v2:player:other:chen'},user));
  assert.ok(!f.includeRow('posts','b',{roleOwner:'player:someone'},user));
  await assert.rejects(f.phoneBackup.restore({phone,backup:{summary:{phone}}}));
});
test('move guest chats and media to this device, without moving a login or using another player',()=>{
  const f=fixture(),owner='guest:writer';
  const data={phone,createdAt:Date.now(),version:1,user:{owner,guest:owner,secondary:false},includeSecrets:false,
    local:[[app+':role-friends:v2:'+owner+':monster::call-history/abc','[]']],session:[],
    dbs:[{name:app+'-line-history',version:1,stores:[{name:'chats',entries:[['monster',{id:'monster',messages:[{roleOwner:owner,content:'還記得嗎？'}]}]]}]}]};
  f.validate(data);
  const migrated=f.relocate(data,f.identity());
  assert.match(migrated.local[0][0],/guest:reader/);
  assert.deepEqual(migrated.dbs[0].stores[0].entries[0][1].messages,[{roleOwner:'guest:reader',content:'還記得嗎？'}]);
  const next=fixture(phone,'player:signed');
  next.validate(migrated);
  const asSigned=next.relocate(migrated,next.identity());
  assert.match(asSigned.local[0][0],/player:signed/);
  assert.equal(asSigned.dbs[0].stores[0].entries[0][1].messages[0].roleOwner,'player:signed');
  assert.throws(()=>f.validate({...data,dbs:[{name:app+'-push-route-v1',version:1,stores:[]}]}));
});
test('legacy ownership boundaries and mixed shared notes are retained',()=>{
  const f=fixture(),user=f.identity(),secondary={owner:'player:other',guest:null,secondary:true};
  const story=phone==='1128'?'main':'default';
  f.store.set('local-fixed-claims-v1/'+app+'/'+story+'/ashin',JSON.stringify([{source:null,owner:secondary.owner,until:10}]));
  const chat={id:'chen',messages:[{time:1},{time:11}]};
  const own=s=>f.visibleValue('chats',chat,s,app+'-line-history').messages;
  assert.deepEqual(own(user),[{time:11}]);
  assert.deepEqual(own(secondary),[{time:1,roleOwner:secondary.owner}]);
  const key=app+'-shared-journal-v1::story::'+story;
  const previous=JSON.stringify({v:1,folders:[{owner:user.owner,id:'own'},{owner:secondary.owner,id:'other'}]});
  const remaining=JSON.parse(f.localValue(key,null,user,previous));
  assert.deepEqual(remaining,{v:1,folders:[{owner:secondary.owner,id:'other'}]});
});


test('a four-digit password accepts leading zeroes and a shorter one cannot create a backup',async()=>{
  const f=fixture(),quiet=()=>{};
  const {plain,metadata}=f.serialize({message:'換機'});
  await assert.rejects(f.crypt(plain,'123',quiet,metadata),/至少需要 4 位/);
  const file=await f.crypt(plain,'0123',quiet,metadata);
  assert.deepEqual(await f.crypt(file,'0123',quiet),{message:'換機'});
  await assert.rejects(f.crypt(file,'0124',quiet),/密碼不正確/);
});

function fromAccount(extra={}){
  return {version:1,phone,createdAt:Date.now(),includeSecrets:false,
    user:{owner:'player:writer',guest:'guest:old',secondary:false},local:[],session:[],dbs:[],...extra};
}

const novelDB=app+'-novel-simulator-v1';
test('restoring v1 into v2 rebuilds distinct custom originals and keeps every source save and rollback copy',()=>{
  const f=fixture(),name='phone-v1/'+app+'/encore/'+novelDB;
  const scripts=[' 車站\r\n天亮 ','車站\n天亮','另一份原稿','內建','   ','過長'.repeat(30001)];
  const runs=scripts.map((script,i)=>[String(i),{id:String(i),book:i===3?'years':'',script,history:[{scene:'原文'+i}]}]);
  const shelf=runs.map(([id,{book}])=>[id,{id,book,title:' 舊車票 ',updated:10+Number(id)}]);
  const v1={name,version:1,stores:[{name:'runs',entries:runs},{name:'shelf',entries:shelf}]};
  const before=structuredClone(v1),archive=fromAccount({dbs:[v1]});
  f.validate(archive);
  const kind=f.dbPath(name,archive.user).k;
  assert.equal(kind,novelDB);
  assert.equal(f.restoredTables(kind,v1,1),v1.stores);
  assert.equal(f.restoredTables(app+'-phone-wallpapers',v1,2),v1.stores);
  assert.equal(f.restoredTables(kind,null,2),undefined);
  const tables=f.restoredTables(kind,v1,2);
  const entries=key=>tables.find(t=>t.name===key).entries;
  assert.deepEqual(v1,before);
  assert.deepEqual(entries('runs'),before.stores[0].entries);
  assert.deepEqual(entries('shelf').slice(0,shelf.length),before.stores[1].entries);
  const additions=new Map(entries('shelf').slice(shelf.length));
  assert.equal(additions.size,2);
  const texts=entries('originals').map(([id,row])=>{
    assert.match(id,/^original-/);
    assert.equal(row.id,id);
    const info=additions.get(id);
    assert.deepEqual(info,{id,kind:'original',title:row.title,size:row.script.length,updated:info.updated});
    return [row.title,row.script,info.updated];
  });
  assert.deepEqual(texts,[['舊車票','另一份原稿',12],['舊車票','車站\n天亮',11]]);
  // A v2 user can remove the original while retaining active playthroughs.
  const v2={name,version:2,stores:[...v1.stores,{name:'originals',entries:[]}]};
  assert.equal(f.restoredTables(kind,v2,2),v2.stores);
});
test('backup counts original manuscripts separately and moves the exact shelf, roles and chapter prose',()=>{
  const f=fixture(phone,'guest:next',true);
  const name=novelDB,author='player:writer',script='guest:old',roleSheet={synopsis:author};
  const run={id:'a',script,roleSheet,originalId:'b',draft:author,history:[{scene:author,action:script}]};
  const data=fromAccount({local:[[name+'-writing','{ "prompt": "guest:old" }']],dbs:[{name,version:2,stores:[
    {name:'runs',entries:[['a',run]]},
    {name:'shelf',entries:[['a',{id:'a',preview:author}],['b',{id:'b',kind:'original',title:script}]]},
    {name:'originals',entries:[['b',{id:'b',script,title:script,roleSheet}]]}
  ]}]});
  f.validate(data);
  const {counts}=f.summary(data);
  assert.equal(counts.劇本殺存檔,1);
  assert.equal(counts.劇本殺原稿,1);
  const moved=f.relocate(structuredClone(data),f.identity());
  assert.deepEqual(moved.dbs,data.dbs);
  assert.deepEqual(moved.local,data.local);
  assert.deepEqual(f.summary(moved),f.summary(data));
});

const meta=app+'_line_meta_v2'+(phone==='1206'?'::story::default':'');
const branch=phone==='1128'?'phone-v1/'+app+'/encore/':'';
const recall=branch+app+':role-friends:v2:player:reader:'+
  (phone==='1206'?'chen::story::encore':'monster')+'::call-history/recall-v1/dm/ashin';
test('LINE settings and recall stay in the v1 archive, isolated by account across stories',async()=>{
  const f=fixture(phone,'player:reader',true);
  f.mockDatabases();
  const partition='phone-v1/'+app+'/@account/player%3Areader/';
  const physical=new Map([[meta,'{}'],[recall.replace('reader','other'),'private']]);
  let ready,flushed=false;
  f.story.ready=new Promise(resolve=>{ready=resolve});
  f.story.flush=async()=>{await Promise.resolve();physical.set(recall,'{"facts":["海邊"]}');flushed=true};
  const pending=f.collect(false,()=>{},true);
  await Promise.resolve();
  assert.equal(flushed,false);
  f.story.physicalStorage=storage(physical);
  physical.set(partition+meta,JSON.stringify({memories:[
    {roleOwner:'player:reader',text:'週末去海邊'},{roleOwner:'player:other',text:'private'}
  ]}));
  ready();
  const snapshot=await pending;
  f.validate(snapshot);
  assert.equal(flushed,true);
  assert.deepEqual(snapshot.dbs,[]);
  assert.deepEqual(new Map(snapshot.local),new Map([
    [partition+meta,'{"memories":[{"roleOwner":"player:reader","text":"週末去海邊"}]}'],
    [recall,'{"facts":["海邊"]}']
  ]));
  f.story.flush=async()=>{throw Error('commit failed')};
  await assert.rejects(f.collect(false,()=>{},true),/commit failed/);
});

test('a native quota error waits for earlier LINE writes before rollback starts',async()=>{
  const f=fixture(phone,'player:reader'),physical=new Map();
  const otherKey=app+'_story_profiles_v1';
  f.story.physicalStorage={
    ...storage(physical),
    setItem(k,v){
      if(k===otherKey)throw new DOMException('native quota','QuotaExceededError');
      physical.set(k,v);
    }
  };
  let committed=false;
  f.story.flush=async()=>{await new Promise(resolve=>setImmediate(resolve));committed=true};
  const previous=fromAccount({user:f.identity()});
  const next={...previous,local:[[recall,'{}'],[otherKey,'{}']]};
  await assert.rejects(f.apply(next,previous,()=>{}),{name:'QuotaExceededError'});
  assert.equal(physical.get(recall),'{}');
  assert.equal(committed,true);
});

test('a failed LINE commit restores the pre-image and keeps the journal until rollback is durable',async()=>{
  const f=fixture(phone,'player:reader'),flag='phone-restore/'+phone;
  const before='{"avatar":"here","displayName":"本機","memories":[{"text":"原本"}]}';
  const physical=new Map([[meta,before],[recall,'{"old":true}']]);
  f.story.physicalStorage=storage(physical);
  const incoming=fromAccount({local:[[meta,'{"avatar":"away","memories":[{"text":"新"}]}']]});
  const data=f.relocate(incoming,f.identity());
  assert.equal(JSON.parse(data.local[0][1]).avatar,'here');
  let journal={stage:'ready',token:'test',data};
  f.store.set(flag,journal.token);
  f.mockDatabases(async(action,value)=>{
    if(action==='get')return structuredClone(journal);
    journal=action==='put'?structuredClone(value):null;
  });
  const elements={};
  f.doc.body={children:[],append(){}};
  f.doc.createElement=name=>elements[name]={style:{},append(){}};
  let commits=0;
  f.story.flush=async()=>{
    await Promise.resolve();
    if(++commits===2)throw Error('import failed');
    if(commits===3)throw Error('rollback failed');
  };
  await f.phoneBackup.resume();
  assert.equal(commits,3);
  assert.equal(elements.h2.textContent,'還原暫停');
  assert.equal(journal.stage,'applying');
  assert.equal(f.store.get(flag),'test');
  assert.equal(f.phoneBackup.restored(),false);
  // Simulate a reload seeing the interrupted import on disk.
  physical.clear();
  await f.phoneBackup.resume();
  assert.equal(commits,4);
  assert.equal(elements.h2.textContent,'已保留原本的資料');
  assert.equal(journal,null);
  assert.equal(f.store.has(flag),false);
  assert.equal(physical.get(meta),before);
  assert.equal(physical.get(recall),'{"old":true}');
  assert.equal(f.store.has(meta),false);
});
test('old signed backups can be opened offline without a LINE ID, and recovery is separate from file decryption',async()=>{
  const f=fixture(),api=f.phoneBackup;
  let attempts=0;
  api.bind(run=>run(),{
    verify:async(id,code)=>{
      attempts++;
      return {token:"synthetic",profile:{id:code==="valid"?"writer":"someone-else"}};
    },
    accept(){assert.fail("preview must not log in")}
  });
  const {plain,metadata}=f.serialize(fromAccount());
  const file=await f.crypt(plain,pw,()=>{},metadata);
  const before=[...f.store];
  const backup=await api.inspect({phone,password:pw,file});
  assert.equal(backup.lineOptional,true);
  assert.equal(backup.friendCode,"");
  assert.equal(attempts,0);
  await assert.rejects(api.restore({phone,backup,signIn:true}),/驗證/);
  await assert.rejects(api.authenticate({backup,friendCode:'test',recoveryCode:'invalid'}),/不同/);
  await api.authenticate({backup,friendCode:'test',recoveryCode:'valid'});
  assert.equal(attempts,2);
  assert.deepEqual([...f.store],before);
  api.cancel(backup);
  await assert.rejects(api.authenticate({backup,friendCode:'test',recoveryCode:'valid'}));
  const same=await fixture(phone,'player:writer').phoneBackup.inspect({phone,password:pw,file});
  assert.equal(same.lineOptional,false);
});
test('local-only restore merges earlier guest rooms, retags snapshots, and discards online drafts',()=>{
  const f=fixture(),guest=f.identity();
  const role=app+':role-friends:v2:',suffix=':monster::call-history';
  const ig=app+':ig:v1:'+(phone==='1206'?'default:':'')+'0';
  const base=app+'-date-v1'+(phone==='1206'?'::story::default':'');
  const live=base+':player:writer';
  const note=app+':phone-note:xyz';
  const draft=app+':story-line-drafts-v1';
  const roleKey=role+'player:writer'+suffix;
  const rows=[
    [roleKey,JSON.stringify({friends:{new:{id:'new'}}})],
    [role+'guest:old'+suffix,JSON.stringify({friends:{old:{id:'old'}}})],
    [note,JSON.stringify({text:'player:writer says hello'})],
    [live+':history-v1',JSON.stringify([{key:live,roleOwner:'player:writer'}])],
    [ig+':memory:monster:player:writer','[]']
  ];
  const save={id:'a',roleOwnerKey:roleKey,roleOwner:'player:writer',localStorageEntries:rows};
  const data=fromAccount({local:rows,session:[[draft,JSON.stringify({direct:{monster:'明天見'},social:{u:'private'},account:'writer'})]],
    dbs:[
      {name:app+'-story-saves-v1',version:1,stores:[{name:'saves',entries:[['a',save]]}]},
      {name:'phone-ig-v1',version:1,stores:[{name:'accounts',entries:[[[ig+':player:writer','media','photo'],{data:'pixel'}]]}]}
    ]});
  f.validate(data);
  const migrated=f.relocate(data,guest),entries=new Map(migrated.local);
  assert.deepEqual(Object.keys(JSON.parse(entries.get(role+guest.owner+suffix)).friends).sort(),['new','old']);
  assert.deepEqual(JSON.parse(entries.get(base+':history-v1')),[{key:base,roleOwner:guest.owner}]);
  assert.equal(entries.get(ig+':memory:monster'),'[]');
  assert.equal(JSON.parse(entries.get(note)).text,'player:writer says hello');
  assert.deepEqual(JSON.parse(migrated.session[0][1]),{direct:{monster:'明天見'},group:'',social:{}});
  const slot=migrated.dbs[0].stores[0].entries[0][1];
  assert.equal(slot.roleOwner,guest.owner);
  assert.equal(slot.roleOwnerKey,role+guest.owner+suffix);
  assert.ok(new Map(slot.localStorageEntries).has(base+':history-v1'));
  assert.deepEqual(migrated.dbs[1].stores[0].entries[0][0],[ig,'media','photo']);
});
test('a new offline partition cannot write credentials or steal the first account namespace',()=>{
  const f=fixture(phone,'guest:local',true);
  const scoped='phone-v1/'+app+'/@account/guest%3Alocal/';
  const key=app+'_line_meta_v2',data=fromAccount({local:[[key,'{}']]});
  f.validate(data);
  assert.equal(f.relocate(data,f.identity()).local[0][0],scoped+key);
  assert.throws(()=>f.validate(fromAccount({local:[[app+'_player_social_v1','{}']]})));
  assert.throws(()=>f.validate(fromAccount({local:[[app+':role-guest-v2/first-player','player:writer']]})));
});

test('a registered guest exports the linked phone, while restore only trusts the receiving device for routing',async()=>{
  const guest='guest:source',player='player:writer',linkKey=key+'/linked-players';
  const part=id=>'phone-v1/'+app+'/@account/'+encodeURIComponent(id)+'/';
  const room=id=>app+':role-friends:v2:'+id+':monster::call-history/room';
  const draft=app+':story-line-drafts-v1';
  const profile={id:'writer',friendCode:phone+'-ABCD1234'};
  const src=fixture(phone,player,true);
  src.story.linkedGuestFor=id=>id===player?guest:null;
  src.store.set(linkKey,JSON.stringify({[player]:guest,'player:other':'guest:private'}));
  src.store.set(app+'_player_social_v1',JSON.stringify({profile,token:'never-transfer'}));
  src.store.set(part(guest)+meta,JSON.stringify({displayName:'原玩家',memories:[
    {roleOwner:guest,text:'保留'},{roleOwner:player,text:'unrelated'}
  ]}));
  src.store.set(part(player)+meta,'unrelated');
  src.store.set(room(guest),'[{"content":"週末見"}]');
  src.store.set(room('guest:private'),'unrelated');
  src.win.sessionStorage.setItem(part(guest)+draft,JSON.stringify({account:'writer',social:{a:'social draft'}}));
  src.mockDatabases();
  src.phoneBackup.bind(run=>run());
  const {blob:file,summary}=await src.phoneBackup.create({phone,password:pw});
  assert.equal(summary.counts.自訂聊天室訊息,1);
  const source=await src.crypt(file,pw,()=>{});
  assert.deepEqual(source.user,{owner:guest,secondary:true,guest:null,lineOwner:player});
  assert.equal(source.friendCode,profile.friendCode);
  assert.doesNotMatch(JSON.stringify(source),/never-transfer|linked-players|unrelated|guest:private/);
  assert.throws(()=>src.validate({...source,local:[[part(guest)+linkKey,'{}']]}));
  assert.throws(()=>src.validate({...source,user:{...source.user,lineOwner:'guest:other'}}));
  const inspect=target=>target.phoneBackup.inspect({phone,password:pw,file});
  const same=await inspect(src);
  assert.equal(same.lineOptional,false);
  assert.equal(same.currentPlayer,true);
  assert.deepEqual(src.relocate(structuredClone(source),src.identity()),source);

  for(const mode of ['fresh','linked','skip']){
    const signIn=mode!=='skip',target=mode==='fresh'?fixture():fixture(phone,'player:other',true);
    const owner=mode==='fresh'?player:signIn?'guest:destination':'guest:local';
    const links={[player]:'guest:destination','player:other':'guest:local'};
    if(mode!=='fresh'){
      target.story.linkedGuestFor=id=>links[id];
      target.store.set(key+'/first-player','player:first');
      target.store.set(linkKey,JSON.stringify(links));
    }
    let journal,accepted=false;
    target.mockDatabases((action,item)=>{assert.equal(action,'put');journal=item});
    target.phoneBackup.bind(run=>run(),{
      verify:async(id,code)=>({profile:code==='correct'?profile:{id:'wrong'},token:'verified'}),
      accept:(who,token)=>{assert.equal(who.id,'writer');assert.equal(token,'verified');accepted=true}
    });
    const backup=await inspect(target);
    assert.equal(backup.lineOptional,true);
    assert.equal(backup.currentPlayer,mode!=='fresh');
    if(signIn){
      const verify=recoveryCode=>target.phoneBackup.authenticate({backup,friendCode:backup.friendCode,recoveryCode});
      await assert.rejects(verify('wrong'),/不同/);
      await verify('correct');
    }
    await target.phoneBackup.restore({phone,backup,signIn});
    assert.equal(accepted,signIn);
    const data=journal.data,prefix=mode==='fresh'?'':part(owner),local=new Map(data.local);
    assert.equal(data.user.owner,owner);
    assert.equal(local.get(room(owner)),'[{"content":"週末見"}]');
    const state=JSON.parse(local.get(prefix+meta));
    assert.equal(state.memories[0].roleOwner,owner);
    assert.equal(state.displayName,signIn?'原玩家':'');
    assert.deepEqual(JSON.parse(new Map(data.session).get(prefix+draft)).social,signIn?{a:'social draft'}:{});
    assert.equal(target.store.get(linkKey),mode==='fresh'?undefined:JSON.stringify(links));
  }
});

test('older signed backups map chats, IG, dates and story saves to the existing linked guest',()=>{
  const f=fixture(phone,'player:writer',true),guest='guest:destination';
  f.story.linkedGuestFor=id=>id==='player:writer'?guest:null;
  const prefix='phone-v1/'+app+'/@account/'+encodeURIComponent(guest)+'/';
  const ig=app+':ig:v1:'+(phone==='1206'?'default:':'')+'0';
  const date=app+'-date-v1'+(phone==='1206'?'::story::default':'');
  const who='player:writer',base=app+'-story-saves-v1';
  const data=fromAccount({local:[[ig+':'+who,'{}'],[date+':'+who,'{}']],dbs:[
    {name:app+'-line-history',version:1,stores:[{name:'chats',entries:[['chen',{id:'chen',messages:[{roleOwner:who}]}]]}]},
    {name:base,version:1,stores:[{name:'saves',entries:[['x',{id:'x',roleOwner:who}]]}]}
  ]});
  f.validate(data);
  const result=f.relocate(data,f.identity());
  assert.deepEqual(result.local,[[ig+':'+guest,'{}'],[date+':'+guest,'{}']]);
  assert.equal(result.dbs[0].stores[0].entries[0][1].messages[0].roleOwner,guest);
  assert.equal(result.dbs[1].name,prefix+base);
  assert.equal(result.dbs[1].stores[0].entries[0][1].roleOwner,guest);
  assert.equal(f.visibleValue('chats',{messages:[{roleOwner:who}]},result.user).messages.length,0);
});


test('back up the most recent draft without touching storage, including on a secondary phone',async()=>{
  const f=fixture(phone,'player:next',true),user=f.identity();
  const partition='phone-v1/'+app+'/@account/player%3Anext/';
  const noteKey=app+':phone-note:pending';
  const entry=JSON.stringify({text:'有修改',rows:[{runs:'player:next'}]});
  f.win.PhoneNotes={pendingForBackup:()=>[[noteKey,entry]]};
  const copy=new Map([[partition+noteKey,'older']]);
  f.addPendingNotes(copy,user);
  assert.deepEqual([...copy],[[partition+noteKey,entry]]);
  assert.equal(f.store.has(partition+noteKey),false);
  f.win.indexedDB.databases=async()=>[{name:'shared-photos:another-game'}];
  const branches=[['phone-v1/'+app+'/@account/player%3Anext/phone-v1/'+app+'/encore/'+noteKey,entry]];
  const names=await f.listDatabases(user,branches);
  assert.ok(names.has(partition+(phone==='1206'?'shared-photos:'+app+':encore':'phone-v1/'+app+'/encore/shared-photos:'+app)));
  assert.ok(!names.has('shared-photos:another-game'));
});

test('the encrypted preview and restored phone agree on private notes, shared threads, photos and reactions',async()=>{
  const f=fixture(),data=fromAccount(),target=f.identity(),story='encore';
  const branch='phone-v1/'+app+'/'+story+'/',prefix=branch+app+':phone-note:';
  const albumName=(phone==='1128'?branch:'')+'shared-photos:'+app+(phone==='1206'?':'+story:'');
  const key=(phone==='1128'?branch:'')+app+'-shared-journal-v1::story::'+story;
  const comments=[{id:'m',text:'謝謝',by:'user'},{id:'n',text:'早安',by:'ashin',replyTo:'m'}];
  const folder={id:'f',rev:1,name:'一起寫',members:[{id:'ashin'}],last:{},owner:data.user.guest,
    notes:[{text:'一起去海邊',checked:[1],comments,outbox:[]},{text:'player:writer'}]};
  const rawJournal=JSON.stringify({v:1,folders:[folder,{...folder,id:'foreign',owner:'player:another'}]});
  const note={id:'a',text:'早安',rows:[{runs:'player:writer'},{media:'shot'},{media:'shot'}],pinned:true};
  data.local=[
    [prefix+'a',JSON.stringify(note)],
    [prefix+'hidden',JSON.stringify({text:'',hidden:true})],
    [prefix+'gone',JSON.stringify({text:'留存',trash:Date.now()})],
    [branch+app+':phone-notes-settings',JSON.stringify({folders:[{id:'school',name:'學校'}]})],
    [key,f.localValue(f.localPath(key,data.user,false).key,rawJournal,data.user,null,key)]
  ];
  data.session=[[key+'/comment/f/1/n',JSON.stringify({text:'player:writer',replyTo:'m'})]];
  const pic={id:'phone:one',caption:'player:writer',notes:[{comment:null},{comment:'太好了'}]};
  const album={id:'phone:sea',album:{title:'夏天',owner:'self'},cast:[{id:'monster'}],photos:[pic]};
  const file={id:pic.id,thumb:'small',data:'full'};
  const bytes=Uint8Array.from([7,1,9]).buffer;
  data.dbs=[
    {name:prefix+'attachments',version:1,stores:[{name:'images',entries:[['shot',{bytes,type:'image/png'}]]}]},
    {name:albumName,version:1,stores:[{name:'albums',entries:[[album.id,album]]},{name:'images',entries:[[pic.id,file]]}]},
    {name:app+'-phone-wallpapers',version:2,stores:[{name:'wallpapers',entries:[]},{name:'photos',entries:[
      ['a',{id:'a',album:'shared',blob:new Blob(['old'])}],['b',{id:'b',album:'shared',deleted:true}]
    ]}]}
  ];
  f.validate(data);
  const {plain,metadata}=f.serialize(data),archive=await f.crypt(plain,'0001',()=>{},metadata);
  const {summary}=await f.phoneBackup.inspect({phone,password:'0001',file:archive});
  assert.deepEqual(summary.notes,{個人備忘錄:1,共享備忘錄:2,共享檔案夾:1,共享留言:2,共享草稿:1,備忘錄附件:1,自訂檔案夾:1,最近刪除:1});
  assert.deepEqual(summary.albums,{本機共享相簿:1,相簿內照片:1,相簿按讚:1,相簿留言:1,舊相簿照片:1});
  assert.equal(summary.missing,0);
  assert.equal(summary.missingThumbs,0);
  const restored=f.relocate(await f.crypt(archive,'0001',()=>{}),target);
  assert.deepEqual(f.summary(restored),summary);
  const items=new Map(restored.local);
  assert.deepEqual(JSON.parse(items.get(key)).folders,[{...folder,owner:target.owner}]);
  assert.deepEqual(JSON.parse(items.get(prefix+'a')),note);
  assert.deepEqual(restored.session,data.session);
  assert.deepEqual(restored.dbs.slice(0,2),data.dbs.slice(0,2));
  restored.dbs[1].stores[1].entries[0][1].thumb='';
  assert.equal(f.summary(restored).missingThumbs,1);
  restored.dbs[0].stores[0].entries=[];
  restored.dbs[1].stores[1].entries=[];
  assert.equal(f.summary(restored).missing,2);
  assert.deepEqual(f.summary(fromAccount()).notes,{個人備忘錄:0,共享備忘錄:0});
  assert.deepEqual(f.summary(fromAccount()).albums,{本機共享相簿:0,相簿內照片:0});
});

