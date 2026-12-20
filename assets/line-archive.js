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
    const committed=new Map(),pending=new Map(),legacy=new Map();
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
    function connect(){
      return new Promise((resolve,reject)=>{
        let expired=false;
        const req=factory.open(dbName,1);
        function stop(){expired=true;clearTimeout(timer);reject(Error("無法開啟 LINE 記憶庫"))}
        const timer=setTimeout(stop,10000);
        req.onblocked=stop;
        req.onerror=stop;
        req.onupgradeneeded=()=>req.result.createObjectStore("records");
        req.onsuccess=()=>{
          clearTimeout(timer);
          if(expired){req.result.close();return}
          const handle=req.result;
          handle.onversionchange=()=>handle.close();
          resolve(handle);
        };
      });
    }
    function load(){
      return new Promise((ok,no)=>{
        const tx=db.transaction("records","readonly");
        const req=tx.objectStore("records").openCursor();
        req.onsuccess=()=>{
          const c=req.result;
          if(!c)return;
          if(!managed(c.key)||typeof c.value!=="string"){tx.abort();return}
          committed.set(c.key,c.value);
          c.continue();
        };
        tx.oncomplete=ok;
        tx.onabort=()=>no(tx.error||Error("無法讀取 LINE 記憶庫"));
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
              if(local!==null&&local!==legacy.get(key))throw conflict();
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
        if(legacy.has(key)){
          // A killed migration may leave an identical old copy. Never remove
          // an edited old copy or reclaim space before IDB has committed.
          try{if(raw.getItem(key)===legacy.get(key))raw.removeItem(key)}catch{}
          legacy.delete(key);
        }
      }
      try{if(!raw.getItem(migrated))raw.setItem(migrated,"1")}catch{}
      invalidate();
    }
    async function init(){
      try{db=await connect();await load()}
      catch(error){
        // Do not start the game with empty in-memory records if a previous
        // archive may be temporarily inaccessible.
        if(factory||raw.getItem(migrated)||committed.size)throw error;
        return;
      }
      for(let i=0;i<raw.length;i++){
        const key=raw.key(i);
        if(!managed(key))continue;
        const value=raw.getItem(key);
        if(value===null)continue;
        if(committed.has(key)&&value!==committed.get(key))throw conflict();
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
    function invalidate(){scan=null;revision++}
    const ready=init();
    ready.catch(()=>{}); // the boot and backup paths handle initialization errors
    function getItem(key){
      if(!active||!managed(key))return raw.getItem(key);
      if(pending.has(key))return pending.get(key);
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
    return {storage,ready,flush,get warning(){return failure?reason(failure):""}};
  }
  return {create};
})();
