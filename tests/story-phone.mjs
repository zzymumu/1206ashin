import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const source=read('assets/story-phone.js'), html=read('index.html');
const game=html.match(/data-phone="(1128|1206)"/)[1];
const profile=game==='1206', app=profile?'1206ashin':'1128hbd';
const selection=app+(profile?'_active_story_v1':'_active_story_branch_v1');
const root=profile?'default':'main';
assert(html.indexOf('assets/story-phone.js')>0 && html.indexOf('assets/story-phone.js')<html.indexOf('assets/iphone.js'));
class Storage {
  data=new Map();
  getItem(k){return this.data.get(k)??null}
  setItem(k,v){if(k===this.fail)throw Error('quota');this.data.set(k,String(v))}
  removeItem(k){this.data.delete(k)}
  key(i){return [...this.data.keys()][i]??null}
  get length(){return this.data.size}
}
for(const owner of [root,'earlier-story']){
  const localStorage=new Storage(),sessionStorage=new Storage();
  if(owner!==root)localStorage.setItem(selection,owner);
  const profileKey=app+'_story_profiles_v1';
  if(profile)localStorage.setItem(profileKey,JSON.stringify({profiles:[root,'earlier-story','second','third'].map(id=>({id}))}));
  let reloads=0;
  function launch(){
    const window={localStorage,sessionStorage,indexedDB:{open:name=>({name})},addEventListener(){}};
    const context={window,document:{documentElement:{dataset:{phone:game}}},location:{reload(){reloads++}}};
    vm.runInNewContext(source,context);
    return window.StoryPhone;
  }
  const first=launch();
  assert.equal(first.id,owner);
  const key=app+':phone-note:test',photo=app+'-phone-wallpapers',auth=app+'_player_api_v1',login=app+'_player_social_v1';
  const catalog=app+'-story-saves-v1';
  first.localStorage.setItem(key,'old');
  first.localStorage.setItem(auth,'model + voice');
  first.localStorage.setItem(login,'player');
  first.sessionStorage.setItem('draft','old');
  assert.equal(first.indexedDB.open(photo).name,photo);
  assert.throws(()=>first.enter('../invalid'));
  localStorage.fail=selection;
  assert.throws(()=>first.enter('second'));
  assert.equal(reloads,0);
  assert.equal(launch().id,owner);
  localStorage.fail=null;
  first.enter('second','B',{backedUp:true});
  assert.equal(reloads,1);
  assert.throws(()=>first.enter('third'));
  const second=launch();
  assert.deepEqual({...second.resume()},{name:'B',backedUp:true});
  assert.equal(second.resume(),null);
  assert.equal(second.id,'second');
  assert.equal(second.localStorage.getItem(auth),'model + voice');
  assert.equal(second.localStorage.getItem(login),'player');
  assert.equal(second.localStorage.getItem(key),null);
  assert.equal(second.sessionStorage.getItem('draft'),null);
  assert(!second.localStorage.keys().includes(key));
  assert.equal(second.indexedDB.open(catalog).name,catalog);
  assert.notEqual(second.indexedDB.open(photo).name,photo);
  assert.equal(second.indexedDB.open(app+'-line-history').name,(profile?'':second.prefix)+app+'-line-history');
  second.localStorage.setItem(key,'new');
  second.localStorage.setItem(auth,'changed model + voice');
  first.localStorage.setItem('late','A only');
  assert.equal(second.localStorage.getItem('late'),null);
  assert.equal(second.localStorage.keys().filter(name=>name===key).length,1);
  assert(!second.localStorage.keys().some(name=>name.startsWith('phone-v1/')));
  if(profile){
    const base=app+'_line_meta_v2::story::';
    second.localStorage.setItem(base+'second','B');
    first.localStorage.setItem(base+owner,'A');
    assert(!second.localStorage.keys().includes(base+owner));
    assert.equal(localStorage.getItem(base+'second'),'B');
    assert.equal(second.indexedDB.open('shared-photos:'+app+':second').name,'shared-photos:'+app+':second');
  }
  second.enter(owner,'A');
  const back=launch();
  assert.deepEqual({...back.resume()},{name:'A',backedUp:false});
  assert.equal(back.localStorage.getItem(key),'old');
  assert.equal(back.localStorage.getItem('late'),'A only');
  assert.equal(back.localStorage.getItem(auth),'changed model + voice');
  assert.equal(back.sessionStorage.getItem('draft'),'old');
  assert.equal(back.indexedDB.open(photo).name,photo);
  assert.equal(back.forStory('second').localStorage.getItem(key),'new');
  back.enter('third');
  assert.equal(launch().localStorage.getItem(key),null);
}
console.log('Story phone isolation, existing owners, late writes and failed switches passed');

