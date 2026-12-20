// One receipt per save. The phone's API key, script and provider settings are
// never copied to the receipt. A reload only reads status, never restarts a turn.
window.createChapterJobs=function(env,db,accept){
  const store=env.preferences,key="chapter-receipts-v1/"+env.dbName;
  const active=new Set(),watchers=new Map(),committing=new Set();
  const ttl=86400000;
  let selected="",timer;
  const list=()=>{
    let rows;
    try{rows=JSON.parse(store.getItem(key)||"[]")}catch{return []}
    if(!Array.isArray(rows))return [];
    return rows.filter(r=>Date.now()-r.time<ttl);
  };
  const read=id=>list().find(r=>r.id===id);
  const byRun=runId=>list().find(r=>r.run===runId);
  const update=(r,drop=false)=>{
    const rows=list().filter(t=>t.run!==r.run);
    if(!drop)rows.push(r);
    store.setItem(key,JSON.stringify(rows));
  };
  const erase=r=>{
    if(read(r.id))update(r,true);
    window.NovelAlerts?.untrack?.(r.id);
  };
  const command=(r,op)=>({op,id:r.id,token:r.token});
  const send=(r,op)=>env.post(command(r,op)).catch(()=>null);
  const note=(r,text)=>watchers.get(r.id)?.({text});
  function announce(r){
    if(r.notified||document.hidden||!r.done||!window.NovelAlerts)return;
    window.NovelAlerts.notify(r.id,!r.error);
    update({...r,notified:true});
  }
  function publish(r,error,item){
    if(!read(r.id))return;
    const result={run:r.run,id:r.id,done:true,time:Date.now(),redraft:r.redraft,error};
    update(result);
    void send(r,"ack");
    const show=watchers.get(r.id);
    if(show&&!document.hidden)show({done:true,error,item});
    else{
      if(show)show({done:true,error,item,hidden:true});
      announce(result);
    }
  }
  async function acceptReply(r,body){
    if(!read(r.id)||committing.has(r.id))return;
    if(body?.error)return publish(r,body.error);
    const item=await db.get(r.run);
    if(!read(r.id))return;
    if(!item)return erase(r);
    if(item.receivedChapter===r.id)return publish(r,"",item);
    if(item.rev!==r.rev)return publish(r,"這一局已有新進度，已保留較新的存檔");
    let next;
    try{next=accept(item,r,body)}
    catch(e){
      if(e.explain)return publish(r,e.message);
      throw e;
    }
    committing.add(r.id);
    try{
      note(r,"正在儲存這一章…");
      const stored=await db.save({...next,receivedChapter:r.id});
      publish(r,"",stored);
    }finally{committing.delete(r.id)}
  }
  function schedule(ms=3500){
    clearTimeout(timer);
    if(list().some(r=>!r.done))timer=setTimeout(wake,ms);
  }
  async function poll(r,start){
    if(active.has(r.id)||r.done||!read(r.id))return;
    active.add(r.id);
    let response;
    try{
      if(start){
        const push=env.push?.();
        let tracked=false;
        if(push)try{
          tracked=await Promise.race([window.NovelAlerts?.track?.(r.id),new Promise(resolve=>setTimeout(()=>resolve(false),2500))]);
        }catch{}
        if(!read(r.id))return;
        response=await env.post({...command(r,"start"),...start,...(tracked?{push}:{})});
        if(!read(r.id)){void send(r,"cancel");return}
        // Only an explicit refusal *before* enqueue permits a direct request.
        // A lost acknowledgement always goes to the receipt endpoint.
        if(response?.state==="unavailable"&&env.direct){
          note(r,"背景服務忙碌，這次請保持頁面開啟");
          update({...r,direct:true});
          try{response={state:"ready",body:await env.direct(start)}}
          catch{response={error:"前景寫作未完成，行動與原進度已保留"}}
        }
      }else if(r.direct){
        const saved=await db.get(r.run);
        if(saved?.receivedChapter===r.id)return publish(r,"",saved);
        return publish(r,"前景寫作已中斷，行動與原進度已保留");
      }else response=await env.post(command(r,"status"));
      if(!read(r.id))return;
      if(response?.error)return publish(r,response.error);

      const state=response?.state;
      if(state==="ready")return await acceptReply(r,response.body);
      if(state==="cancelled"||state==="expired"||state==="missing"&&Date.now()-r.time>45000)
        return publish(r,"這次未取得完整章節，進度與輸入已保留，請重新送出");
      note(r,state==="running"?"正在寫作，可以先回桌面":state==="queued"?"已送出，可以先回桌面":"正在確認進度，不會重新送出");
    }catch{
      if(read(r.id))note(r,response?.state==="ready"?"本機儲存未完成，請確認可用空間":"正在重新連線，只會查詢這一章");
    }finally{
      active.delete(r.id);
      schedule(start?700:response?3500:6500);
    }
  }
  function wake(){
    if(window.StoryPhone?.leaving)return;
    for(const r of list()){
      if(r.done)announce(r);
      else if(!active.has(r.id))void poll(r);
    }
  }
  function start(run,input,redraft){
    const previous=byRun(run.id);
    if(previous&&!previous.done)return previous;
    if(previous)erase(previous);
    const apiConfig=env.settings();
    const token=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,"0")).join("");
    const r={id:crypto.randomUUID().replace(/-/g,""),token,run:run.id,rev:run.rev,
      redraft,time:Date.now(),words:input.writing.words};
    update(r);
    void poll(r,{apiConfig,novelSimulator:input});
    return r;
  }
  function cancel(r){
    if(!r||committing.has(r.id))return false;
    if(read(r.id)){erase(r);if(!r.done)void send(r,"cancel")}
    watchers.delete(r.id);
    return true;
  }
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)wake()});
  window.addEventListener("online",wake);
  window.addEventListener("pageshow",wake);
  setTimeout(wake,0);
  return {start,byRun,cancel,wake,has:id=>!!read(id),select:id=>{selected=id},
    take:()=>{const id=selected;selected="";return id?read(id):null},
    consume:r=>{if(r&&read(r.id)?.done)erase(r)},
    watch(r,fn){
      watchers.set(r.id,fn);
      const last=read(r.id);
      if(last?.done)queueMicrotask(()=>{if(watchers.has(r.id))fn(last)});
      return ()=>watchers.delete(r.id);
    }
  };
};
