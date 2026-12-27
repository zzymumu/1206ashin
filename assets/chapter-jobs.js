// One receipt per save. The phone's API key, script and provider settings are
// never copied to the receipt. A reload only reads status, never restarts a turn.
window.createChapterJobs=function(env,db,accept){
  const store=env.preferences,key="chapter-receipts-v1/"+env.dbName;
  const active=new Set(),watchers=new Map(),committing=new Set();
  const ttl=86400000;
  let selected="",timer;
  // A tab may outlive an account change. Do not poll, notify or write until
  // the page's bound phone is current again. Guest adoption follows the phone.
  const phone=window.StoryPhone;
  const owner=()=>{
    const id=phone?.accountAtLaunch?.();
    return phone?.localScope?.(id)??id;
  };
  function current(){
    try{phone?.assertCurrent?.();return !phone?.leaving}catch{return false}
  }
  const mine=r=>r.owner===undefined||r.owner===owner()||phone?.owns?.(r.owner)===true;
  const all=()=>{
    let rows;
    try{rows=JSON.parse(store.getItem(key)||"[]")}catch{return []}
    if(!Array.isArray(rows))return [];
    return rows.filter(r=>r&&typeof r.id==="string"&&typeof r.run==="string"&&Date.now()-r.time<ttl);
  };
  const list=()=>current()?all().filter(mine):[];
  const read=id=>list().find(r=>r.id===id);
  const byRun=runId=>list().find(r=>r.run===runId);
  const update=(r,drop=false)=>{
    if(!current()||!mine(r))return;
    const rows=all().filter(t=>t.run!==r.run||!mine(t));
    if(!drop)rows.push(r);
    store.setItem(key,JSON.stringify(rows));
  };
  const erase=r=>{
    if(read(r.id))update(r,true);
    window.NovelAlerts?.untrack?.(r.id);
  };
  const command=(r,op)=>({op,id:r.id,token:r.token});
  const send=(r,op)=>env.post(command(r,op)).catch(()=>null);
  const note=(r,text)=>watchers.get(r.id)?.fn({text});
  const pending=id=>{const r=read(id);return !!r&&!r.done};
  function deliver(watch,result){
    if(!watch||!current()||!mine(watch.r)||watchers.get(watch.r.id)!==watch)return;
    watchers.delete(watch.r.id);
    watch.fn(document.hidden?{...result,hidden:true}:result);
  }
  // A second reader can consume a receipt before this tab sees it. Consult
  // the saved chapter ID, never the next request's reply or the provider.
  async function syncReader(watch){
    const {r}=watch;
    if(!current()||!mine(r))return;
    const last=read(r.id);
    if(last){
      if(last.done)deliver(watch,last);
      return;
    }
    if(watch.checking)return;
    watch.checking=true;
    let item;
    try{item=await db.get(r.run)}catch{}
    if(!current()||!mine(r)||watchers.get(r.id)!==watch)return;
    const replaced=byRun(r.run);
    const matched=!replaced&&item?.receivedChapter===r.id;
    const error=matched?"":(replaced||item&&item.rev!==r.rev)?
      "這一局已有新進度，已保留較新的存檔":"這次寫作已結束或逾時，原進度與輸入已保留，請確認後再送出";
    deliver(watch,{done:true,item,error});
  }
  function syncReaders(){
    if(!current())return;
    for(const watch of watchers.values())void syncReader(watch);
  }
  function announce(r){
    if(r.notified||document.hidden||!r.done||!window.NovelAlerts)return;
    window.NovelAlerts.notify(r.id,!r.error);
    update({...r,notified:true});
  }
  function publish(r,error,item){
    if(!pending(r.id))return;
    const result={run:r.run,id:r.id,owner:r.owner,done:true,time:Date.now(),redraft:r.redraft,error};
    update(result);
    void send(r,"ack");
    const show=watchers.get(r.id);
    if(show)deliver(show,{done:true,error,item});
    else announce(result);
  }
  // The same run and revision may belong to a different branch after an
  // import. Legacy receipts match only legacy actions without a request ID.
  const matches=(r,item)=>item?.id===r.run&&item.rev===r.rev&&
    item.chapterAction?.requestId===r.requestId;
  async function acceptReply(r,body){
    if(!pending(r.id)||committing.has(r.id))return;
    if(body?.error)return publish(r,body.error);
    const item=await db.get(r.run);
    if(!pending(r.id))return;
    if(!item)return erase(r);
    if(item.receivedChapter===r.id)return publish(r,"",item);
    if(!matches(r,item))return publish(r,"這一局已有新進度，已保留較新的存檔");
    let next;
    try{next=accept(item,r,body)}
    catch(e){
      if(e.explain)return publish(r,e.message);
      throw e;
    }
    committing.add(r.id);
    try{
      note(r,"正在儲存這一章…");
      // Recheck the same guard in the IndexedDB write transaction. The
      // local receipt token never goes into the book or its backup.
      const stored=await db.save({...next,receivedChapter:r.id},false,{requestId:r.requestId});
      publish(r,"",stored);
    }finally{committing.delete(r.id)}
  }
  function schedule(ms=3500){
    clearTimeout(timer);
    if(list().some(r=>!r.done))timer=setTimeout(wake,ms);
  }
  // A different window reopening this book must not mark an active
  // foreground call as interrupted. Hold the lock through the local save.
  // The browser releases it if the writer goes away. Older browsers use
  // the direct request's abort deadline as an upper bound.
  function foreground(r,start){
    const locks=window.navigator?.locks;
    const run=async available=>{
      if(!pending(r.id))return;
      if(!available)return note(r,"另一個視窗正在寫作，請保持原頁面開啟");
      if(!start){
        const saved=await db.get(r.run);
        if(saved?.receivedChapter===r.id)return publish(r,"",saved);
        return publish(r,"前景寫作已中斷，行動與原進度已保留");
      }
      note(r,"背景服務忙碌，這次請保持頁面開啟");
      update({...r,direct:true,until:Date.now()+340000});
      let body;
      try{body=await env.direct(start)}
      catch{return publish(r,"前景寫作未完成，行動與原進度已保留")}
      return acceptReply(r,body);
    };
    if(locks?.request)return locks.request("novel-direct/"+r.id,{ifAvailable:true},run);
    return run(!!start||!(r.until>Date.now()));
  }
  async function poll(r,start){
    if(active.has(r.id)||r.done||!pending(r.id))return;
    active.add(r.id);
    let response;
    try{
      if(start){
        const push=env.push?.();
        let tracked=false;
        if(push)try{
          tracked=await Promise.race([window.NovelAlerts?.track?.(r.id),new Promise(resolve=>setTimeout(()=>resolve(false),2500))]);
        }catch{}
        if(!pending(r.id))return;
        response=await env.post({...command(r,"start"),...start,...(tracked?{push}:{})});
        if(!pending(r.id)){if(current()&&mine(r)&&!read(r.id))void send(r,"cancel");return}
        // Only an explicit refusal *before* enqueue permits a direct request.
        // A lost acknowledgement always goes to the receipt endpoint.
        if(response?.state==="unavailable"&&env.direct)return await foreground(r,start);
      }else if(r.direct)return await foreground(r);
      else{
        response=await env.post(command(r,"status"));
        // A status query may have begun just before the other page
        // switched to foreground writing. Its answer no longer applies.
        if(read(r.id)?.direct)return;
      }
      if(!pending(r.id))return;
      if(response?.error)return publish(r,response.error);

      const state=response?.state;
      if(state==="ready")return await acceptReply(r,response.body);
      if(state==="cancelled"||state==="expired"||state==="missing"&&Date.now()-r.time>45000)
        return publish(r,"這次未取得完整章節，進度與輸入已保留，請重新送出");
      note(r,state==="running"?"正在寫作，可以先回桌面":state==="queued"?"已送出，可以先回桌面":"正在確認進度，不會重新送出");
    }catch{
      if(pending(r.id))note(r,response?.state==="ready"?"本機儲存未完成，請確認可用空間":"正在重新連線，只會查詢這一章");
    }finally{
      active.delete(r.id);
      syncReaders();
      schedule(start?700:response?3500:6500);
    }
  }
  function wake(){
    if(!current())return;
    syncReaders();
    for(const r of list()){
      if(r.done)announce(r);
      else if(!active.has(r.id))void poll(r);
    }
  }
  function start(run,input,redraft){
    if(!current())throw Object.assign(Error("帳號或故事已切換，請重新開啟劇本殺"),{explain:true});
    const previous=byRun(run.id);
    if(previous&&!previous.done&&matches(previous,run))return previous;
    if(previous){erase(previous);if(!previous.done)void send(previous,"cancel")}
    const apiConfig=env.settings();
    const token=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,"0")).join("");
    const r={id:crypto.randomUUID().replace(/-/g,""),token,run:run.id,rev:run.rev,owner:owner(),requestId:run.chapterAction?.requestId,
      redraft,time:Date.now(),words:input.writing.words};
    update(r);
    void poll(r,{apiConfig,novelSimulator:input});
    return r;
  }
  function cancel(r){
    if(!r||!current()||!mine(r)||committing.has(r.id))return false;
    if(read(r.id)){erase(r);if(!r.done)void send(r,"cancel")}
    watchers.delete(r.id);
    return true;
  }
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)wake()});
  // Only re-read this phone's scoped storage. Never trust another
  // window's payload or start polling unrelated books on storage events.
  window.addEventListener("storage",()=>{if(watchers.size)syncReaders()});
  window.addEventListener("online",wake);
  window.addEventListener("pageshow",wake);
  setTimeout(wake,0);
  return {start,byRun,cancel,wake,has:id=>!!read(id),select:id=>{selected=id},
    take:()=>{const id=selected;selected="";return id?read(id):null},
    consume:r=>{if(r&&read(r.id)?.done)erase(r)},
    watch(r,fn){
      const watch={r,fn};
      watchers.set(r.id,watch);
      queueMicrotask(()=>{if(watchers.get(r.id)===watch)void syncReader(watch)});
      return ()=>{if(watchers.get(r.id)===watch)watchers.delete(r.id)};
    }
  };
};