// New-story backups are independent of manual saves and the five rotating
// backups. A failed transaction must keep both the active story and its save.
const rows=new Map([['save-manual',{id:'save-manual',name:'keep',auto:false}]]);
let failWrite=false;
const api=vm.runInNewContext(
  html.slice(html.indexOf('  const bookBeforeNewPrefix='),html.indexOf('  async function bookWriteSlots('))+
  '({bookBackupBeforeNew,bookExpiredBackups})',{
    bookRequireIdle(){},
    async bookWriteSlots(records){
      if(failWrite)throw Object.assign(Error('full'),{name:'QuotaExceededError'});
      for(const record of records)rows.set(record.id,structuredClone(record));
    }
  });
const originalStory={id:root,name:'A'},other={id:'second',name:'B'};
const snapshot={id:'new-story',name:'new',historyRecords:[{id:'message'}]};
await api.bookBackupBeforeNew(snapshot,originalStory);
await api.bookBackupBeforeNew(snapshot,other);
const backups=()=>[...rows.values()].filter(r=>r.auto);
assert.equal(backups().length,2);
assert.deepEqual(backups().map(r=>r.branchId),[root,'second']);
assert(backups().every(r=>r.branch===false&&r.sourceStoryId===r.branchId&&r.name.includes(r.sourceStoryName)));
const rotating=Array.from({length:5},(_,i)=>({id:'save-'+i,auto:true}));
assert.deepEqual([...api.bookExpiredBackups([...rotating,...rows.values()])],['save-4']);
failWrite=true;
await assert.rejects(api.bookBackupBeforeNew({...snapshot,historyRecords:[]},originalStory),/空間不足/);
assert.equal(backups()[0].historyRecords.length,1);
failWrite=false;
await api.bookBackupBeforeNew({...snapshot,historyRecords:[]},originalStory);
assert.equal(backups().length,2);
assert.equal(backups()[0].historyRecords.length,0);
assert.equal(backups()[1].historyRecords.length,1);
assert.equal(rows.get('save-manual').name,'keep');
console.log('Pre-creation backups, retention and failed refresh passed');

