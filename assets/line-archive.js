// LINE's synchronous readers run after ready. Records use the complete physical
// StoryPhone key, including any device, account, story, channel and room.
window.LineArchive = (() => {
  "use strict";
  function create(app, raw, factory) {
    const dbName=app+"-line-archive-v1", marker="phone-v1/"+app+"/";
    const migrated=marker+"@line-archive";
    function managed(name){
      if(typeof name!=="string")return false;
      if(name.startsWith(marker+"@account/"))name=name.slice((marker+"@account/").length).replace(/^[^/]+\//,"");
      if(name.startsWith(marker))name=name.slice(marker.length).replace(/^[\w-]+\//,"");
      if(name.startsWith(app+"_line_meta_v2"))return /^(?:::story::[\w-]{1,80})?$/.test(name.slice((app+"_line_meta_v2").length));
      // Leave login data, route selectors, push state, reply locks and
      // ownership claims in synchronous, shared storage.
      return name.startsWith(app+":role-friends:v2:")&&!name.endsWith("/line-affection-v1")&&
        /::call-history\/(?:recall-v1\/(?:dm|band|role)\/[^/]+|[\w-]{1,64})$/.test(name);
    }
    const committed=new Map(),pending=new Map(),legacy=new Map(),preserved=new Map();
    let readPreserved=false;
    let db,active=false,writing=null,failure=null,scan=null,revision=0;
    function reason(error) {
      if(error?.name==="QuotaExceededError")return "裝置儲存空間不足，請先備份並釋出空間，請勿清除網站資料。";
      if(error?.name==="ConflictError")return "另一個分頁已更新 LINE，請重新開啟後再試。";
      return "無法儲存 LINE 資料，請保留網站資料並重新開啟後再試。";
    }
    function warn(message){
      window.dispatchEvent(new CustomEvent("linearchiveerror",{detail:message}));
    }
    function conflict(){return new DOMException("Stored LINE data changed","ConflictError")}
    function recordError(){return new DOMException("Invalid LINE archive record","ArchiveRecordError")}
    // Only trust a readable, committed copy on a split between releases.
    // Never merge transcripts or revive facts from before a story reset.
    function readable(key,value){
      try{
        const data=JSON.parse(value);
        if(key.includes("::call-history/recall-v1/"))return data?.v===1&&Array.isArray(data.packs);
        if(key.includes("::call-history/"))return Array.isArray(data);
        return !!data&&typeof data==="object"&&!Array.isArray(data)&&
          (Array.isArray(data.memories)||!!data.chats&&typeof data.chats==="object"||
           !!data.storySettings&&typeof data.storySettings==="object");
      }catch{return false}
    }
    let missingMarker=null;
    function connect(authorizeCreation){
      return new Promise((resolve,reject)=>{
        let expired=false,blocked=false,failed;
        const req=factory.open(dbName,1);
        function stop(error){expired=true;clearTimeout(timer);reject(error)}
        const timer=setTimeout(()=>stop(new DOMException("Opening LINE archive",blocked?"BlockedError":"TimeoutError")),10000);
        // A blocked request can still succeed when the other page closes.
        req.onblocked=()=>{blocked=true};
        req.onerror=()=>stop(failed||req.error||new DOMException("Opening LINE archive","UnknownError"));
        req.onupgradeneeded=event=>{
          if(expired){req.transaction.abort();return}
          try{
            // A previously migrated phone must not silently create a blank
            // archive when the browser fails to find its original database.
            const stamp=raw.getItem(migrated);
            if(authorizeCreation){
              // Only this upgrade transaction can establish that the archive
              // is still absent. Never delete a database or lift the marker.
              if(event.oldVersion!==0||!stamp||stamp!==missingMarker)throw conflict();
              authorizeCreation();
            }else if(stamp){
              if(event.oldVersion===0)missingMarker=stamp;
              throw new DOMException("Missing LINE archive","ArchiveMissingError");
            }
            req.result.createObjectStore("records");
          }catch(error){failed=error;req.transaction.abort()}
        };
        req.onsuccess=()=>{
          clearTimeout(timer);
          if(expired){req.result.close();return}
          const handle=req.result;
          handle.onversionchange=()=>handle.close();
          resolve(handle);
        };
      });
    }
    async function rebuildMissing(assertCurrent){
      // A failed session remains read-only. Boot again through the usual
      // validation and migration path, including if an old DB reappeared.
      if(!missingMarker||active||typeof assertCurrent!=="function")throw conflict();
      assertCurrent();
      const handle=await connect(assertCurrent);
      try{
        if(!handle.objectStoreNames.contains("records"))throw recordError();
        missingMarker=null;
      }finally{handle.close()}
    }
    function load(){
      return new Promise((ok,no)=>{
        const tx=db.transaction("records","readonly");
        let failed,timer,expired=false;
        const req=tx.objectStore("records").openCursor();
        // Bound inactivity rather than the total time for a large saved game.
        function watch(){
          clearTimeout(timer);
          timer=setTimeout(()=>{
            expired=true;
            try{tx.abort()}catch{}
            no(new DOMException("Reading LINE archive","TimeoutError"));
          },15000);
        }
        watch();
        req.onsuccess=()=>{
          if(expired)return;
          const c=req.result;
          if(!c)return;
          try{
            if(!managed(c.key)||typeof c.value!=="string")throw recordError();
            committed.set(c.key,c.value);
            watch();
            c.continue();
          }catch(error){failed=error;tx.abort()}
        };
        tx.oncomplete=()=>{clearTimeout(timer);ok()};
        tx.onabort=()=>{
          clearTimeout(timer);
          no(failed||tx.error||new DOMException("Reading LINE archive","AbortError"));
        };
      });
    }
    // Compare and write in one transaction, including across different tabs.
    // Do not acknowledge any row until the entire transaction has committed.
    function commit(batch){
      return new Promise((ok,no)=>{
        let tx,failed;
        try{tx=db.transaction("records","readwrite",{durability:"strict"})}
        catch(e){if(e.name!=="TypeError")throw e;tx=db.transaction("records","readwrite")}
        const store=tx.objectStore("records");
        tx.onabort=()=>no(failed||tx.error||Error("LINE 儲存失敗"));
        tx.oncomplete=ok;
        for(const [key,value] of batch){
          const req=store.get(key);
          req.onsuccess=()=>{
            try{
              if(req.result!==committed.get(key)&&req.result!==(value??undefined))throw conflict();
              const local=raw.getItem(key);
              if(preserved.has(key)?local!==preserved.get(key):local!==null&&local!==legacy.get(key))throw conflict();
              if(value===null)store.delete(key);else store.put(value,key);
            }catch(error){failed=error;tx.abort()}
          };
        }
      });
    }
    function accept(batch){
      for(const [key,value] of batch){
        if(value===null)committed.delete(key);else committed.set(key,value);
        if(pending.get(key)===value)pending.delete(key);
        if(legacy.has(key)||(value===null&&preserved.has(key))){
          // A killed migration may leave an identical old copy. Never remove
          // a divergent copy on load or save. An explicit deletion must also
          // remove its unchanged local counterpart so it cannot reappear.
          const prior=legacy.get(key)??preserved.get(key);
          try{if(raw.getItem(key)===prior)raw.removeItem(key)}catch{}
          legacy.delete(key);
          preserved.delete(key);
        }
      }
      try{if(!raw.getItem(migrated))raw.setItem(migrated,"1")}catch{}
      invalidate();
    }
    async function hydrate(){
      db=await connect();
      await load();
      for(let i=0;i<raw.length;i++){
        const key=raw.key(i);
        if(!managed(key))continue;
        const value=raw.getItem(key);
        if(value===null)continue;
        if(committed.has(key)&&value!==committed.get(key)){
          // A pre-migration tab can recreate this exact physical key after
          // migration. Pin its bytes for the existing concurrent-write guard,
          // but exclude it from migration, enumeration and ordinary cleanup.
          if(!readable(key,committed.get(key)))throw recordError();
          preserved.set(key,value);
          continue;
        }
        legacy.set(key,value);
      }
      if(legacy.size){
        const batch=new Map(legacy);
        try{await commit(batch);accept(batch)}
        catch(error){
          if(error.name==="ConflictError")throw error;
          // The old values remain readable. A later save can retry migration.
          failure=error;
        }
      }
      active=true;invalidate();
    }
    // iOS can launch or resume a Home Screen app while its page is hidden.
    // Do not spend the open timeout or the retry on a suspended page.
    function foreground(){
      return new Promise(resolve=>{
        function check(){
          if(document.hidden)return;
          document.removeEventListener("visibilitychange",check);
          resolve();
        }
        document.addEventListener("visibilitychange",check);
        check();
      });
    }
    async function init(){
      const home=window.navigator?.standalone===true||window.matchMedia?.("(display-mode: standalone)")?.matches;
      if(!factory){
        if(home||raw.getItem(migrated))throw new DOMException("Missing LINE storage","SecurityError");
        return;
      }
      for(let attempt=0;;attempt++){
        if(home&&document.hidden)await foreground();
        try{return await hydrate()}
        catch(error){
          db?.close();db=null;
          committed.clear();legacy.clear();preserved.clear();
          if(attempt||!["AbortError","InvalidStateError","UnknownError","TimeoutError","NotReadableError","ConflictError"].includes(error?.name))throw error;
          // Retry one complete snapshot, never the tail of an interrupted read.
          await new Promise(resolve=>setTimeout(resolve,350));
        }
      }
    }
    function invalidate(){scan=null;revision++}
    const ready=init();
    ready.catch(()=>{}); // the boot and backup paths handle initialization errors
    function getItem(key){
      if(!active||!managed(key))return raw.getItem(key);
      if(pending.has(key))return pending.get(key);
      if(preserved.has(key))readPreserved=true;
      return committed.get(key)??legacy.get(key)??null;
    }
    const keys=()=>{
      const names=new Set();
      for(let i=0;i<raw.length;i++){
        const k=raw.key(i);
        if(k!==null&&(!active||!managed(k)))names.add(k);
      }
      if(active){
        for(const k of committed.keys())names.add(k);
        for(const k of legacy.keys())names.add(k);
        for(const [k,v] of pending)if(v===null)names.delete(k);else names.add(k);
      }
      return [...names];
    };
    // Same-turn mutations (including restores and deletions) share a transaction.
    // New changes made during a commit stay pending for the next one.
    function enqueue(key,value){
      invalidate();
      if(!active||!managed(key)){
        if(value===null)raw.removeItem(key);else raw.setItem(key,value);
        return;
      }
      if(!legacy.has(key)&&value===getItem(key))return;
      pending.set(key,value);
      if(writing)return;
      failure=null;
      writing=Promise.resolve().then(async()=>{
        try{
          while(pending.size){
            const batch=new Map(pending);
            try{await commit(batch)}
            catch(error){
              if(error?.name!=="InvalidStateError")throw error;
              db=await connect();
              await commit(batch);
            }
            accept(batch);
          }
        }catch(error){
          failure=error;
          pending.clear();invalidate();
          warn(reason(error));
        }finally{writing=null}
      });
    }
    async function flush(){
      await ready;
      while(writing)await writing;
      if(failure)throw Error(reason(failure),{cause:failure});
    }
    window.addEventListener("storage",invalidate);
    const storage={
      getItem,setItem:(key,value)=>enqueue(key,String(value)),removeItem:key=>enqueue(key,null),
      keys,key:i=>(scan||=keys())[i]??null,get length(){return (scan=keys()).length},
      get revision(){return revision},flush
    };
    return {storage,ready,flush,rebuildMissing,get warning(){
      if(failure)return reason(failure);
      return readPreserved?"已載入 LINE 記憶庫，內容不同的舊版資料已留在本機，未合併":"";
    }};
  }
  return {create};
})();
