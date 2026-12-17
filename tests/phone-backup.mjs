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
function fixture(edition=phone,owner='guest:reader',secondary=false){
  const store=new Map([[key+'/original','guest:reader']]);
  const localStorage={
    get length(){return store.size},key:i=>[...store.keys()][i],getItem:k=>store.get(k)??null,
    setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)
  };
  const win={addEventListener(){},crypto:webcrypto,localStorage,indexedDB:{cmp:(a,b)=>a<b?-1:a>b?1:0}};
  // Expose the private storage adapters only inside the test instance.
  const source=script.replace('window.PhoneBackup=Object.freeze','window.test={identity,serialize,crypt,localPath,dbPath,localValue,includeRow,visibleValue,journalMedia,relocate,validate};window.PhoneBackup=Object.freeze');
  Function('window','document','StoryPhone','navigator','crypto','File',source)(
    win,{documentElement:{dataset:{phone:edition}}},{accountAtLaunch:()=>owner,secondary},{},webcrypto,File
  );
  return {...win.test,store,phoneBackup:win.PhoneBackup};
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