// Same device, two players and two stories each. Old namespaces must be
// readable by the original account without anyone else's profile or saves.
{
  const raw=new Storage(),tab=new Storage(),login=app+"_player_social_v1";
  const guest=app+":role-guest-v2",profiles=app+"_story_profiles_v1";
  const keys=[app+"_line_meta_v2",app+"_line_wallet_v1",app+"_shared_playlist_v1",
    app+"_shared_timeline_v1",app+":phone-note:01",app+"-brand-app-shopee"];
  if(profile)keys.push(app+"_line_meta_v2::story::default",app+"_shared_timeline_v1::story::default");
  raw.setItem(guest+"/original","guest:old");
  raw.setItem(guest+"/first-player","player:a");
  const sign=id=>raw.setItem(login,JSON.stringify({token:"mock",profile:{id}}));
  function open(){
    const window={localStorage:raw,sessionStorage:tab,indexedDB:{open:name=>({name})},addEventListener(){}};
    vm.runInNewContext(source,{window,document:{documentElement:{dataset:{phone:game}}},location:{reload(){}}});
    return window.StoryPhone;
  }
  sign("a");
  const a=open();
  assert.ok(a.owns("guest:old"));
  assert.ok(!a.owns("player:b"));
  for(const k of keys)a.localStorage.setItem(k,"a-only");
  a.localStorage.setItem(profiles,JSON.stringify({profiles:[{id:"second"}]}));
  a.localStorage.setItem(app+"_player_api_v1","a-model");
  a.enter("second","A2");
  const a2=open();
  assert.equal(a2.id,"second");
  assert.equal(a2.localStorage.getItem(app+"_player_api_v1"),"a-model");
  a2.localStorage.setItem(keys[0],"a2-only");
  sign("b");
  assert.throws(()=>a2.assertCurrent(),/帳號/);
  const b=open();
  assert.equal(b.id,root);
  assert.ok(b.owns("player:b")&&!b.owns("guest:old")&&!b.owns("player:a"));
  assert.equal(b.localStorage.getItem(profiles),null);
  assert.equal(b.localStorage.getItem(app+"_player_api_v1"),null);
  for(const k of keys){
    assert.equal(b.localStorage.getItem(k),null);
    assert.ok(!b.localStorage.keys().includes(k));
    b.localStorage.setItem(k,"b-only");
  }
  for(const name of [app+"-story-saves-v1",app+"-story-documents",app+"-phone-wallpapers","shared-photos:"+app+":"+root])
    assert.notEqual(a.indexedDB.open(name).name,b.indexedDB.open(name).name);
  b.localStorage.setItem(profiles,JSON.stringify({profiles:[{id:"second"}]}));
  b.enter("second","B2");
  const b2=open();
  assert.equal(b2.id,"second");
  assert.equal(b2.localStorage.getItem(keys[0]),null);
  b2.localStorage.setItem(keys[0],"b2-only");
  sign("a");
  assert.equal(open().localStorage.getItem(keys[0]),"a2-only");
  open().enter(root);
  for(const k of keys)assert.equal(open().localStorage.getItem(k),"a-only");
  sign("b");
  assert.equal(open().localStorage.getItem(keys[0]),"b2-only");
  open().enter(root);
  for(const k of keys)assert.equal(open().localStorage.getItem(k),"b-only");
  raw.removeItem(login);
  raw.setItem(guest,"new-guest");
  const anonymous=open();
  assert.equal(anonymous.localStorage.getItem(keys[0]),null);
  assert.ok(!anonymous.owns("player:a")&&!anonymous.owns("player:b"));
}
console.log("Player changes, stale tabs, independent story catalogs, local data and media passed");

