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
