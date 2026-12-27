// These page-local bindings are used by the simulator and its app scripts.
// The browser's Window, Storage and IDBFactory APIs are left intact.
const {localStorage, sessionStorage, indexedDB} = window.StoryPhone = (() => {
  "use strict";
  const profiles = document.documentElement.dataset.phone === "1206";
  const app = profiles ? "1206ashin" : "1128hbd";
  const selection = app + (profiles ? "_active_story_v1" : "_active_story_branch_v1");
  const profileKey = app + "_story_profiles_v1";
  const root = profiles ? "default" : "main";
  const marker = "phone-v1/" + app + "/";
  const ownerKey = marker + "@owner", resumeKey = marker + "@resume";
  // A browser can block device storage. Keep the rest of the UI usable, but
  // let writes fail visibly so a failed save can never advance the selector.
  function access(property) {
    try {return window[property]} catch {
      return {getItem:()=>null,length:0,setItem(){throw Error("請允許這個網站使用裝置儲存空間")},removeItem(){}};
    }
  }
  const raw=access("localStorage"), tab=access("sessionStorage"), factory=window.indexedDB;
  const archive=window.LineArchive?.create(app,raw,factory);
  const physicalStorage=archive?.storage||raw;
  const flush=()=>archive?.flush()||Promise.resolve();
  const valid = id => typeof id === "string" && /^[\w-]{1,80}$/.test(id);
  // Bind the page to one account for its entire lifetime. Original data stays
  // in place. Other accounts have independent settings, backups and media.
  const loginKey=app+"_player_social_v1", guestKey=app+":role-guest-v2";
  function account(){
    try {
      const session=JSON.parse(raw.getItem(loginKey)||"null");
      const id=String(session?.profile?.id??"").trim();
      if(typeof session?.token==="string"&&session.token&&id)return "player:"+encodeURIComponent(id);
    } catch {}
    const guest=raw.getItem(guestKey);
    return guest?"guest:"+guest:"";
  }
  const firstKey=guestKey+"/first-player",linksKey=guestKey+"/linked-players";
  const first=raw.getItem(firstKey), original=raw.getItem(guestKey+"/original");
  // A new social account can keep the *current* secondary guest's phone.
  // Local owner IDs stay stable, including in shared history rows, story
  // catalogs and media DB names. Never infer a link from a name or a date.
  function guestLinks(){
    const links=JSON.parse(raw.getItem(linksKey)||"{}");
    if(!links||typeof links!=="object"||Array.isArray(links))throw Error("無法讀取本機帳號設定");
    return links;
  }
  // The optional, reversible selector is local to this installation. Keep
  // both phones, including their live story selectors and databases, in place.
  const priorKey=guestKey+"/previous-phone-v1",primaryKey=guestKey+"/primary-signup-v1";
  function previousPhone(player){
    const value=raw.getItem(priorKey);
    if(!value)return null;
    let p;
    try{p=JSON.parse(value)}catch{return null}
    if(!p||p.player!==player||!player?.startsWith("player:")||typeof p.active!=="boolean"||
       typeof p.guest!=="string"||!/^guest:[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(p.guest)||
       p.guest==="guest:"+raw.getItem(guestKey))return null;
    if(p.duplicateOf&&(!p.primary||p.duplicateOf!==raw.getItem(firstKey)||p.duplicateOf===player||
       !/^player:p_[0-9a-f]{32}$/.test(p.duplicateOf)))return null;
    if(p.primary?(p.duplicateOf||player)!==raw.getItem(firstKey)||p.guest!==raw.getItem(guestKey+"/original"):
       p.guest===raw.getItem(guestKey+"/original"))return null;
    const links=guestLinks();
    return !links[player]&&!Object.values(links).includes(p.guest)?p:null;
  }
  function linkedGuestFor(player){
    const prior=previousPhone(player);
    if(prior?.active&&!prior.primary)return prior.guest;
    if(!player?.startsWith("player:")||player===raw.getItem(firstKey))return null;
    const links=guestLinks(),guest=links[player];
    if(typeof guest!=="string"||!/^guest:[\w-]{1,120}$/.test(guest)||guest===raw.getItem(guestKey+"/original"))return null;
    return Object.values(links).filter(x=>x===guest).length===1?guest:null;
  }
  const identity=account();
  let linked=linkedGuestFor(identity);
  const previous=previousPhone(identity);
  const duplicateGuest=!!(previous?.active&&previous.duplicateOf);
  const secondary=!duplicateGuest&&(!!linked||(first?first!==identity:!identity.startsWith("player:")&&!!original&&original!==identity));
  // Expired logins start a fresh guest phone, never the previous player's.
  if(secondary&&!identity){
    try{raw.setItem(guestKey,window.crypto.randomUUID())}catch{}
  }
  let bound=account();
  // The first guest already lives at the root. Keep their owner-qualified
  // memory, persona, relationship, IG and story keys there on registration.
  // Existing accounts retain their current keys unless explicitly resumed.
  function primaryGuest(player){
    if(!player?.startsWith("player:"))return null;
    const prior=previousPhone(player),guest=raw.getItem(guestKey+"/original");
    if(player!==raw.getItem(firstKey))return prior?.duplicateOf&&prior.active?guest:null;
    if(!guest?.startsWith("guest:"))return null;
    return (prior?.primary?prior.active:raw.getItem(primaryKey)===player)?guest:null;
  }
  let primary=primaryGuest(bound);
  const localScope=player=>player===bound?(linked||primary||player):player;
  const partition=secondary?marker+"@account/"+encodeURIComponent(localScope(bound)||"anonymous")+"/":"";
  const physicalSelection=partition+selection;
  const current = () => raw.getItem(physicalSelection) || root;
  function currentAccount(){
    if(bound!==account())return !bound&&!first&&account().startsWith("guest:");
    // A second tab can change phones without changing the social login.
    if(previous?.active&&previous.landing){
      const now=previousPhone(bound)?.landing;
      if(now?.story!==previous.landing.story||now?.from!==previous.landing.from)return false;
    }
    return !bound.startsWith("player:")||linkedGuestFor(bound)===linked&&primaryGuest(bound)===primary;
  }
  function bindGuest(session,registration){
    assertCurrent();
    const guest=accountAtLaunch(),id=String(session?.profile?.id??"").trim();
    const player="player:"+encodeURIComponent(id);
    const isOriginal=raw.getItem(guestKey+"/original")===guest;
    if(!id||!session.token||!/^guest:[\w-]{1,120}$/.test(guest)||guest!==account()||
       raw.getItem(firstKey)!==first||(secondary?isOriginal:!isOriginal))
      throw Error("帳號已切換，請重新開啟 LINE");
    const links=guestLinks();
    if(links[player]||Object.values(links).includes(guest)||player===first||secondary&&!registration)
      throw Error("無法連結目前的訪客，原有資料已保留");
    const key=secondary?linksKey:firstKey,old=raw.getItem(key);
    // Commit routing before the session. If storage is full, leave both the
    // original guest handle and all earlier account bindings untouched.
    raw.setItem(key,secondary?JSON.stringify({...links,[player]:guest}):player);
    const keepPrimary=!secondary&&registration,oldPrimary=raw.getItem(primaryKey);
    let wrotePrimary=false;
    try{
      if(keepPrimary){raw.setItem(primaryKey,player);wrotePrimary=true}
      raw.setItem(loginKey,JSON.stringify(session));
    }catch(error){
      if(wrotePrimary){
        if(oldPrimary===null)raw.removeItem(primaryKey);else raw.setItem(primaryKey,oldPrimary);
      }
      if(old===null)raw.removeItem(key);else raw.setItem(key,old);
      throw error;
    }
    bound=player;
    if(secondary)linked=guest;
    else if(keepPrimary)primary=guest;
    raw.removeItem(guestKey);
    publishRoute();
  }
  function owns(owner){
    return owner===undefined||!duplicateGuest&&owner===accountAtLaunch()||!!linked&&owner===linked||
      (!secondary&&owner===raw.getItem(guestKey+"/original")&&owner?.startsWith("guest:"));
  }
  function accountAtLaunch(){
    if(!bound&&account().startsWith("guest:"))bound=account();
    return bound;
  }
  const initial = current();
  // A recovered phone can have an empty current story. Open its saved
  // story without overwriting the guest's selector. A later manual switch wins.
  const landing=profiles&&previous?.active&&previous.landing;
  const redirected=landing?.from===initial&&valid(landing.story);
  let active = redirected ? landing.story : initial;
  if (!valid(active)) active = root;
  if (profiles && active !== root) {
    try {
      const saved = JSON.parse(raw.getItem(partition+profileKey) || "{}");
      if (active.length>48 || !saved.profiles?.slice(0,20).some(item => item?.id === active)) active = root;
    } catch { active = root; }
  }
  // On the first transition, leave all previously unscoped storage in place.
  // The active story owns it. This also keeps large photos out of localStorage.
  const originalStory = redirected && valid(initial) ? initial : active;
  const owner = raw.getItem(ownerKey) || (secondary ? root : originalStory);
  // Do not reassign an older unprefixed phone when a different player signs in.
  if(!secondary&&!raw.getItem(ownerKey)&&active!==root)try{raw.setItem(ownerKey,owner)}catch{}
  const followKey=app+"_line_push_device_v1_follow_v1";
  const shared = new Set([
    selection, profileKey, app + "_player_api_v1", app + "_player_social_v1",
    app + "_line_push_device_v1", followKey
  ]);
  const existingDefaults = new Set(["_line_meta_v2","_line_state_v1","_line_chat_v1","_shared_playlist_v1",
    "_shared_timeline_v1","_phone_recents_v1"].map(s => app+s));
  const nativeStoryDBs = new Set(["-line-history","-line-calls","-story-documents","-line-voom"].map(s=>app+s));
  function forStory(id) {
    if (!valid(id)) throw Error("故事線識別碼不正確");
    const alias = raw.getItem(marker+"@alias/"+id);
    const device = id === owner || alias === "original" ? "" : valid(alias) ? alias : id;
    const prefix = device ? marker + device + "/" : "";
    // Retain 1206's existing profile-aware records and the global story catalog.
    function legacyKey(name) {
      if (shared.has(name)) return name;
      if (profiles && (name.includes("::story::") || name.startsWith(app+"_mayday_group_history::") ||
          name.startsWith(app+":ig:v1:"+id+":") ||
          (id === root && (existingDefaults.has(name) || name.includes("chen::call-history"))))) return name;
      return prefix + name;
    }
    function legacyDb(name) {
      if (name === app+"-story-saves-v1") return name;
      if (profiles && (nativeStoryDBs.has(name) || name.startsWith(app+"-line-voom::") ||
          name==="shared-photos:"+app+":"+id)) return name;
      return prefix + name;
    }
    // These keys already contain the owner or store independently owned rows.
    // Keep their historical addresses so verified old records remain reachable.
    function keyed(name){
      return name.startsWith(app+":role-friends:v2:")||name.startsWith(app+":ig:v1:")||
        name.startsWith(app+"-date-v1")&&bound&&name.includes(":"+localScope(bound))||
        name.startsWith(app+"-shared-journal-v1::story::")||
        name.startsWith("local-date-claims-v1/")||name.startsWith("local-fixed-claims-v1/")||name.startsWith(app+"-novel-");
    }
    function key(name){
      // A manually resumed phone never lends an old API key to a new
      // account. Continue to use the signed-in player's own API settings.
      if(previous?.active&&name===app+"_player_api_v1"){
        const path=first===identity?"":marker+"@account/"+encodeURIComponent(identity)+"/";
        return path+name;
      }
      if(shared.has(name))return name===selection||name===profileKey||name===app+"_player_api_v1"?partition+name:name;
      return (keyed(name)?"":partition)+legacyKey(name);
    }
    function dbName(name){
      const rows=name===app+"-line-history"||name===app+"-line-calls"||
        name===app+"-line-voom"||name.startsWith(app+"-line-voom::")||
        name===app+"-x-media-v1"||name===app+"-novel-simulator-v1";
      return (rows?"":partition)+legacyDb(name);
    }
    function storage(store) {
      // Enumerate logical names only. Reverse scans used by the old save reader
      // must never visit a different phone or the internal routing keys.
      const keys = () => {
        const names = [];
        const all=store.keys?.();
        const count=all?.length??store.length;
        for (let i=0; i<count; i++) {
          const physical = all?all[i]:store.key(i);
          if (physical == null)continue;
          const path=partition&&physical.startsWith(partition)?physical.slice(partition.length):physical;
          if(path.startsWith("phone-v1/")&&(!prefix||!path.startsWith(prefix)))continue;
          const logical = prefix && path.startsWith(prefix) ? path.slice(prefix.length) : path;
          if (key(logical) !== physical) continue;
          if (profiles && logical.includes("::story::") && logical.split("::story::")[1].split(/[:/]/)[0] !== id) continue;
          if (profiles && logical.startsWith(app+"_mayday_group_history::") && !logical.endsWith("::"+id)) continue;
          if (profiles && logical.startsWith(app+":ig:v1:") && !logical.startsWith(app+":ig:v1:"+id+":")) continue;
          names.push(logical);
        }
        return names;
      };
      let scan,revision;
      function list(){if(!scan||revision!==store.revision){scan=keys();revision=store.revision}return scan}
      function invalidate(){scan=null}
      return {
        getItem: name => store.getItem(key(name)),
        setItem(name,value){invalidate();store.setItem(key(name),value)},
        removeItem(name){invalidate();store.removeItem(key(name))},
        keys, invalidate, flush, key: i => list()[i] ?? null,
        get length(){return list().length}
      };
    }
    return {
      id, device, prefix,
      legacyGet:name=>secondary?physicalStorage.getItem(legacyKey(name)):null,
      localStorage:storage(physicalStorage), sessionStorage:storage(tab),
      indexedDB:{
        open:(name,...args)=>factory.open(dbName(name),...args),
        deleteDatabase:name=>factory.deleteDatabase(dbName(name))
      }
    };
  }
  const here = forStory(active);
  // Service workers cannot see localStorage. Publish only the active route,
  // never a profile, message, login token or API credential.
  function publishRoute(follow) {
    if(!factory)return;
    try{
      const req=factory.open(app+"-push-route-v1",1);
      req.onupgradeneeded=()=>req.result.createObjectStore("routing");
      req.onsuccess=()=>{
        const db=req.result;
        try{
          if(!leaving&&current()===initial&&currentAccount()){
            const store=db.transaction("routing","readwrite").objectStore("routing");
            store.put(profiles?active:here.device,"active");
            const scope=localScope(accountAtLaunch());
            if(scope)store.put(scope,"player");
            if(follow===undefined){
              // A reminder already scheduled on the device must not follow
              // another account even when both are using the default story.
              const calendar=store.get("calendar");
              calendar.onsuccess=()=>{
                const state=calendar.result;
                if(state?.active&&!state.active.scope?.startsWith(app+":role-friends:v2:"+scope+":"))
                  store.put({...state,active:null},"calendar");
              };
              const old=store.get("follow");
              old.onsuccess=()=>{if(old.result&&old.result.owner!==scope)store.delete("follow")};
            }
            if(follow!==undefined && raw.getItem(followKey)===JSON.stringify(follow))store.put(follow,"follow");
          }
        }finally{db.close()}
      };
    }catch{}
  }
  let leaving = false;
  publishRoute();
  function assertCurrent() {
    if(!currentAccount())throw Error("帳號已切換，請重新開啟 LINE");
    if (leaving || current() !== initial) throw Error("故事已切換，請重新開啟遊戲");
  }
  async function rebuildMissingArchive(){
    // The account, story and backup state can change while the prompt is up.
    await archive.rebuildMissing(()=>{
      assertCurrent();
      if(raw.getItem("phone-restore/1206"))throw new DOMException("Restore pending","ConflictError");
    });
  }
  function alias(target) {
    if (target !== active && valid(target)) raw.setItem(marker+"@alias/"+target, here.device || "original");
  }
  function enter(target, name, {backedUp=false}={}) {
    assertCurrent();
    if (!valid(target)) throw Error("找不到這條故事線");
    try {
      if (!raw.getItem(ownerKey)) raw.setItem(ownerKey,owner);
      if(landing){
        const before=raw.getItem(priorKey),route=previousPhone(bound);
        delete route.landing;
        raw.setItem(priorKey,JSON.stringify(route));
        try{raw.setItem(physicalSelection,target)}
        catch(error){raw.setItem(priorKey,before);throw error}
      }else raw.setItem(physicalSelection,target);
    } catch {
      throw Error("沒有足夠空間切換故事，原本的手機已保留");
    }
    leaving = true;
    try { tab.setItem(partition+resumeKey,JSON.stringify({id:target, name, backedUp, time:Date.now()})); } catch {}
    // Dispose the entire JS context, including any running app and its timers.
    // The old page always writes to its own namespace, even while unloading.
    location.reload();
  }
  function resume() {
    try {
      const item=JSON.parse(tab.getItem(partition+resumeKey)||"null");
      tab.removeItem(partition+resumeKey);
      if (item?.id===active && Date.now()-item.time < 30000)
        return {name:item.name || "故事線",backedUp:item.backedUp===true};
    } catch {}
    return null;
  }
  window.addEventListener("storage",event=>{
    here.localStorage.invalidate();
    if (!leaving&&(!currentAccount()||event.key===physicalSelection&&current()!==initial)) {
      event.stopImmediatePropagation();
      return changeAccount();
    }
    // A storage event carries the physical name. Do not deliver an old
    // device's clock or journal updates to a different open phone.
    if(event.key&&partition&&!event.key.startsWith(partition)&&!shared.has(event.key)&&!event.key.includes("-shared-journal-v1::story::")){
      event.stopImmediatePropagation();
      return;
    }
    if (event.key && here.prefix && !shared.has(event.key) && !event.key.startsWith(partition+here.prefix)
        && !event.key.endsWith("::story::"+active)) event.stopImmediatePropagation();
  });
  window.addEventListener("pageshow",event=>{
    if (event.persisted && (!currentAccount()||current()!==initial))changeAccount();
  });
  function changeAccount(){
    leaving=true;
    if(document.body)document.body.replaceChildren();
    location.reload();
  }
  // Explicit loads can target a different phone. Never point live app handles at
  // the destination while the previous page can still finish asynchronous work.
  async function withStore(phone, name, store, task) {
    const photos=store==="photos";
    const db=await new Promise((resolve,reject)=>{
      const req=phone.indexedDB.open(name,photos?2:1);
      req.onupgradeneeded=()=>{
        const db=req.result;
        if (photos && !db.objectStoreNames.contains("wallpapers")) db.createObjectStore("wallpapers");
        if (!db.objectStoreNames.contains(store)) db.createObjectStore(store,{keyPath:"id"});
      };
      req.onerror=()=>reject(req.error);
      req.onblocked=()=>reject(Error("這支手機還在使用中，請先關閉其他分頁"));
      req.onsuccess=()=>resolve(req.result);
    });
    try {return await task(db)} finally {db.close()}
  }
  return {...here, physicalStorage, duplicateGuest, previousActive:!!previous?.active, get primaryActive(){return !!primary}, rebuildMissingArchive, ready:archive?.ready, flush, get archiveWarning(){return archive?.warning}, owner, secondary, owns, accountAtLaunch, bindGuest, linkedGuestFor, localScope, changeAccount, forStory, assertCurrent, publishRoute, enter, resume, alias, withStore, shared:key=>shared.has(key),
    get leaving(){return leaving}};
})();