// An in-place registration must not change the physical phone. Include the
// legacy case where /original exists but the first-player marker is absent.
for(const prior of ["primary","secondary","missing-first"]){
  const raw=new Storage(),tab=new Storage(),login=app+"_player_social_v1",key=app+":role-guest-v2";
  const links=key+"/linked-players",guest="guest:current",player="player:registered";
  const next={token:"test",profile:{id:"registered"}},primary=prior==="primary";
  let reloads=0;
  function open(){
    const window={localStorage:raw,sessionStorage:tab,indexedDB:{open:name=>({name})},addEventListener(){}};
    vm.runInNewContext(source,{window,document:{documentElement:{dataset:{phone:game}}},location:{reload(){reloads++}}});
    return window.StoryPhone;
  }
  raw.setItem(key,"current");
  raw.setItem(key+"/original",primary?guest:"guest:original");
  if(prior==="secondary")raw.setItem(key+"/first-player","player:original");
  raw.setItem(links,JSON.stringify({"player:unrelated":"guest:other"}));
  const phone=open(),stale=open();
  phone.localStorage.setItem("test-setting","on");
  phone.forStory("another").localStorage.setItem("test-setting","also on");
  const photo=app+"-phone-wallpapers",db=phone.indexedDB.open(photo).name;
  const before=[...raw.data];
  if(!primary)assert.throws(()=>phone.bindGuest(next,false));
  for(const fail of [primary?key+"/first-player":links,...(primary?[key+"/primary-signup-v1"]:[]),login]){
    raw.fail=fail;
    assert.throws(()=>phone.bindGuest(next,true),/quota/);
    assert.deepEqual([...raw.data],before);
    assert.equal(phone.accountAtLaunch(),guest);
    assert.equal(phone.localStorage.getItem("test-setting"),"on");
  }
  raw.fail=null;
  phone.bindGuest(next,true);
  assert.equal(raw.getItem(key),null);
  assert.equal(raw.getItem(key+"/first-player"),primary?player:prior==="secondary"?"player:original":null);
  assert.equal(reloads,0);
  assert.throws(()=>stale.bindGuest({token:"other",profile:{id:"other"}},true),/帳號/);
  for(const active of [phone,open()]){
    assert.equal(active.accountAtLaunch(),player);
    assert.equal(active.localScope(player),guest);
    assert.equal(active.primaryActive,primary);
    assert.equal(active.linkedGuestFor("player:unrelated"),"guest:other");
    assert.equal(active.secondary,!primary);
    assert.ok(active.owns(guest)&&!active.owns("guest:original")&&!active.owns("guest:other"));
    assert.equal(active.localStorage.getItem("test-setting"),"on");
    assert.equal(active.forStory("another").localStorage.getItem("test-setting"),"also on");
    assert.equal(active.indexedDB.open(photo).name,db);
  }
  raw.setItem(login,JSON.stringify({token:"other",profile:{id:"unrelated"}}));
  assert.equal(open().localStorage.getItem("test-setting"),null);
  raw.setItem(login,JSON.stringify(next));
  assert.equal(open().localStorage.getItem("test-setting"),"on");
}
console.log("Guest registration, stale responses, storage rollback and linked phone isolation passed");

// An old empty selector may point to a different story than the one with
// the recovered data. Keep the device layout stable and honor a later choice.
if(profile){
  const raw=new Storage(),tab=new Storage(),key=app+":role-guest-v2";
  const route=key+"/previous-phone-v1",guest="guest:88888888-8888-4888-8888-888888888888";
  const first="player:p_"+"a".repeat(32),id="p_"+"b".repeat(32);
  raw.setItem(key+"/original",guest);
  raw.setItem(key+"/first-player",first);
  raw.setItem(app+"_player_social_v1",JSON.stringify({token:"test",profile:{id}}));
  raw.setItem(app+"_story_profiles_v1",JSON.stringify({profiles:[{id:root},{id:"trip"},{id:"other"}]}));
  raw.setItem(route,JSON.stringify({guest,player:"player:"+id,primary:true,duplicateOf:first,
    active:true,landing:{from:root,story:"trip"}}));
  raw.setItem("phone-v1/"+app+"/trip/example","old story");
  raw.setItem("example","first story");
  function launch(){
    const window={localStorage:raw,sessionStorage:tab,indexedDB:{open:name=>({name})},addEventListener(){}};
    vm.runInNewContext(source,{window,document:{documentElement:{dataset:{phone:game}}},location:{reload(){}}});
    return window.StoryPhone;
  }
  const restored=launch(),stale=launch();
  assert.equal(restored.id,"trip");
  assert.equal(restored.localStorage.getItem("example"),"old story");
  assert.equal(raw.getItem(selection),null);
  for(const fail of [route,selection]){
    raw.fail=fail;
    assert.throws(()=>restored.enter("other"));
    assert.equal(launch().id,"trip");
    restored.assertCurrent();
  }
  raw.fail=null;
  restored.enter(root);
  assert.throws(()=>stale.assertCurrent());
  assert.equal(launch().id,root);
  assert.equal(launch().localStorage.getItem("example"),"first story");
  assert.equal(JSON.parse(raw.getItem(route)).landing,undefined);
  launch().enter("trip");
  assert.equal(launch().localStorage.getItem("example"),"old story");
}
