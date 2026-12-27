// Portable local saves. No server upload. One independently authenticated
// AES-GCM chunk at a time so a movie never becomes a giant base64 string.
(()=>{
"use strict";
const phone=document.documentElement.dataset.phone;
const app=phone==="1128"?"1128hbd":"1206ashin";
const utf=new TextEncoder(),decode=new TextDecoder("utf-8",{fatal:true});
const chunk=1024*1024, headSize=48, tag="\0phone", signature="PHBK0001";
const tickets=new WeakMap();
class Notice extends Error{}
function check(yes,message="檔案不完整或格式不符，請重新選擇備份檔。"){if(!yes)throw new Notice(message)}
function explain(e){
  if(e instanceof Notice)return e;
  if(e?.name==="QuotaExceededError")return new Notice("儲存空間不足。請先釋出裝置空間，不要清除遊戲資料。");
  return new Notice("無法讀寫備份資料，請確認裝置空間與網站儲存權限後再試。");
}
function requirePhone(id){
  check(id===phone,"請在相同版本的遊戲中還原備份。");
  check(window.crypto?.subtle&&window.indexedDB,"此瀏覽器不支援安全備份，請使用新版 Safari 或 Chrome。");
}
async function derive(password,header){
  check(typeof password==="string"&&password.length>=4,"備份密碼至少需要 4 位，可使用純數字。");
  const key=await crypto.subtle.importKey("raw",utf.encode(password),"PBKDF2",false,["deriveKey"]);
  return crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",iterations:600000,salt:header.slice(12,28)},key,
    {name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
}
function algorithm(header,index){
  const iv=new Uint8Array(12);
  iv.set(header.subarray(28,36));new DataView(iv.buffer).setUint32(8,index);
  return {name:"AES-GCM",iv,additionalData:header};
}
const views=[Int8Array,Uint8Array,Uint8ClampedArray,Int16Array,Uint16Array,Int32Array,Uint32Array,Float32Array,Float64Array,DataView];
function serialize(data){
  const parts=[];
  let bytes=0;
  function pack(v,depth=0){
    check(depth<160,"有資料層級過深，無法安全備份。");
    if(typeof v==="undefined")return {[tag]:"undefined"};
    if(typeof v==="bigint")return {[tag]:"bigint",value:String(v)};
    if(typeof v==="number"&&!Number.isFinite(v))return {[tag]:"number",value:String(v)};
    if(!v||typeof v!=="object")return v;
    if(Array.isArray(v))return v.map(x=>pack(x,depth+1));
    if(v instanceof Date)return {[tag]:"date",value:v.getTime()};
    if(v instanceof Set||v instanceof Map)return {[tag]:v instanceof Set?"set":"map",value:pack(Array.from(v),depth+1)};
    if(v instanceof Blob||v instanceof ArrayBuffer||ArrayBuffer.isView(v)){
      const item={[tag]:"bytes",offset:bytes,size:v instanceof Blob?v.size:v.byteLength};
      bytes+=item.size;
      if(v instanceof Blob){
        item.type=v.type;
        if(v instanceof File){item.name=v.name;item.lastModified=v.lastModified}
      }else item.view=v.constructor.name;
      parts.push(v);
      return item;
    }
    check(Object.getPrototypeOf(v)===Object.prototype&&!(tag in v),"有無法移轉的資料型別，未建立不完整的備份。");
    return Object.fromEntries(Object.keys(v).map(k=>[k,pack(v[k],depth+1)]));
  }
  const metadata=utf.encode(JSON.stringify(pack(data)));
  check(metadata.length<0x100000000,"文字資料太大，無法儲存。");
  return {plain:new Blob([metadata,...parts]),metadata:metadata.length};
}
async function deserialize(plain,length){
  let data;
  try{data=JSON.parse(decode.decode(await plain.slice(0,length).arrayBuffer()))}catch{check(false)}
  let next=0;
  async function unpack(v,depth=0){
    check(depth<160);
    if(!v||typeof v!=="object")return v;
    switch(v[tag]){
      case "bytes":{
        check(v.offset===next&&Number.isSafeInteger(v.size)&&v.size>=0&&length+next+v.size<=plain.size);
        next+=v.size;
        const part=plain.slice(length+v.offset,length+next,v.type||"");
        if(v.view){
          const buffer=await part.arrayBuffer();
          if(v.view==="ArrayBuffer")return buffer;
          const View=views.find(c=>c.name===v.view);
          check(View);return new View(buffer);
        }
        // WebKit can forget a composite Blob slice's offset across an IDB
        // write followed by a page reload. Give every media item its own bytes.
        const bytes=await part.arrayBuffer();
        check(bytes.byteLength===v.size);
        return v.name===undefined?new Blob([bytes],{type:v.type}):new File([bytes],v.name,{type:v.type,lastModified:v.lastModified});
      }
      case "undefined":return undefined;
      case "date":return new Date(v.value);
      case "bigint":return BigInt(v.value);
      case "number":return Number(v.value);
      case "set":return new Set(await unpack(v.value,depth+1));
      case "map":return new Map(await unpack(v.value,depth+1));
      default:
        check(!(tag in v));
        for(const k of Object.keys(v)){
          check(k!=="__proto__");
          if(v[k]&&typeof v[k]==="object")v[k]=await unpack(v[k],depth+1);
        }
        return v;
    }
  }
  data=await unpack(data);
  check(length+next===plain.size);
  return data;
}
async function crypt(input,password,progress,meta){
  const write=meta!=null;
  check(input instanceof Blob&&input.size>0);
  const head=write?crypto.getRandomValues(new Uint8Array(headSize)):new Uint8Array(await input.slice(0,headSize).arrayBuffer());
  check(head.length===headSize);
  const info=new DataView(head.buffer);
  if(write){
    head.set(utf.encode(signature+phone));
    info.setFloat64(36,input.size);info.setUint32(44,meta);
  }else{
    check(decode.decode(head.subarray(0,8))===signature,"請選擇遊戲建立的 .phonebackup 備份檔。");
    const edition=decode.decode(head.subarray(8,12));
    check(["1128","1206"].includes(edition));
    check(edition===phone,"備份版本不符，請選擇 "+phone+" 的備份檔。");
  }
  const size=info.getFloat64(36), count=Math.ceil(size/chunk), length=info.getUint32(44);
  check(Number.isSafeInteger(size)&&size>=length&&length>0&&count<2**32);
  check(write||input.size===headSize+size+16*count);
  const key=await derive(password,head);
  const parts=write?[head]:[];
  let previous=-1;
  for(let i=0;i<count;i++){
    const from=write?i*chunk:headSize+i*(chunk+16);
    const bytes=await input.slice(from,from+chunk+(write?0:16)).arrayBuffer();
    try{
      const out=await crypto.subtle[write?"encrypt":"decrypt"](algorithm(head,i),key,bytes);
      parts.push(new Blob([out]));
    }catch(e){
      if(!write)throw new Notice("密碼不正確或檔案已損壞，未更動任何資料。");
      throw e;
    }
    const percent=Math.floor(100*(i+1)/count);
    if(previous!==percent){previous=percent;progress((write?"正在加密":"正在驗證")+" "+percent+"%")}
  }
  const result=new Blob(parts,{type:"application/octet-stream"});
  return write?result:deserialize(result,length);
}


// Browser storage is shared with other games on this origin. Neither a
// filename nor a list of object stores supplied by the archive grants access.
const marker="phone-v1/"+app+"/",guestKey=app+":role-guest-v2",login=app+"_player_social_v1",apiKey=app+"_player_api_v1";
const jobs=app+"_line_push_device_v1";
const ig="phone-ig-v1",draftKey=app+":story-line-drafts-v1";
const splitStory=new RegExp("^phone-v1/"+app+"/[\\w-]{1,80}/");
const apps=[phone+":phone-desktop:v1","phone-settings-"+phone+"-v1","phone-appearance-"+phone+"-v1",
  "voice-memos:"+phone+":library-v1","little-companion-v1-"+phone,"seabreeze-town-v1:"+phone,
  "seaside-kitchen-v1:"+phone,"seaside-kitchen-v1:/"+app+"/seaside-kitchen.html"];
const accountPrefix=s=>s.secondary?marker+"@account/"+encodeURIComponent(s.owner)+"/":"";
// A guest who registered in place keeps the guest's local addresses. The
// optional LINE identity is only for login and social data, never row access.
const lineOwner=s=>s.lineOwner??(s.owner.startsWith("player:")?s.owner:null);
const samePhone=(a,b)=>a.owner===b.owner&&a.secondary===b.secondary&&lineOwner(a)===lineOwner(b);
function deviceUser(owner,secondary){
  const linked=owner.startsWith("player:")&&StoryPhone.linkedGuestFor?.(owner);
  if(linked)return {owner:linked,secondary:true,guest:null,lineOwner:owner};
  const original=window.localStorage.getItem(guestKey+"/original");
  // The duplicate signup's signed-in phone and original guest have
  // separate saves. A guest export must not include the newer player rows.
  if(StoryPhone.duplicateGuest&&owner===StoryPhone.accountAtLaunch()&&original&&StoryPhone.localScope(owner)===original)
    return {owner:original,secondary:false,guest:original};
  return {owner,secondary,guest:!secondary&&original?.startsWith("guest:")?original:null};
}
function identity(){
  const here=StoryPhone.accountAtLaunch();
  check(here&&/^(guest|player):/.test(here),"找不到目前的玩家資料，請重新開啟遊戲。");
  const user=deviceUser(here,StoryPhone.secondary);
  check(!StoryPhone.localScope||StoryPhone.localScope(here)===user.owner||
    StoryPhone.primaryActive&&!user.secondary&&user.guest&&StoryPhone.localScope(here)===user.guest,"玩家已變更，請重新開啟備份。");
  return user;
}
function validateSource(source){
  check(source&&typeof source.secondary==="boolean"&&typeof source.owner==="string"&&/^(guest|player):[^\s/]{1,320}$/.test(source.owner));
  check(source.guest===null||!source.secondary&&typeof source.guest==="string"&&/^guest:[\w-]{1,120}$/.test(source.guest));
  if(source.owner.startsWith("guest:"))check(!source.guest||source.guest===source.owner);
  if(source.lineOwner!==undefined)check(source.secondary&&source.owner.startsWith("guest:")&&
    typeof source.lineOwner==="string"&&/^player:[^\s/]{1,320}$/.test(source.lineOwner));
}
// Only a profile verified by the normal in-game LINE service reaches here.
// Match the partition StoryPhone will select on the next cold launch.
function accountAfterLogin(profile){
  const owner="player:"+encodeURIComponent(String(profile.id).trim());
  const first=window.localStorage.getItem(guestKey+"/first-player");
  return deviceUser(owner,!!first&&first!==owner);
}
const own=(who,s)=>who==null?!s.secondary:who===s.owner||who===s.guest;
const accountIn=k=>k.match(/(?:^|:)((?:guest|player):[^:/]+)/)?.[1];
function game(k){
  return apps.includes(k)||k.startsWith("seabreeze-town-v1:"+phone+":chat:")||k.startsWith(phone+"-brand-app-");
}
function sharedName(k){
  return k.startsWith(app+":role-friends:v2:")||k.startsWith(app+":ig:v1:")||
    k.startsWith(app+"-date-v1")&&accountIn(k)||k.startsWith(app+"-shared-journal-v1::story::")||
    k.startsWith("local-date-claims-v1/")||k.startsWith("local-fixed-claims-v1/")||
    k.startsWith(app+"-novel-")||game(k)&&!k.startsWith(phone+"-brand-app-")&&
    /^(little-companion|seabreeze-town|seaside-kitchen)/.test(k);
}
function path(name,s){
  if(typeof name!=="string"||name.length>2048)return;
  const part=accountPrefix(s);
  const scoped=!!part&&name.startsWith(part);
  const bare=scoped?name.slice(part.length):name;
  if(bare.startsWith(marker+"@account/"))return;
  const key=bare.replace(splitStory,"");
  return {key,bare,scoped};
}
function localPath(name,s,secrets,session=false){
  const p=path(name,s);
  if(!p)return;
  const {key:k,scoped,bare}=p;
  if(bare.startsWith(marker+"@")){
    if(!session&&!scoped&&(bare===marker+"@owner"||/^@alias\/[\w-]{1,80}$/.test(bare.slice(marker.length))))return p;
    return;
  }
  if(!k.startsWith(app+"_")&&!k.startsWith(app+"-")&&!k.startsWith(app+":")&&!game(k)&&
    !k.startsWith("local-date-claims-v1/"+app+"-date-v1")&&!k.startsWith("local-fixed-claims-v1/"+app+"/"))return;
  if(k.startsWith(login)||k.startsWith(guestKey)||k.startsWith(app+"_creator_session")||k.startsWith(app+"_owner_test")||
     k.startsWith(apiKey)&&(!secrets||k!==apiKey)||k.startsWith(jobs)||k.includes("/text-windows-v1/")||
     k.startsWith(app+"-push-route")||k.includes("netease-session"))return;
  if(session&&k!==draftKey&&!k.startsWith(app+"-shared-journal-v1::story::"))return;
  if(s.secondary&&scoped===!!sharedName(k))return;
  if(k.startsWith(app+":role-friends:v2:")||k.startsWith(app+":ig:v1:")||k.startsWith(app+"-date-v1")){
    if(!own(accountIn(k),s))return;
  }
  return p;
}
const novelDB=app+"-novel-simulator-v1";
const schema=new Map([
  [app+"-line-history",[1,{chats:"id"}]],
  [app+"-line-calls",[1,{calls:"id"}]],
  [app+"-story-documents",[1,{documents:"id"}]],
  [app+"-line-voom",[1,{posts:"id"}]],
  [app+"-story-saves-v1",[1,{saves:"id"}]],
  [app+"-line-personas-v1",[1,{voices:"id"}]],
  [app+"-phone-wallpapers",[2,{wallpapers:null,photos:"id"}]],
  [app+":phone-note:attachments",[1,{images:null}]],
  [novelDB,[2,{runs:"id",shelf:"id",originals:"id"}]],
  [app+"-x-media-v1",[1,{shots:"id"}]],
  ["shared-photos:"+app,[1,{albums:"id",images:"id"}]],
  [ig,[1,{accounts:null}]]
]);
if(phone==="1128")schema.set(app+"-music-library-v1",[2,{library:null,auth:null}]);
function sharedDb(k){
  return k===ig||[app+"-line-history",app+"-line-calls",app+"-line-voom",app+"-x-media-v1",novelDB].includes(k);
}
function dbPath(name,s){
  const p=path(name,s);
  if(!p)return;
  const k=p.key.replace(/^(shared-photos:\w+):[\w-]{1,80}$/,"$1").replace(/^(\w+-line-voom)::[\w-]{1,80}$/,"$1");
  if(!schema.has(k)||k===ig&&name!==ig||s.secondary&&p.scoped===sharedDb(k))return;
  return {...p,k,spec:schema.get(k)};
}
function includeRow(store,id,value,s){
  if(store==="accounts"){
    const key=Array.isArray(id)?id[0]:id;
    if(typeof key!=="string"||!key.replace(splitStory,"").startsWith(app+":ig:v1:"))return false;
    return own(accountIn(key),s);
  }
  if(store==="shots"||store==="voices"||store==="chats"||store==="calls"){
    const owner=typeof id==="string"&&accountIn(id);
    if(owner&&!own(owner,s))return false;
  }
  if(store==="saves")return own(value.roleOwner??accountIn(String(value.roleOwnerKey||"")),s);
  if(store==="posts")return own(value.roleOwner,s);
  return true;
}
function readJSON(txt){try{return JSON.parse(txt)}catch{return null}}
// Earlier versions let a player claim a specific guest conversation up to
// a timestamp. Preserve those boundaries for both export and replacement.
function claimList(name,id){
  const parts=String(id||"").split("::");
  const room=parts[0]==="chen"?"ashin":parts[0]==="mayday-group"?"mayday":parts[0];
  if(!room)return [];
  const story=phone==="1128"?"main":parts[1]==="story"?parts[2]:"default";
  const prefix=name.match(splitStory)?.[0]||"";
  const key=prefix+"local-fixed-claims-v1/"+app+"/"+story+"/"+room;
  const records=readJSON(window.localStorage.getItem(key)||"[]");
  check(Array.isArray(records),"舊版聊天室的歸屬記錄無法讀取。");
  return records;
}
function rowOwner(row,claims){
  const owner=row?.roleOwner;
  if(owner?.startsWith("player:")||!claims.length||!(row?.time>0))return owner;
  return claims.find(c=>c.source===(owner??null)&&row.time<=c.until)?.owner??owner;
}
function shareField(store){return store==="chats"?"messages":store==="calls"?"records":""}
function visibleValue(store,value,s,dbName){
  if(store==="posts"&&Array.isArray(value.comments)){
    return {...value,comments:value.comments.filter(c=>c&&(c.roleOwner===undefined||own(c.roleOwner,s)))};
  }
  const field=shareField(store);
  if(!field||!Array.isArray(value?.[field]))return value;
  const claims=dbName?claimList(dbName,value.id):[];
  const rows=[];
  for(const row of value[field]){
    const owner=rowOwner(row,claims);
    if(own(owner,s))rows.push(owner===row?.roleOwner?row:{...row,roleOwner:owner});
  }
  return {...value,[field]:rows};
}
function journalDraftAllowed(key,local){
  const match=key.match(/^(.+-shared-journal-v1::story::[\w-]+)\/(?:draft|comment)\/([^/]+)\//);
  return match&&readJSON(local.get(match[1]))?.folders?.some(f=>f.id===match[2]);
}
// Folders in the shared journal and old fallback chats can contain entries
// from more than one local player. Only replace this player's entries.
function localValue(k,v,s,previous=null,name=k){
  const journal=k.startsWith(app+"-shared-journal-v1::story::");
  if(journal){
    if(k.includes("/"))return v;
    function subset(raw,keep){
      if(raw===null)return [];
      const state=readJSON(raw);
      check(state?.v===1&&Array.isArray(state.folders),"無法讀取共享備忘錄，原資料未變動。");
      return state.folders.map(f=>({...f,owner:f.owner??state.legacyGuest??undefined})).filter(f=>own(f.owner,s)===keep);
    }
    const folders=subset(v,true).concat(subset(previous,false));
    return folders.length||v!==null?JSON.stringify({v:1,folders}):null;
  }
  const claims=k.startsWith("local-fixed-claims-v1/");
  const dating=k.startsWith("local-date-claims-v1/");
  const line=k.startsWith(app+"_line_meta")||k.startsWith(app+"_line_state")||k.startsWith(app+"_line_group")||
    k.startsWith(app+"_line_call_history")||k.startsWith(app+"_mayday_group_history");
  const collection=k.startsWith(app+"_shared_playlist_v1")||k.startsWith(app+"_shared_timeline_v1");
  if(!collection&&!claims&&!dating&&!line)return v;
  const item=readJSON(v),old=readJSON(previous);
  function combine(a,b,owner){
    // Claim matches are already folded into the new archive. Only consult
    // the device claiming table while reading live data or retaining others.
    const result=Array.isArray(a)?a.filter(x=>own(owner(x,item),s)):[];
    if(Array.isArray(b))result.push(...b.filter(x=>!own(owner(x,old),s)));
    return result;
  }
  if(claims||Array.isArray(item)||Array.isArray(old)){
    const list=combine(item,old,x=>claims?x?.owner:x?.roleOwner);
    return !list.length&&v===null?null:JSON.stringify(list);
  }
  if(!(item||old)||typeof (item||old)!=="object")return v;
  const out=item||{};
  for(const prop of collection?["songs","events"]:dating?["records"]:["messages","memories","records"]){
    if(Array.isArray(item?.[prop])||Array.isArray(old?.[prop]))
      out[prop]=combine(item?.[prop],old?.[prop],x=>x?.roleOwner);
  }
  if(line&&(item?.chats||old?.chats)){
    const chats=out.chats||={};
    for(const id of new Set([...Object.keys(chats),...Object.keys(old?.chats||{})])){
      if(!Array.isArray(chats[id]?.messages)&&!Array.isArray(old?.chats?.[id]?.messages))continue;
      if(["__proto__","constructor","prototype"].includes(id))continue;
      const grants=claimList(name,id+(k.includes("::story::")?"::story::"+k.split("::story::")[1]:""));
      const source=chats[id]?.messages;
      const tagged=previous===null&&Array.isArray(source)?source.map(x=>({...x,roleOwner:rowOwner(x,grants)})):source;
      const rows=combine(tagged,old?.chats?.[id]?.messages,(x,root)=>root===old?rowOwner(x,grants):x?.roleOwner);
      if(rows.length||chats[id])chats[id]={...chats[id],messages:rows};
    }
  }
  if(v===null&&!Object.values(out).some(x=>Array.isArray(x)?x.length:x&&Object.keys(x).length))return null;
  return JSON.stringify(out);
}


// Keep archived keys in the v1 physical namespace. StoryPhone's view also
// contains large LINE records in IndexedDB, across ALL stories on this phone.
// localPath/localValue still decide which rows the signed-in player owns.
function physicalStore(){return StoryPhone.physicalStorage??window.localStorage}
function keys(storage){return Array.from({length:storage.length},(_,i)=>storage.key(i)).filter(k=>k!=null)}
function open(name,version,setup){
  return new Promise((resolve,reject)=>{
    const req=window.indexedDB.open(name,version);
    let blocked=false,missing=false;
    req.onblocked=()=>{blocked=true;reject(new Notice("資料庫使用中，請先關閉其他 "+phone+" 分頁再試。"))};
    req.onupgradeneeded=()=>{
      if(!setup||blocked){missing=true;req.transaction.abort();return}
      setup(req.result,req.transaction);
    };
    req.onerror=e=>{if(missing){e.preventDefault();resolve(null)}else reject(req.error)};
    req.onsuccess=()=>{
      const db=req.result;
      db.onversionchange=()=>db.close();
      if(blocked)db.close();else resolve(db);
    };
  });
}
function transact(db,names,mode,fn){
  return new Promise((ok,no)=>{
    const tx=db.transaction(names,mode);
    tx.oncomplete=()=>ok();
    tx.onabort=()=>no(tx.error||new Notice("資料未能完整寫入。"));
    try{fn(tx)}catch(err){tx.abort();no(err)}
  });
}
function storesFor(spec,version){
  return Object.entries(spec[1]).filter(([k])=>k!=="auth"&&(version>1||!["originals","photos"].includes(k)));
}
function assertDB(db,spec){
  check(db.version<=spec[0]&&db.version>=1,"資料庫版本較新，請更新遊戲後再試。");
  for(const name of db.objectStoreNames)check(Object.hasOwn(spec[1],name),"找到未支援的資料表，請先更新遊戲。");
  for(const [name,path] of storesFor(spec,db.version)){
    check(db.objectStoreNames.contains(name),"資料表不完整，請重新開啟遊戲。");
    const st=db.transaction(name).objectStore(name);
    check(st.keyPath===path&&!st.autoIncrement);
  }
}
async function readDatabase(name,s){
  const def=dbPath(name,s);
  if(!def)return;
  const db=await open(name);
  if(!db)return;
  try{
    assertDB(db,def.spec);
    const stores=storesFor(def.spec,db.version).map(([name])=>({name,entries:[]}));
    await transact(db,stores.map(t=>t.name),"readonly",tx=>{
      for(const t of stores){
        const req=tx.objectStore(t.name).openCursor();
        req.onsuccess=()=>{
          const row=req.result;
          if(!row)return;
          if(includeRow(t.name,row.key,row.value,s)){
            const record=visibleValue(t.name,row.value,s,name);
            t.entries.push([row.key,record]);
          }
          row.continue();
        };
      }
    });
    return {name,version:db.version,stores};
  }finally{db.close()}
}
// Fallback for older WebKit builds with no IDBFactory.databases(). Probing an
// absent database aborts its upgrade instead of creating an empty database.
async function listDatabases(s,local){
  const scope=accountPrefix(s),album="shared-photos:"+app;
  const prefixes=new Set(["",StoryPhone.prefix]),ids=new Set([phone==="1206"?"default":"main",StoryPhone.id]);
  const scan=id=>{if(/^[\w-]{1,80}$/.test(id||"")){ids.add(id);prefixes.add(marker+id+"/")}};
  for(const [k,v] of local){
    const bare=path(k,s)?.bare||"";
    if(splitStory.test(bare))scan(bare.split("/")[2]);
    if(bare===marker+"@owner"||bare.startsWith(marker+"@alias/")||bare.startsWith(app+"_active_story"))scan(v);
    if(bare===app+"_story_profiles_v1")for(const p of readJSON(v)?.profiles||[])scan(p.id);
  }
  if(window.indexedDB.databases){
    const list=await window.indexedDB.databases();
    const dbs=new Set(list.map(x=>x.name).filter(k=>dbPath(k,s)));
    // Probe each known local album even if WebKit omitted it from the list.
    if(phone==="1206")for(const id of ids)dbs.add(scope+album+":"+id);
    else for(const prefix of prefixes)dbs.add(scope+prefix+album);
    return dbs;
  }
  const saves=await readDatabase(accountPrefix(s)+app+"-story-saves-v1",s);
  for(const [,record] of saves?.stores[0]?.entries||[]){scan(record.id);scan(record.branchId);scan(record.branchOf)}
  const dbs=new Set();
  for(const prefix of prefixes)for(const k of schema.keys()){
    if(k===ig&&prefix)continue;
    dbs.add((sharedDb(k)?"":accountPrefix(s))+prefix+k);
  }
  if(phone==="1206")for(const id of ids){
    dbs.add(app+"-line-voom::"+id);dbs.add(accountPrefix(s)+"shared-photos:"+app+":"+id);
  }
  return dbs;
}
const notePrefix=app+":phone-note:",journalPrefix=app+"-shared-journal-v1::story::";
function addPendingNotes(lookup,user){
  // Notes uses the active StoryPhone. Overlay the draft on the export copy
  // only, without trying a second write to a full device.
  for(const [key,value] of window.PhoneNotes?.pendingForBackup?.()||[]){
    check(key.startsWith(notePrefix)&&typeof readJSON(value)?.text==="string","有一則備忘錄尚未儲存，請回到備忘錄確認。");
    lookup.set(accountPrefix(user)+StoryPhone.prefix+key,value);
  }
}
async function collect(includeSecrets,progress,exporting=false){
  await StoryPhone.ready;
  await StoryPhone.flush?.();
  const user=identity();
  function capture(store,session){
    const items=[];
    for(const name of keys(store)){
      const p=localPath(name,user,includeSecrets,session);
      if(!p)continue;
      const value=localValue(p.key,store.getItem(name),user,null,name);
      if(value!==null)items.push([name,value]);
    }
    return items;
  }
  const lookup=new Map(capture(physicalStore(),false));
  if(exporting)addPendingNotes(lookup,user);
  const local=[...lookup];
  const session=capture(window.sessionStorage,true).filter(([key])=>!key.includes("-shared-journal-v1::story::")||journalDraftAllowed(key,lookup));
  const names=await listDatabases(user,local);
  // Also probe the exact attachment database for any stored media reference.
  for(const [name,value] of local){
    const k=path(name,user).key;
    if(k.startsWith(notePrefix)&&value.includes('"media"'))
      names.add(name.slice(0,-k.length)+notePrefix+"attachments");
  }
  const dbs=[];
  for(const [i,name] of [...names].entries()){
    progress("正在整理資料 "+(i+1)+" / "+names.size);
    const db=await readDatabase(name,user);
    if(db)dbs.push(db);
  }
  check(samePhone(user,identity()),"玩家已變更，請重新建立備份。");
  return {version:1,phone,createdAt:Date.now(),includeSecrets,user,local,session,dbs};
}
function validate(data){
  check(data?.version===1&&data.phone===phone&&typeof data.includeSecrets==="boolean"&&Number.isFinite(new Date(data.createdAt).getTime()));
  const s=data.user;
  validateSource(s);
  for(const list of [data.local,data.session]){
    check(Array.isArray(list));
    const seen=new Set();
    for(const entry of list){
      check(Array.isArray(entry)&&entry.length===2);
      const [key,value]=entry;
      check(localPath(key,s,data.includeSecrets,list===data.session)&&typeof value==="string"&&!seen.has(key));seen.add(key);
    }
  }
  const lookup=new Map(data.local);
  for(const [key] of data.session)if(key.includes("-shared-journal-v1::story::"))check(journalDraftAllowed(key,lookup));
  check(Array.isArray(data.dbs)&&data.dbs.length<4096);
  const dbNames=new Set();
  for(const db of data.dbs){
    const def=dbPath(db.name,s);
    check(def&&!dbNames.has(db.name)&&Number.isInteger(db.version)&&db.version>=1&&db.version<=def.spec[0]);
    dbNames.add(db.name);
    const expected=new Map(storesFor(def.spec,db.version));
    check(Array.isArray(db.stores)&&db.stores.length===expected.size);
    for(const tab of db.stores){
      check(expected.has(tab.name)&&Array.isArray(tab.entries));
      const field=expected.get(tab.name);expected.delete(tab.name);
      let last;
      for(const item of tab.entries){
        check(Array.isArray(item)&&item.length===2);
        const [k,v]=item;
        check(includeRow(tab.name,k,v,s)&&window.indexedDB.cmp(k,k)===0&&(last===undefined||window.indexedDB.cmp(last,k)<0));
        if(field)check(v&&window.indexedDB.cmp(v[field],k)===0);
        last=k;
      }
    }
  }
}
function summary(data){
  const count={},notes={"個人備忘錄":0,"共享備忘錄":0},albums={"本機共享相簿":0,"相簿內照片":0};
  const bump=(group,k,n=1)=>{if(n)group[k]=(group[k]||0)+n};
  const add=(k,n)=>bump(count,k,n);
  const attachments=new Map(),pictures=new Set();
  let missing=0,missingThumbs=0;
  for(const db of data.dbs){
    const k=dbPath(db.name,data.user).k;
    if(k!==notePrefix+"attachments"&&k!=="shared-photos:"+app)continue;
    const rows=name=>db.stores.find(st=>st.name===name)?.entries||[];
    // A photo can appear in different stories. Resolve the reference in
    // its own physical database, never against an unrelated image store.
    const files=new Map(rows("images"));
    if(k===notePrefix+"attachments"){
      attachments.set(db.name,files);
      continue;
    }
    for(const [,record] of rows("albums")){
      albums["本機共享相簿"]++;
      for(const photo of record.photos||[]){
        const file=files.get(photo.id);
        if(file?.data){
          albums["相簿內照片"]++;
          if(!file.thumb)missingThumbs++;
        }else missing++;
        for(const item of photo.notes||[])bump(albums,item.comment===null?"相簿按讚":"相簿留言");
      }
    }
  }
  for(const [name,value] of data.local){
    const k=path(name,data.user).key;
    if(k.startsWith(notePrefix)){
      const note=readJSON(value);
      if(typeof note?.text!=="string"||note.hidden||note.dynamic)continue;
      bump(notes,note.trash?"最近刪除":"個人備忘錄");
      const db=name.slice(0,-k.length)+notePrefix+"attachments";
      if(Array.isArray(note.rows))for(const row of note.rows){
        if(!row?.media)continue;
        const ref=JSON.stringify([db,row.media]);
        if(pictures.has(ref))continue;
        pictures.add(ref);
        if(attachments.get(db)?.get(row.media)?.bytes)bump(notes,"備忘錄附件");
        else missing++;
      }
    }
    if(k===app+":phone-notes-settings")bump(notes,"自訂檔案夾",readJSON(value)?.folders?.length||0);
    if(k.startsWith(journalPrefix)&&!k.includes("/")){
      const state=readJSON(value);
      for(const folder of state?.folders||[]){
        if(!own(folder.owner??state.legacyGuest,data.user))continue;
        bump(notes,"共享檔案夾");
        bump(notes,"共享備忘錄",folder.notes?.length||0);
        for(const entry of folder.notes||[])bump(notes,"共享留言",entry.comments?.length||0);
      }
    }
    if(/^(seaside-kitchen|seabreeze-town|little-companion)/.test(k)&&!k.includes(":chat:"))add("遊戲存檔");
    if(k.startsWith(app+":role-friends:v2:")&&k.includes("::call-history/")){
      const room=readJSON(value);
      if(Array.isArray(room))add("自訂聊天室訊息",room.length);
    }
    if(k.startsWith(app+"_line_meta"))for(const chat of Object.values(readJSON(value)?.chats||{}))add("本機備用訊息",chat?.messages?.length||0);
  }
  for(const [name] of data.session)if(path(name,data.user).key.startsWith(journalPrefix))bump(notes,"共享草稿");
  for(const db of data.dbs)for(const store of db.stores){
    const rows=store.entries;
    switch(store.name){
      case "chats":for(const [,v] of rows)add("LINE 訊息",v.messages?.length||0);break;
      case "photos":{
        const active=rows.filter(([,r])=>!r.deleted);
        add("照片與影片",active.length);
        bump(albums,"舊相簿照片",active.filter(([,r])=>r.album==="shared"&&(r.data||r.blob)&&
          !r.ph?.deletedAt&&!r.ph?.hidden&&!r.type?.startsWith("video/")).length);
        break;
      }
      case "documents":add("故事文件",rows.length);break;
      case "saves":add("劇情存檔",rows.length);break;
      case "runs":add("劇本殺存檔",rows.length);break;
      case "originals":add("劇本殺原稿",rows.length);break;
    }
  }
  add("本機資料項目",data.local.length+data.session.length+data.dbs.reduce((n,db)=>n+db.stores.reduce((a,t)=>a+t.entries.length,0),0));
  return {phone,createdAt:data.createdAt,includeSecrets:data.includeSecrets,counts:count,notes,albums,missing,missingThumbs};
}


// Keep device credentials and local account bindings on the receiving phone.
// Re-home local data, including story save snapshots and compound media IDs.
function relocate(data,target){
  const source=data.user;
  const routes=key=>key===marker+"@owner"||key.startsWith(marker+"@alias/");
  const storage=physicalStore(),physical=keys(storage);
  if(target.secondary||physical.some(k=>k.startsWith(marker+"@account/"))){
    const wanted=new Map(data.local.filter(([key])=>routes(key)));
    const root=phone==="1128"?"main":"default";
    for(const key of new Set([...wanted.keys(),...physical.filter(routes)])){
      const fallback=key===marker+"@owner"?root:null;
      check((wanted.get(key)||fallback)===(storage.getItem(key)||fallback),
        "這台裝置已有其他帳號使用不同的故事設定。請使用未玩過本版本的瀏覽器，以免影響其他玩家。");
    }
  }
  // A skipped LINE login moves the local player to the active device scope.
  // Never change a social session, read a token from the file, or transplant
  // another account's player-to-player drafts.
  const moves=new Map([[source.owner,target.owner]]);
  if(source.guest&&source.guest!==source.owner)moves.set(source.guest,target.guest||target.owner);
  const refs=new Map();
  for(const [from,to] of moves){
    refs.set(from,to);
    refs.set(encodeURIComponent(from),encodeURIComponent(to));
  }
  const ownerToken=/(?:guest|player)(?::|%3A)[\w.%!~*'()-]+/g;
  const replaceIds=str=>str.replace(ownerToken,t=>refs.get(t)??t);
  const isGuest=s=>s.owner.startsWith("guest:")&&!s.secondary;
  const different=(lineOwner(source)||source.owner)!==(lineOwner(target)||target.owner);
  const signed=!!lineOwner(target);
  const dateBase=new RegExp("^"+app+"-date-v1(?:::story::[\\w-]+)?");
  const igBase=app+":ig:v1:";
  const roleBase=app+":role-friends:v2:";
  const pinsBase=app+":line-pins:";
  function active(name){
    const key=name.replace(splitStory,"");
    if(key.startsWith(pinsBase))return key.endsWith(":"+pinId(source));
    const id=accountIn(key);
    if(key.startsWith(igBase)||dateBase.test(key))return isGuest(source)?!id:id===source.owner;
    return id===source.owner;
  }
  function pinId(s){return s.owner.startsWith("player:")?decodeURIComponent(s.owner.slice(7)):"local"}
  function keyName(raw){
    const prefix=raw.match(splitStory)?.[0]||"",k=raw.slice(prefix.length);
    if(k.startsWith(igBase)){
      const base=k.replace(/:(?:guest|player):[^:/]+$/,"");
      const suffix=active(k)?(isGuest(target)?"":":"+target.owner):target.secondary?":"+target.owner:"";
      return prefix+base+suffix;
    }
    const base=k.match(dateBase)?.[0];
    if(base){
      const id=accountIn(k);
      const suffix=active(k)?(isGuest(target)?"":":"+target.owner):
        !id&&!isGuest(target)&&!target.secondary?"":":"+(target.guest||target.owner);
      return prefix+base+suffix+k.slice(base.length+(id?id.length+1:0));
    }
    if(k.startsWith(pinsBase)&&active(k))return prefix+k.slice(0,-pinId(source).length)+pinId(target);
    return replaceIds(raw);
  }
  // Map ownership metadata and physical storage references, without editing
  // the player's messages, note text, API settings or opaque media bytes.
  function visit(v,field=""){
    if(typeof v==="string"){
      if(["text","content","message","caption","title","body","name","displayName","description","prompt","reply"].includes(field))return v;
      if(refs.has(v))return refs.get(v);
      if(v.startsWith(app)||v.startsWith(marker))return keyName(v);
      return /(?:key|scope|owner|^id$|ref$)/i.test(field)?replaceIds(v):v;
    }
    if(Array.isArray(v))return v.map(x=>visit(x,field));
    if(v&&Object.getPrototypeOf(v)===Object.prototype)return Object.fromEntries(Object.entries(v).map(([k,val])=>[keyName(k),visit(val,k)]));
    return v;
  }
  const tagLegacy=target.secondary&&!source.secondary;
  function tag(rows,field="roleOwner"){
    if(Array.isArray(rows))for(const row of rows)if(row&&typeof row==="object")row[field]??=target.owner;
  }
  function localRecord(k,raw,name){
    if(k===apiKey||k===novelDB+"-writing"||k.startsWith(notePrefix)||k===app+":phone-notes-settings")return raw;
    if(k.startsWith(journalPrefix)){
      // Only the folder carries account ownership. Keep text, comment
      // threads, member IDs, checklist state and quoted drafts verbatim.
      if(k.includes("/"))return raw;
      const state=readJSON(raw);
      check(state?.v===1&&Array.isArray(state.folders),"無法讀取共享備忘錄。");
      for(const folder of state.folders){
        const owner=folder.owner??state.legacyGuest;
        check(own(owner,source),"共享檔案夾與備份帳號不符。");
        folder.owner=moves.get(owner)??target.owner;
      }
      delete state.legacyGuest;
      return JSON.stringify(state);
    }
    if(k===draftKey&&different){
      const draft=readJSON(raw);
      return JSON.stringify({direct:draft?.direct||{},group:draft?.group||"",social:{}});
    }
    const meta=k.startsWith(app+"_line_meta")||k.startsWith(app+"_line_state");
    if(!meta&&!tagLegacy&&!raw.includes("guest:")&&!raw.includes("player:")&&!raw.includes("guest%3A")&&!raw.includes("player%3A")&&!raw.includes(app+"-date-v1"))return raw;
    const decoded=readJSON(raw);
    if(!decoded||typeof decoded!=="object")return visit(raw);
    const value=visit(decoded);
    if(meta&&signed&&different){
      const current=readJSON(storage.getItem(name));
      value.avatar=current?.avatar||"";
      value.displayName=current?.displayName||"";
    }
    if(tagLegacy){
      if(meta||k.startsWith(app+"_line_")||k.startsWith(app+"_mayday_group_history")){
        tag(value);tag(value.messages);tag(value.memories);tag(value.records);
        for(const room of Object.values(value.chats||{}))tag(room?.messages);
      }
      if(k.startsWith(app+"_shared_playlist_v1"))tag(value.songs);
      if(k.startsWith(app+"_shared_timeline_v1"))tag(value.events);
    }
    return JSON.stringify(value);
  }
  function joined(older,current,id){
    const seen=new Set();
    return [...current,...older].filter(row=>{
      const k=row?.[id];
      if(!k)return true;
      if(seen.has(k))return false;
      seen.add(k);return true;
    });
  }
  // A first login may have inherited older guest rooms. On a guest-only
  // target these share one key, mirroring LINE's active-room precedence.
  function mergeLocal(k,earlier,later){
    const a=readJSON(earlier),b=readJSON(later);
    if(k.startsWith(roleBase)&&k.endsWith("::call-history")&&a&&b&&!b.skipOlderRooms)
      return JSON.stringify({...a,...b,friends:{...a.friends,...b.friends},groups:{...a.groups,...b.groups}});
    if(dateBase.test(k)&&k.endsWith(":history-v1")&&Array.isArray(a)&&Array.isArray(b))
      return JSON.stringify(joined(a,b,"archiveId"));
    if(dateBase.test(k)&&k.endsWith(":relationship-memory-v1")&&a&&b)return JSON.stringify({...a,...b});
    check(k.startsWith(roleBase)||dateBase.test(k)||k.startsWith(igBase)||k.startsWith(pinsBase)||earlier===later,
      "備份內有重複的資料，尚未更動本機內容。");
    return later;
  }
  function localEntries(list,logical=false){
    const results=new Map();
    const records=list.map(([key,raw])=>{
      const p=logical?{key,bare:key}:path(key,source);
      const bare=keyName(p.bare),k=bare.replace(splitStory,"");
      const prefix=logical||bare.startsWith(marker+"@")||sharedName(k)?"":accountPrefix(target);
      return {name:prefix+bare,k,raw,primary:active(p.bare)};
    });
    records.sort((a,b)=>Number(a.primary)-Number(b.primary));
    for(const {name,k,raw} of records){
      let value=localRecord(k,raw,name);
      if(results.has(name))value=mergeLocal(k,results.get(name),value);
      results.set(name,value);
    }
    return [...results];
  }
  data.local=localEntries(data.local);
  data.session=localEntries(data.session);
  for(const db of data.dbs){
    const p=dbPath(db.name,source);
    db.name=(sharedDb(p.k)?"":accountPrefix(target))+p.bare;
    // The shelf, originals and runs reference each other, never login IDs.
    // Even an exact account-shaped string may be part of the author's text.
    if(p.k===novelDB)continue;
    for(const tab of db.stores){
      const ig=tab.name==="accounts",rows=new Map();
      const primary=id=>active(Array.isArray(id)?id[0]:id);
      if(ig||tab.name==="voices"||tab.name==="shots")
        tab.entries.sort(([a],[b])=>Number(primary(b))-Number(primary(a)));
      for(const [id,value] of tab.entries){
        const key=Array.isArray(id)?id.map((x,i)=>i===0&&ig?keyName(x):x):typeof id==="string"?keyName(id):id;
        // These account-local stores move with the whole phone. Album
        // titles, captions, reactions and image bytes contain no login IDs.
        const entry=p.k==="shared-photos:"+app||p.k===notePrefix+"attachments"?value:visit(value);
        if(tab.name==="saves"&&Array.isArray(value.localStorageEntries))
          entry.localStorageEntries=localEntries(value.localStorageEntries,true);
        if(tagLegacy){
          if(tab.name==="saves"||tab.name==="posts")entry.roleOwner??=target.owner;
          const field=shareField(tab.name);
          if(field)tag(entry[field]);
        }
        const token=JSON.stringify(key);
        if(rows.has(token)){
          check(ig||tab.name==="shots"||tab.name==="voices");
          const current=rows.get(token)[1];
          if(ig&&!Array.isArray(key)&&current&&entry){
            for(const field of ["own","events"])if(Array.isArray(entry[field]))current[field]=joined(entry[field],current[field]||[],"id");
            for(const field of ["chats","comments"])if(entry[field])current[field]={...entry[field],...current[field]};
          }
        }else rows.set(token,[key,entry]);
      }
      tab.entries=[...rows.values()].sort(([a],[b])=>window.indexedDB.cmp(a,b));
    }
  }
  data.user=target;
  validate(data);
  return data;
}
function setupStores(db,spec){
  for(const [name,field] of Object.entries(spec[1])){
    if(db.objectStoreNames.contains(name)||db.version<2&&["originals","photos","auth"].includes(name))continue;
    const table=db.createObjectStore(name,field?{keyPath:field}:undefined);
    if(name==="originals")table.createIndex("byTitle","title");
  }
}
// A v1 restore into an existing v2 library skips the reader's upgrade event.
// Mirror its original collection in the same write as the runs and shelf.
// A v2 archive may intentionally omit deleted originals. Leave it untouched.
function restoredTables(kind,next,version){
  if(kind!==novelDB||next?.version!==1||version!==2)return next?.stores;
  const runs=next.stores.find(t=>t.name==="runs"),byId=new Map(runs.entries);
  const shelf=next.stores.find(t=>t.name==="shelf").entries.slice();
  const originals=[],seen=new Map();
  const queue=shelf.filter(([,row])=>!row.book).sort((a,b)=>a[1].updated-b[1].updated);
  for(const [id,row] of queue.reverse()){
    const run=byId.get(id);
    if(run?.book||typeof run?.script!=="string"||run.script.length>60000)continue;
    const script=run.script.trim().replace(/\r\n?/g,"\n");
    if(!script)continue;
    const title=String(row.title||"").trim().slice(0,80)||"未命名劇本";
    if(!seen.has(title))seen.set(title,new Set());
    if(seen.get(title).has(script))continue;
    seen.get(title).add(script);
    const original="original-"+crypto.randomUUID();
    originals.push([original,{id:original,title,script}]);
    shelf.push([original,{id:original,kind:"original",title,size:script.length,updated:row.updated||Date.now()}]);
  }
  return [runs,{name:"shelf",entries:shelf},{name:"originals",entries:originals}];
}
// One transaction per database. Avoid clearing shared databases or stores,
// even when restoring a backup with no entries in this particular store.
async function writeDatabase(name,next,previous,s){
  const databaseName=name;
  const {spec,k}=dbPath(name,s);
  const db=await open(name,Math.max(next?.version||1,previous?.version||1),db=>setupStores(db,spec));
  try{
    assertDB(db,spec);
    const tables=restoredTables(k,next,db.version);
    const names=storesFor(spec,db.version).map(([key])=>key);
    await transact(db,names,"readwrite",tx=>{
      for(const name of names){
        const st=tx.objectStore(name),field=shareField(name);
        const rows=new Map();
        for(const [id,value] of tables?.find(tab=>tab.name===name)?.entries||[]){
          const row=visibleValue(name,value,s);
          rows.set(JSON.stringify(id),[id,row]);
        }
        const req=st.openCursor();
        req.onsuccess=()=>{
          try{
            const cur=req.result;
            if(!cur){
              for(const [id,value] of rows.values()){
                if(st.keyPath===null)st.add(value,id);else st.add(value);
              }
              return;
            }
            const id=cur.key,old=cur.value;
            if(includeRow(name,id,old,s)){
              const grants=field?claimList(databaseName,id):[];
              const others=field&&Array.isArray(old?.[field])?old[field].filter(x=>!own(rowOwner(x,grants),s)):[];
              if(others.length){
                const key=JSON.stringify(id),row=rows.get(key)?.[1];
                cur.update({...row||old,[field]:[...others,...(row?.[field]||[])]});
                rows.delete(key);
              }else cur.delete();
            }
            cur.continue();
          }catch{tx.abort()}
        };
      }
    });
  }finally{db.close()}
}
function writeKeys(storage,next,previous,s){
  const entries=new Map(next);
  const changes=[];
  for(const key of new Set([...entries.keys(),...previous.map(([name])=>name)])){
    const {key:k}=path(key,s);
    const value=localValue(k,entries.get(key)??null,s,storage.getItem(key),key);
    if(value!==storage.getItem(key))changes.push([key,value]);
  }
  // Free the previous values before writing to avoid false quota errors.
  for(const [name] of changes)storage.removeItem(name);
  for(const [name,v] of changes)if(v!==null)storage.setItem(name,v);
}
async function apply(next,previous,progress){
  check(samePhone(next.user,identity())&&samePhone(previous.user,next.user));
  const source=new Map(next.dbs.map(db=>[db.name,db]));
  const before=new Map(previous.dbs.map(db=>[db.name,db]));
  const names=[...new Set([...source.keys(),...before.keys()])];
  for(const [i,name] of names.entries()){
    progress((i+1)+" / "+names.length);
    await writeDatabase(name,source.get(name),before.get(name),next.user);
  }
  check(samePhone(next.user,identity()));
  // A synchronous quota error can follow already queued writes. Wait even
  // then, before rollback, and never discard the journal on a failed flush.
  try{writeKeys(physicalStore(),next.local,previous.local,next.user)}
  finally{await StoryPhone.flush?.()}
  writeKeys(window.sessionStorage,next.session,previous.session,next.user);
}


const journalName="phone-transfer-"+phone,flag="phone-restore/"+phone;
const quiet=()=>{};
let bindGame, lineAccount, recovering=false;
try{recovering=!!window.localStorage.getItem(flag)}catch{}
// Never let two IndexedDB databases share a file-backed Blob. On WebKit,
// removing one database's entry may remove the other one's backing file.
// The temporary journal therefore owns bytes, not links to either library.
const mediaKey="\0phoneBackupMedia";
async function journalMedia(v,writing){
  if(!v||typeof v!=="object")return v;
  if(writing&&v instanceof Blob){
    const bytes=await v.arrayBuffer();
    check(bytes.byteLength===v.size,"無法完整讀取附件，已停止還原。");
    return {[mediaKey]:bytes,type:v.type,...(v instanceof File?{name:v.name,lastModified:v.lastModified}:{})};
  }
  if(v instanceof Set)return new Set(await journalMedia([...v],writing));
  if(v instanceof Map)return new Map(await journalMedia([...v],writing));
  if(!Array.isArray(v)&&Object.getPrototypeOf(v)!==Object.prototype)return v;
  if(Object.hasOwn(v,mediaKey)){
    check(!writing&&v[mediaKey] instanceof ArrayBuffer);
    return v.name===undefined?new Blob([v[mediaKey]],{type:v.type}):new File([v[mediaKey]],v.name,{type:v.type,lastModified:v.lastModified});
  }
  let copy=v;
  for(const k of Object.keys(v)){
    if(!v[k]||typeof v[k]!=="object")continue;
    const item=await journalMedia(v[k],writing);
    if(item!==v[k]){
      if(copy===v)copy=Array.isArray(v)?v.slice():{...v};
      copy[k]=item;
    }
  }
  return copy;
}

async function journal(action,value){
  if(action==="put")value=await journalMedia(value,true);
  const db=await open(journalName,1,db=>db.createObjectStore("journal"));
  try{
    let req;
    await transact(db,["journal"],action==="get"?"readonly":"readwrite",tx=>{
      const st=tx.objectStore("journal");
      req=action==="put"?st.put(value,"transfer"):st[action]("transfer");
    });
    return action==="get"?journalMedia(req.result,false):req.result;
  }finally{db.close()}
}
const tabKey=journalName+"-active";
function registerTab(){
  if(recovering||!navigator.locks)return;
  navigator.locks.request(tabKey,{mode:"shared"},()=>new Promise(done=>{
    window.addEventListener("pagehide",()=>done(),{once:true});
  })).catch(quiet);
}
registerTab();
window.addEventListener("pageshow",e=>{if(e.persisted)registerTab()});
function exclusive(fn){
  if(!navigator.locks)return fn();
  return navigator.locks.request(journalName,{ifAvailable:true},lock=>{
    check(lock,"正在處理另一份備份，請稍後再試。");
    return fn();
  });
}
async function singleTab(allow){
  if(!navigator.locks?.query)return;
  const {held}=await navigator.locks.query();
  check(held.filter(l=>l.name===tabKey).length<=allow,"請先關閉其他 "+phone+" 分頁，再試一次。");
}
async function guarded(fn){
  try{return await fn()}catch(e){throw explain(e)}
}
async function create({phone:id,password,includeSecrets=false,onProgress=quiet}){
  requirePhone(id);
  check(bindGame,"遊戲尚未準備好，請稍後再試。");
  return bindGame(()=>guarded(async()=>{
    check(!StoryPhone.previousActive||!includeSecrets,"已切回訪客手機，請關閉「包含模型 API 設定」再備份。");
    const data=await collect(includeSecrets===true,onProgress,true);
    validate(data);
    // Optional public ID for the login form. Never serialize a LINE session.
    const player=lineOwner(data.user);
    if(player){
      const profile=readJSON(window.localStorage.getItem(login))?.profile;
      if(profile?.friendCode&&"player:"+encodeURIComponent(profile.id)===player)
        data.friendCode=String(profile.friendCode);
    }
    const {plain,metadata}=serialize(data);
    const blob=await crypt(plain,password,onProgress,metadata);
    check(samePhone(identity(),data.user));
    const date=new Date(data.createdAt).toISOString().replace(/\D/g,"").slice(0,14);
    return {blob,filename:phone+"-"+date+".phonebackup",summary:summary(data)};
  }));
}
async function inspect({phone:id,file,password,onProgress=quiet}){
  return guarded(async()=>{
    requirePhone(id);
    const data=await crypt(file,password,onProgress);
    validate(data);
    const here=identity();
    const player=lineOwner(data.user);
    const lineOptional=!!player&&player!==lineOwner(here);
    const friendCode=typeof data.friendCode==="string"&&new RegExp("^"+phone+"-[A-Z0-9]{8}$").test(data.friendCode)?data.friendCode:"";
    const ticket=Object.freeze({summary:summary(data),lineOptional,friendCode,currentPlayer:!!lineOwner(here)});
    tickets.set(ticket,{data,here,session:null});
    return ticket;
  });
}
function pending(ticket){
  const state=tickets.get(ticket);
  check(state,"請先重新檢查備份檔。");
  check(samePhone(identity(),state.here),"玩家已變更，請重新開啟備份。");
  return state;
}
// The backup password unlocks local files only. A separate, explicit request
// can verify the original online account; its token stays in this ticket until
// confirmation. The offline route never calls this function.
async function authenticate({backup,friendCode,recoveryCode}){
  const state=pending(backup);
  check(backup.lineOptional&&lineAccount?.verify,"無法登入，仍可跳過並還原本機資料。");
  state.session=null;
  check(typeof friendCode==="string"&&friendCode.trim()&&typeof recoveryCode==="string"&&recoveryCode.trim(),
    "請輸入 LINE ID 和帳號恢復碼，也可以跳過。");
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),15000);
  let result;
  try{
    result=await lineAccount.verify(friendCode.trim(),recoveryCode.trim(),controller.signal);
  }catch(error){
    throw new Notice(error?.name==="Error"&&error.message?error.message:"無法連線至 LINE，請稍後再試或跳過。");
  }finally{clearTimeout(timer)}
  const id=String(result?.profile?.id??"").trim();
  check(id&&typeof result?.token==="string"&&result.token&&"player:"+encodeURIComponent(id)===lineOwner(state.data.user),
    "這個 LINE 帳號與備份不同。請改用原帳號或跳過登入。");
  pending(backup).session={profile:result.profile,token:result.token};
}
async function restore({phone:id,backup,signIn=false,onProgress=quiet}){
  requirePhone(id);
  const state=pending(backup);
  check(bindGame&&(!signIn||state.session&&lineAccount?.accept),"請先驗證 LINE 帳號，或跳過登入。");
  return bindGame(()=>guarded(()=>exclusive(async()=>{
    await singleTab(1);
    await StoryPhone.ready;
    await StoryPhone.flush?.();
    check(!window.localStorage.getItem(flag),"請重新開啟遊戲，完成先前的還原。");
    pending(backup);
    const target=signIn?accountAfterLogin(state.session.profile):state.here;
    check(!StoryPhone.previousActive||!state.data.includeSecrets,"請先切回註冊後的手機，再還原含 API 設定的備份。");
    const data=relocate(state.data,target);
    const token=crypto.randomUUID();
    onProgress("正在準備還原，請保持頁面開啟。");
    await journal("put",{stage:"ready",token,data});
    try{
      pending(backup);
      window.localStorage.setItem(flag,token);
      if(signIn)lineAccount.accept(state.session.profile,state.session.token);
    }catch(e){
      if(window.localStorage.getItem(flag)===token)window.localStorage.removeItem(flag);
      await journal("delete").catch(quiet);
      throw e;
    }
    tickets.delete(backup);
  })));
}
async function finish(){
  window.localStorage.removeItem(flag);
  await journal("delete").catch(quiet);
}
async function resume(){
  const panel=document.createElement("section"),title=document.createElement("h2"),text=document.createElement("p"),button=document.createElement("button");
  panel.style.cssText="position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:28px;background:Canvas;color:CanvasText;color-scheme:light dark;text-align:center;font:16px/1.5 system-ui";
  button.style.cssText="background:#007aff;color:white;border:none;border-radius:14px;font:600 17px system-ui;padding:13px 36px";
  title.textContent="正在還原 "+phone;
  text.textContent="正在檢查裝置資料，請保持此頁面開啟。";
  for(const child of document.body.children){child.inert=true;child.style.display="none"}
  panel.append(title,text);document.body.append(panel);
  function stop(heading,detail,retry=false){
    title.textContent=heading;text.textContent=detail;button.textContent=retry?"重試":"返回遊戲";
    button.onclick=()=>location.reload();panel.append(button);
  }
  try{
    await exclusive(async()=>{
      await singleTab(0);
      // Recovery runs before the game boots. Wait for the same physical
      // view on both the initial restore and an interrupted rollback.
      await StoryPhone.ready;
      const item=await journal("get");
      if(!item||item.token!==window.localStorage.getItem(flag)){
        await finish();
        return stop("未能還原","沒有找到待還原的備份，請重新選擇檔案。");
      }
      const {data}=item;
      try{
        check(samePhone(data.user,identity()),"目前玩家已變更，請回到原本的玩家帳號。");
        validate(data);
      }catch(e){
        if(item.stage!=="ready")throw e;
        await finish();
        return stop("未能還原",explain(e).message+" 原資料未變動。");
      }
      let old=item.old,reason="上次還原未完成。";
      if(item.stage==="ready"){
        try{
          old=await collect(data.includeSecrets,msg=>text.textContent=msg);
          validate(old);
          await journal("put",{...item,old,stage:"applying"});
        }catch(e){
          await finish();
          return stop("還原前檢查失敗",explain(e).message+" 原資料未變動。");
        }
        try{
          await apply(data,old,n=>text.textContent="正在寫入資料 "+n+"，請勿關閉頁面。");
          await finish();
          try{window.sessionStorage.setItem("phone-restored/"+phone,"1")}catch{}
          location.reload();
          return;
        }catch(e){
          reason=explain(e).message;
          // The old stores may no longer back the Blobs read before apply().
          // Use the journal's independent copies, just as after interruption.
          old=(await journal("get"))?.old;
        }
      }
      // A stopped tab also enters here on its next launch. Roll back from
      // the durable pre-image, never from a partially imported database.
      check(old&&item.token===window.localStorage.getItem(flag));
      validate(old);
      title.textContent="正在復原原本的資料";
      await apply(old,data,n=>text.textContent="正在復原 "+n+"，請勿關閉頁面。");
      await finish();
      stop("已保留原本的資料",reason+" 請確認裝置空間後再試一次。");
    });
  }catch(err){
    stop("還原暫停",explain(err).message+" 請勿清除網站資料。",true);
  }
}
window.PhoneBackup=Object.freeze({create,inspect,authenticate,restore,cancel:ticket=>tickets.delete(ticket),
  restored(){
    try{
      const key="phone-restored/"+phone,done=window.sessionStorage.getItem(key);
      if(done)window.sessionStorage.removeItem(key);
      return !!done;
    }catch{return false}
  },
  bind(fn,account){if(!bindGame){bindGame=fn;lineAccount=account}},recovering,resume});
})();
