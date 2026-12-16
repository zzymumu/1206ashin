// Load only the reviewed single-frame preview. History stores a key, never photo data.
(()=>{
  "use strict";
  const rules=globalThis.LineMoments;
  if(!rules)return;
  let endpoint,savePhoto;
  const cache=new Map();
  function load(photo){
    if(!cache.has(photo.key)){
      const task=(async()=>{
        const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6800);
        try{
          const res=await fetch(endpoint+photo.key,{signal:controller.signal,credentials:"omit",referrerPolicy:"no-referrer",redirect:"error"});
          if(!res.ok||!["image/jpeg","image/webp","image/png"].includes(res.headers.get("Content-Type")))return;
          const blob=await res.blob();
          if(!blob.size||blob.size>1200000)return;
          const img=new Image();
          img.src=URL.createObjectURL(blob);
          try{
            await img.decode();
            if(img.naturalWidth===photo.w && img.naturalHeight===photo.h)return {src:img.src,blob};
          }catch{}
          URL.revokeObjectURL(img.src);
        }catch{}
        finally{clearTimeout(timer)}
      })();
      cache.set(photo.key,task);
      task.then(value=>{if(!value)cache.delete(photo.key)});
    }
    return cache.get(photo.key);
  }
  async function prepare(actor,pending,history,settings,request){
    try{
      if(pending.type!=="text"||pending.calendarCancelId||pending.requestSongRecommendation||
         pending.commerce||pending.sharedSongId||pending.share||request.uploadedSimulatorMode||
         !rules.enabled(settings)||!["monster","ashin","chen"].includes(actor))return "";
      const year=rules.storyYear(settings);
      const failed=new Set(),start=Date.now(),roll=Math.random();
      const choose=()=>rules.choose(actor,pending.content,history,year,false,start,()=>roll,failed);
      const key=choose();
      const photo=rules.lookup(key,actor);
      if(photo){
        if(await load(photo))return key;
        // Give explicit requests one same-topic fallback, even on a slow network.
        if(Date.now()-start<1300||rules.asksPhoto(pending.content)){
          failed.add(key);
          const next=rules.lookup(choose(),actor);
          if(next && await load(next))return next.key;
        }
      }
      return rules.asksPhoto(pending.content)?"none":"";
    }catch{return ""}
  }
  function attach(actor,key,rows,reply){
    const item=rows.at(-1);
    if(!rules.lookup(key,actor)||item?.role!=="assistant"||item.type||item.storyMode||
        !rules.shouldAttach(key,reply))return false;
    item.momentKey=key;
    return true;
  }
  function forMessage(m,actor){
    return m?.role==="assistant"&&m.momentKey?rules.lookup(m.momentKey,actor):null;
  }
  function historyLabel(m,actor){
    const photo=forMessage(m,actor);
    return photo?"（你在此則訊息附了舊照："+photo.alt+"）":"";
  }
  // An unavailable preview leaves an ordinary text reply, including after a reload.
  let queued=false;
  function hydrate(){
    queued=false;
    for(const img of document.querySelectorAll("img[data-lm-pending]")){
      const photo=rules.lookup(img.dataset.lmPending,img.dataset.lmActor);
      delete img.dataset.lmPending;
      if(!photo)continue;
      load(photo).then(record=>{
        if(!img.isConnected)return;
        if(record)img.src=record.src;
        else {
          const row=img.closest(".lm-row");
          if(row)row.remove();
          else img.replaceWith(document.createTextNode("照片暫時無法讀取"));
        }
      });
    }
  }
  function imageTag(photo){
    if(!queued){queued=true;queueMicrotask(hydrate)}
    // WebKit gives a sourceless img only one line until the blob loads.
    // Reserve its final height before LINE calculates the bottom scroll offset.
    return '<img style="aspect-ratio:'+photo.w+'/'+photo.h+'" data-lm-pending="'+photo.key+'" data-lm-actor="'+photo.actor+'" alt="'+photo.alt+'" width="'+photo.w+'" height="'+photo.h+'" draggable="false">';
  }
  function bubble(m,actor){
    const p=forMessage(m,actor);
    if(!p)return "";
    const credit=p.source;
    return '<div class="lm-row"><button type="button" class="lm-image" data-lm-key="'+p.key+'" data-lm-actor="'+p.actor+'" aria-label="查看照片，'+p.alt+'">'+imageTag(p)+'<span>'+credit+'</span></button></div>';
  }
  function view(photo,record){
    if(document.querySelector("dialog.lm-modal"))return;
    const dialog=document.createElement("dialog");
    dialog.className="lm-modal";
    dialog.setAttribute("aria-label",photo.alt);
    dialog.innerHTML='<button type="button" class="lm-close" aria-label="關閉照片">×</button>'+
      '<img src="'+record.src+'" alt="'+photo.alt+'"><div class="lm-footer"><div><strong>'+photo.source+'</strong><br>'+photo.date+'</div>'+
      '<button type="button" class="lm-save">儲存到照片</button></div>';
    document.body.append(dialog);
    dialog.addEventListener("close",()=>dialog.remove(),{once:true});
    dialog.onclick=e=>{if(e.target===dialog||e.target.closest(".lm-close"))dialog.close()};
    const save=dialog.querySelector(".lm-save");
    save.onclick=async()=>{
      save.disabled=true;
      try{
        await savePhoto(photo,record.blob);
        save.textContent="已儲存";
      }catch{
        save.disabled=false;
        save.textContent="重試儲存";
      }
    };
    dialog.showModal();
  }
  document.addEventListener("click",async e=>{
    const button=e.target.closest?.("button[data-lm-key]");
    if(!button)return;
    const p=rules.lookup(button.dataset.lmKey,button.dataset.lmActor);
    if(!p)return;
    const record=await load(p);
    if(record&&button.isConnected)view(p,record);
  });
  globalThis.LineMomentUI={prepare,attach,bubble,forMessage,imageTag,historyLabel,
    setup(base,save){endpoint=new URL("/line-moments/",base).href;savePhoto=save}};
})();
