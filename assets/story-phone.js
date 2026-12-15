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
  const valid = id => typeof id === "string" && /^[\w-]{1,80}$/.test(id);
  const current = () => raw.getItem(selection) || root;
  const initial = current();
  let active = initial;
  if (!valid(active)) active = root;
  if (profiles && active !== root) {
    try {
      const saved = JSON.parse(raw.getItem(profileKey) || "{}");
      if (active.length>48 || !saved.profiles?.slice(0,20).some(item => item?.id === active)) active = root;
    } catch { active = root; }
  }
  // On the first transition, leave all previously unscoped storage in place.
  // The active story owns it. This also keeps large photos out of localStorage.
  const owner = raw.getItem(ownerKey) || active;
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
    function key(name) {
      if (shared.has(name)) return name;
      if (profiles && (name.includes("::story::") || name.startsWith(app+"_mayday_group_history::") ||
          name.startsWith(app+":ig:v1:"+id+":") ||
          (id === root && (existingDefaults.has(name) || name.includes("chen::call-history"))))) return name;
      return prefix + name;
    }
    function dbName(name) {
      if (name === app+"-story-saves-v1") return name;
      if (profiles && (nativeStoryDBs.has(name) || name.startsWith(app+"-line-voom::") ||
          name==="shared-photos:"+app+":"+id)) return name;
      return prefix + name;
    }
    function storage(store) {
      // Enumerate logical names only. Reverse scans used by the old save reader
      // must never visit a different phone or the internal routing keys.
      const keys = () => {
        const names = [];
        for (let i=0; i<store.length; i++) {
          const physical = store.key(i);
          if (physical == null || (physical.startsWith("phone-v1/") && (!prefix || !physical.startsWith(prefix)))) continue;
          const logical = prefix && physical.startsWith(prefix) ? physical.slice(prefix.length) : physical;
          if (key(logical) !== physical) continue;
          if (profiles && logical.includes("::story::") && logical.split("::story::")[1].split(/[:/]/)[0] !== id) continue;
          if (profiles && logical.startsWith(app+"_mayday_group_history::") && !logical.endsWith("::"+id)) continue;
          if (profiles && logical.startsWith(app+":ig:v1:") && !logical.startsWith(app+":ig:v1:"+id+":")) continue;
          names.push(logical);
        }
        return names;
      };
      let scan;
      function invalidate(){scan=null}
      return {
        getItem: name => store.getItem(key(name)),
        setItem(name,value){invalidate();store.setItem(key(name),value)},
        removeItem(name){invalidate();store.removeItem(key(name))},
        keys, invalidate, key: i => (scan ||= keys())[i] ?? null,
        get length(){return (scan ||= keys()).length}
      };
    }
    return {
      id, device, prefix, localStorage:storage(raw), sessionStorage:storage(tab),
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
          if(!leaving&&current()===initial){
            const store=db.transaction("routing","readwrite").objectStore("routing");
            store.put(profiles?active:here.device,"active");
            if(follow!==undefined && raw.getItem(followKey)===JSON.stringify(follow))store.put(follow,"follow");
          }
        }finally{db.close()}
      };
    }catch{}
  }
  let leaving = false;
  publishRoute();
  function assertCurrent() {
    if (leaving || current() !== initial) throw Error("故事已切換，請重新開啟遊戲");
  }
  function alias(target) {
    if (target !== active && valid(target)) raw.setItem(marker+"@alias/"+target, here.device || "original");
  }
  function enter(target, name, {backedUp=false}={}) {
    assertCurrent();
    if (!valid(target)) throw Error("找不到這條故事線");
    try {
      if (!raw.getItem(ownerKey)) raw.setItem(ownerKey,owner);
      raw.setItem(selection,target);
    } catch {
      throw Error("沒有足夠空間切換故事，原本的手機已保留");
    }
    leaving = true;
    try { tab.setItem(resumeKey,JSON.stringify({id:target, name, backedUp, time:Date.now()})); } catch {}
    // Dispose the entire JS context, including any running app and its timers.
    // The old page always writes to its own namespace, even while unloading.
    location.reload();
  }
  function resume() {
    try {
      const item=JSON.parse(tab.getItem(resumeKey)||"null");
      tab.removeItem(resumeKey);
      if (item?.id===active && Date.now()-item.time < 30000)
        return {name:item.name || "故事線",backedUp:item.backedUp===true};
    } catch {}
    return null;
  }
  window.addEventListener("storage",event=>{
    here.localStorage.invalidate();
    if (event.key === selection && !leaving && current() !== active) location.reload();
    // A storage event carries the physical name. Do not deliver an old
    // device's clock or journal updates to a different open phone.
    if (event.key && here.prefix && !shared.has(event.key) && !event.key.startsWith(here.prefix)
        && !event.key.endsWith("::story::"+active)) event.stopImmediatePropagation();
  });
  window.addEventListener("pageshow",event=>{
    if (event.persisted && current() !== active) location.reload();
  });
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
  return {...here, owner, forStory, assertCurrent, publishRoute, enter, resume, alias, withStore, shared:key=>shared.has(key),
    get leaving(){return leaving}};
})();
