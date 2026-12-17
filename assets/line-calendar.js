// Shared by the LINE page and the installed service worker. No dialogue,
// event content or account identifiers are sent to the clock endpoint.
(() => {
  "use strict";
  const lead=5*60000, token=/^[a-f0-9]{32}$/;
  function start(card){
    if(card?.kind!=="event"||!/^\d{4}-\d\d-\d\d$/.test(card.day)||!/^\d\d:\d\d$/.test(card.time))return 0;
    const d=new Date(card.day+"T"+card.time+":00");
    const pad=n=>String(n).padStart(2,"0");
    if(d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())!==card.day||
       pad(d.getHours())+":"+pad(d.getMinutes())!==card.time)return 0;
    return d.getTime();
  }
  function question(card,id,prepared,persona=""){
    if(typeof prepared==="string"&&prepared.length<=80&&/[？?嗎呢嘛]/.test(prepared)&&
       !/[\n\r<>{}\[\]【】]|CALENDAR_ASK|系統提醒|提醒您|https?:/i.test(prepared))return prepared.trim();
    const name=Array.from(card.name).slice(0,22).join(""), place=Array.from(card.place||"").slice(0,16).join("");
    const title="「"+name+"」", trip=/飛機|班機|高鐵|火車|客運|航班|登機|搭車/.test(name);
    const check=/看診|回診|看醫生|看牙|醫院|檢查/.test(name);
    const meeting=/面試|報告|考試|開會|會議|上課|簡報/.test(name);
    const meal=/早餐|午餐|晚餐|吃飯|聚餐|火鍋|約飯/.test(name);
    const topic=trip?"妳的票在手邊嗎？":check?"該帶的都有帶嗎？":meeting?"要用的東西都在手邊嗎？":
      meal?"妳想好要吃什麼了嗎？":place?"妳到"+place+"附近了嗎？":"妳那邊還順利嗎？";
    switch(id){
      case "monster":return trip?"欸，"+title+"快到時間了，妳找到"+(/飛機|班機|航班|登機/.test(name)?"登機門":"上車的地方")+"了嗎？":
        meeting?title+"快開始了，妳準備得怎樣啦？":"欸，我有記得妳說的"+title+"喔，"+topic;
      case "chen":case "ashin":return check?"我還記得妳等一下要去"+name+"，會不會有點緊張？":
        "剛剛看了一下時間，妳的"+title+"快到了耶，"+topic;
      case "masa":return "欸，"+title+"我可是有記得喔，"+topic;
      case "stone":return "妳說的"+title+"快到時間了，"+topic;
      case "guanyou":return title+"是"+card.time+"對吧？妳那邊來得及嗎？";
      default:return /冷淡|寡言|簡短|話少/.test(persona)?title+"快到了，還好嗎？":
        "妳之前傳給我的"+title+"快到時間了，"+topic;
    }
  }
  function candidate(m,room){
    if(!m||m.calendarCancelledAt||m.calendarPending||m.calendarSent||m.share?.kind!=="event"||
       (room.custom?m.speaker!=="user":m.role!=="user")||
       ["sending","pending","failed","reply-failed"].includes(m.deliveryStatus))return null;
    const key=String(m.calendarKey||m.share.id||"").replace(/-/g,"");
    if(!token.test(key)||typeof m.share.name!=="string"||!m.share.name.trim())return null;
    const end=m.calendarStart||start(m.share);
    if(!Number.isSafeInteger(end)||end<=0||end<=Number(m.time||0))return null;
    return {key,at:end-lead,end,id:room.id,custom:!!room.custom,title:room.title,
      body:question(m.share,room.id,m.calendarAsk,room.persona)};
  }
  // A receipt and the decision to notify are committed together. Both clocks
  // must win the same IndexedDB transaction, even if two tabs are running.
  function advance(old,plan,signal,now){
    const active=plan||old?.active;
    const receipts=Array.isArray(old?.receipts)?old.receipts.slice():[];
    const fresh=[],deliver=[],future=[];
    if(!active||signal&&(!token.test(signal.key)||active.storyId!==signal.storyId))return null;
    // Keep only the opaque keys of still-future cancellations. An older tab
    // must not put a cancelled clock back on the device or on the server.
    const tag=c=>JSON.stringify([c.scope,c.storyId,c.key]);
    const cancelled=new Map((old?.cancelled||[]).filter(c=>c.end>now).map(c=>[tag(c),c]));
    for(const c of plan?.stops||[])if(token.test(c.key)&&c.end>now){
      const stopped={...c,scope:plan.scope,storyId:plan.storyId};
      cancelled.set(tag(stopped),stopped);
    }
    const byKey=new Map(receipts.filter(r=>r.scope===active.scope&&r.storyId===active.storyId).map(r=>[r.key,r]));
    for(const job of active.jobs){
      if(signal&&(job.key!==signal.key||job.end!==signal.expires))continue;
      if(!token.test(job.key)||cancelled.has(tag({scope:active.scope,storyId:active.storyId,key:job.key}))||job.end!==job.at+lead)continue;
      let receipt=byKey.get(job.key);
      if(!receipt){
        if(now<job.at){future.push(job);continue}
        if(now>=job.end)continue;
        receipt={key:job.key,scope:active.scope,storyId:active.storyId,time:now,id:job.id,custom:job.custom,body:job.body};
        byKey.set(job.key,receipt);
        receipts.push(receipt);
        fresh.push(job.key);
      }
      if(receipt.id===job.id&&receipt.custom===job.custom)
        deliver.push({...job,body:receipt.body,time:receipt.time});
    }
    if(signal&&!fresh.length)return null;
    const next=signal?active.jobs.filter(j=>j.key!==signal.key):future;
    return {hadClocks:!!old?.active?.jobs?.length,state:{active:{...active,jobs:next},cancelled:[...cancelled.values()],receipts:receipts.slice(-512)},deliver,fresh,future};
  }
  function change(app,plan,signal,guard){
    return new Promise((resolve,reject)=>{
      const req=globalThis.indexedDB.open(app+"-push-route-v1",1);
      req.onupgradeneeded=()=>req.result.createObjectStore("routing");
      req.onerror=()=>reject(req.error);
      req.onsuccess=()=>{
        const db=req.result;
        try{
          const tx=db.transaction("routing","readwrite"),store=tx.objectStore("routing");
          const route=store.get("active"),get=store.get("calendar");
          let result=null;
          tx.oncomplete=()=>resolve(result);
          tx.onabort=tx.onerror=()=>reject(tx.error||Error("LINE calendar storage"));
          get.onsuccess=()=>{
            if(plan&&(!guard()||route.result!==undefined&&route.result!==plan.storyId))return;
            result=advance(get.result,plan,signal?{...signal,storyId:route.result}:null,Date.now());
            if(result)store.put(result.state,"calendar");
          };
        }catch(error){reject(error)}
        finally{db.close()}
      };
    });
  }
  async function push(sw,app,data){
    if(typeof data.calendarKey!=="string"||!token.test(data.calendarKey)||!Number.isSafeInteger(data.expires))return;
    const result=await change(app,null,{key:data.calendarKey,expires:data.expires});
    const job=result?.deliver[0];
    if(!job||Date.now()>=job.end)return;
    const {storyId}=result.state.active;
    const target={type:"LINE_OPEN_CHARACTER_CHAT",characterId:job.id,storyId};
    try{
      await sw.registration.showNotification(job.title,{
        body:job.body,tag:"line-calendar-"+job.key,data:target
      });
    }finally{
      const clients=await sw.clients.matchAll({type:"window",includeUncontrolled:true});
      for(const client of clients)if(client.url?.startsWith(sw.registration.scope))
        client.postMessage({type:"LINE_CALENDAR_RECEIVED",storyId});
    }
  }
  function create(env){
    let timer,busy=false,again=false,local,remote="",retry,network=false,latest;
    // Network work must not hold up the in-app clock or another notification.
    async function publish(plan,future){
      latest={plan,future};
      if(network)return;
      network=true;
      try{
        while(latest){
          const {plan,future}=latest;
          latest=null;
          if(!env.current(plan))continue;
          const device=env.device();
          if(!device){remote="";continue}
          const clocks=future.slice().sort((a,b)=>a.at-b.at).slice(0,128).map(({key,at})=>({key,at}));
          const value=device+JSON.stringify(clocks);
          if(remote===value)continue;
          clearTimeout(retry);
          try{
            await env.publish(clocks);
            remote=value;
          }catch{
            remote="";
            retry=setTimeout(wake,30000);
          }
        }
      }finally{network=false}
    }
    async function wake(){
      if(busy){again=true;return}
      busy=true;
      clearTimeout(timer);
      try{
        const plan=env.plan();
        if(!plan||!env.current(plan))return;
        let result,stored=true;
        try{
          result=await change(env.app,plan,null,()=>env.current(plan));
        }catch{
          stored=false;
          result=advance(local,plan,null,Date.now());
        }
        if(!env.current(plan))return;
        if(!result){timer=setTimeout(wake,1500);return}
        local=result.state;
        if(stored&&(remote||network||retry||result.future.length||result.hadClocks))void publish(plan,result.future);
        let wait=Infinity;
        for(const j of result.future)wait=Math.min(wait,j.at-Date.now());
        for(const job of result.deliver){
          if(!env.current(plan))return;
          if(!await env.append(job,result.fresh.includes(job.key),plan))wait=Math.min(wait,2000);
        }
        if(Number.isFinite(wait))timer=setTimeout(wake,Math.max(1,Math.min(wait,2147483000)));
      }catch(error){
        console.warn("LINE calendar sync deferred",error?.name);
        timer=setTimeout(wake,15000);
      }finally{
        busy=false;
        if(again){again=false;queueMicrotask(wake)}
      }
    }
    return {wake};
  }
  globalThis.LineCalendar={start,candidate,question,advance,create,push};
})();
