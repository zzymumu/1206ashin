// Load only the reviewed single-frame preview. History stores a key, never photo data.
(()=>{
  "use strict";
  const rules=globalThis.LineMoments;
  if(!rules)return;
  let endpoint,savePhoto;
  // This persistent cache contains only public, hash-checked photos. Both games
  // can reuse the bytes. Stories, players and albums remain independent.
  const cacheName="line-reviewed-1128-1206-v1";
  const cache=new Map();
  const localKey=photo=>new URL("/.line-reviewed/"+photo.digest,location.origin).href;
  const imageTypes=["image/jpeg","image/webp","image/png"];
  async function decode(res,photo){
    if(!res?.ok||!imageTypes.includes(res.headers.get("Content-Type")?.split(";")[0])||
       Number(res.headers.get("Content-Length"))>1200000)return;
    const blob=await res.blob();
    if(!blob.size||blob.size>1200000)return;
    const hash=new Uint8Array(await crypto.subtle.digest("SHA-256",await blob.arrayBuffer()));
    if(Array.from(hash,x=>x.toString(16).padStart(2,"0")).join("")!==photo.digest)return;
    const img=new Image();
    img.src=URL.createObjectURL(blob);
    try{
      await img.decode();
      if(img.naturalWidth===photo.w&&img.naturalHeight===photo.h)return {src:img.src,blob};
    }catch{}
    URL.revokeObjectURL(img.src);
  }
  async function readLocal(photo){
    try{
      const store=await caches.open(cacheName);
      const saved=await store.match(localKey(photo));
      if(!saved)return;
      const image=await decode(saved,photo);
      if(!image)await store.delete(localKey(photo));
      return image;
    }catch{}
  }
  async function saveLocal(photo,blob){
    try{
      const store=await caches.open(cacheName);
      await store.put(localKey(photo),new Response(blob,{headers:{"Content-Type":blob.type}}));
    }catch{} // Private browsing and quota pressure must not suppress a valid image.
  }
  async function retrieve(photo){
    const local=await readLocal(photo);
    if(local)return local;
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6800);
    try{
      const res=await fetch(endpoint+photo.key,{signal:controller.signal,credentials:"omit",referrerPolicy:"no-referrer",redirect:"error"});
      const image=await decode(res,photo);
      if(image)void saveLocal(photo,image.blob);
      return image;
    }catch{}
    finally{clearTimeout(timer)}
  }
  function load(photo){
    if(!cache.has(photo.digest)){
      const task=retrieve(photo);
      cache.set(photo.digest,task);
      task.then(value=>{if(!value)cache.delete(photo.digest)});
    }
    return cache.get(photo.digest);
  }
  const warmed=new Set();
  function warm(actor){
    if(!["monster","chen","ashin"].includes(actor)||warmed.has(actor)||navigator.connection?.saveData||!navigator.onLine)return;
    warmed.add(actor);
    // At most three small files when entering a room, never a full album at launch.
    const keys=actor==="monster"?["blue","cats","closeup"]:["glance","chair","thumb"];
    setTimeout(async()=>{
      for(const key of keys){
        if(document.hidden||!navigator.onLine)break;
        const p=rules.lookup(key,actor);
        if(p)await load(p);
      }
    },400);
  }
  const lines={
    kittens:"妳數一下，四隻。這個位子是沒我的份了。",
    shore:"太陽再下去一點，就只剩我黑黑一塊了。",
    helmet:"有沒有看過練琴還要戴安全帽的？",
    vase:"兩枝就好，桌上還要放別的東西。",
    rock:"來，換妳比一個。",
    mooncity:"高雄那晚的月亮。手機拍起來怎麼這麼小顆。",
    train:"有拍到車頭，這張給妳看。",
    river:"天都亮了，河邊的燈還沒關。",
    smile:"有笑啦，嘴角有上去一點點。",
    cases:"我在收琴，牠在旁邊監工。",
    frog:"這隻臉比我還大欸。",
    sofa:"那張紅沙發很搶戲齁。",
    bags:"兩手都滿了，誰來幫我開門。",
    acoustic:"妳看琴身，連天都一起拍進去了。",
    plaza:"這張要找一下，我在右邊啦。",
    eve:"過年最怕的問題，我先列給妳看。",
    tree:"抬頭的時候，剛好遇到一整棵春天。",
    bunny:"牠有圍巾了，今天不用借我的。",
    trio:"這三位自己排的隊，妳看帽子上的號碼。",
    mixer:"混音台被幾個小傢伙佔領了。",
    board:"錄音室裡的黑板，今天不考試。",
    mics:"這幾支排在一起，像不像在開會？",
    chairs:"一張給妳，一張給我。要聊到幾點？",
    plaid:"這張只有半個我，另外一半在鏡頭外面。",
    grassapple:"拍成黑白的，現在妳猜它是紅的還是綠的？",
    yellowtee:"妳有發現嗎？衣服跟枕頭是一組的。",
    stoolseat:"這麼小一張椅子，還是被我坐下去了。",
    brickbridge:"靠近一點拍，給妳看橋上的小細節。",
    brickcity:"從橋走到摩天輪，大概只要兩根手指。",
    noodlepeek:"有一隻眼睛在看妳。找到了嗎？",

    blue:"那天在練這把藍的，妳看。",red:"這把紅的也有拍到，耳機還掛在脖子上。",cats:"這兩隻睡成這樣，誰捨得叫牠們。",lap:"三隻都上來了，我還能去哪。",closeup:"半張臉也算吧，哈哈。",coffee:"練到一半，先喝口咖啡。",score:"有人佔著譜，我就只好先陪牠啦。",
    glance:"有啦，這張。眼睛在看哪裡我也忘了。",chair:"翻到這張，整個人都快陷進椅子裡了。",thumb:"這張有幫妳比個讚。",toast:"早餐吃到一半的我，也給妳看。",slurp:"先說好，看到這張不准喊餓。",yellow:"這把琴，上面的圖案比我搶鏡吧。",mono:"今天給妳看一張黑白的。",snow:"那天的雪跟我一起入鏡了。",sketch:"這隻貓替我把心聲都說完了。"
  };
  // Only a direct request or a standalone keyword is a local turn. Normal
  // conversation, quoted questions about pictures and other actions stay on LINE.
  // A comment on a picture or the player's own offer is a conversational turn.
  // Apply this to both the immediate path and the optional model-assisted reply.
  function discussingPhoto(text){
    const s=String(text||"").replace(/[\s，。！？,.!?~～]/gu,"");
    if(/(?:想看|看看|再[發发傳传]|[發发傳传]一?[張张]|[給给]我看)/.test(s)&&!/(?:想看|看看?)我(?:的)?(?:自拍|照片|相片)/.test(s))return false;
    return /(?:看我(?:的)?|[學学教練练](?:習|习|我)?|[在正]在?看(?:你|他|我)?的?|[評评][論论]|我(?:也|剛|刚)?(?:拍了?|[發发傳传]了?)?[一張张]*我的)(?:自拍|照片|相片)|(?:照片|相片|自拍)(?:拍[得的]|[很太真超更好也特別别]*[帥帅美棒讚赞酷]|[很太真超也特別别]*好看|[很太真超好也特別别]*可[愛爱]|好漂亮|真漂亮|很好笑|怎[麼么]|好看[嗎吗]|技巧|教[學学])|(?:我的|我拍的|我[剛刚]拍的)(?:照片|自拍|相片)/.test(s);
  }
  function direct(actor,payload,history,settings){
    if(payload?.type!=="text"||payload.share||payload.commerce||payload.sharedSongId||
       payload.calendarCancelId||payload.requestSongRecommendation||payload.voiceRequested||
       !["chen","ashin","monster"].includes(actor)||!rules.enabled(settings))return;
    const original=String(payload.content||"").trim();
    const name=actor==="monster" ? /^(?:怪[獸兽]|[獸兽]哥|[溫温]尚翊)[，,！! ]*|(?:怪[獸兽]|[獸兽]哥|[溫温]尚翊)(?=[，,。！？!?~～ ]*$)/gu :
      /^(?:阿宏|阿信|信哥|[陳陈]信宏)[，,！! ]*|(?:阿宏|阿信|信哥|[陳陈]信宏)(?=[，,。！？!?~～ ]*$)/gu;
    const text=original.replace(name,"").replace(/^的/,"你的");
    if(discussingPhoto(text))return;
    if(!text||text.length>150||/(?:[幫帮]我[付買买]|代付|[報报][銷销]|[轉转][帳账帐賬]|[約约][會会]|[語语]音|推[薦荐].*歌|[圖图]片?[裡里]是|怎[麼么]|為什麼|为什么|什[麼么]意思|自拍技巧|拍得如何|好看[嗎吗]|[誰谁]拍)/.test(text))return;
    const bare=text.replace(/[，。！？,.!?\s「」“”]/gu,"");
    const keyword=rules.subjectKeyword(actor,bare)||/^(?:你(?:的|家(?:的)?)?)?(?:自拍|日常照|照片|吉他|[練练彈弹]琴(?:的[樣样]子)?|[貓猫]咪?|早餐|吐司|吃[麵面]|咖啡|甜[點点]|夜景|晚霞|街景|夕[陽阳]|天空|月亮|雪景|海[邊边]|[櫻樱]花|[樂乐]高|火[鍋锅]|[飛飞][機机]|彩虹|[撥拨]片|打字[機机]|[塗涂][鴉鸦]|[書书]桌|耳[機机]|[積积]木|玫瑰|雲海|云海|[藍蓝紅红]色?吉他|小象|[麵面][線线])$/.test(bare);
    if(!keyword&&!rules.asksPhoto(text)&&!/(?:想看|看看|[給给]我看)/.test(text))return;
    const year=rules.storyYear(settings);
    const query=keyword&&!rules.asksPhoto(text)?"想看"+text:text;
    const now=Date.now(),unavailable=new Set();
    // Include the pending turn just as in prepare(). Keep retries scoped to
    // this character, player and story, never to a global previous picture.
    const rows=history.concat({role:"user",time:now,content:query});
    const pick=()=>rules.choose(actor,query,rows,year,false,now,()=>0,unavailable);
    let key=pick();
    // An explicit named subject can replay its album once exhausted. Preserve
    // context for short follow-ups and never recycle a request for a different shot.
    if(!key && !/[再另換换重]/.test(bare) && (keyword||/(?:想看|看看|[發发傳传]一?[張张]|自拍)/.test(bare)) &&
       !/^(?:你(?:的)?)?(?:照片|相片|[圖图]片?)$/.test(bare) && history.some(m=>m.momentKey)){
      key=rules.choose(actor,query,rows.map(m=>m.role==="assistant"&&m.momentKey?{...m,momentKey:null}:m),year,false,now,()=>0,unavailable);
    }
    if(!key)return;
    const monster=actor==="monster";
    const story=settings.outputMode==="story"||settings.interactionMode==="story";
    return async()=>{
      let chosen=key;
      if(!await load(rules.lookup(key,actor))){
        unavailable.add(key);
        chosen=pick();
        if(!chosen||!await load(rules.lookup(chosen,actor))){
          return {content:monster?"欸，照片沒傳出去，等一下再試。":"這張沒傳過去耶，等一下再試一次好嗎？"};
        }
      }
      const repeat=history.filter(m=>m.role==="assistant"&&m.momentKey===chosen&&now-m.time<15*60000).length;
      const line=repeat>1?(monster?"這次盯著看喔，來了。":"來，這張有沒有跑到妳那邊？"):
        repeat?(monster?"我再傳一次，這次有了嗎？":"再給妳一次，這次看得到了嗎？"):
        lines[chosen]||(monster?"找到了，給妳看這張。":"翻相簿的時候，剛好看到這張。");
      const scene=repeat?"他又按了一次傳送。":monster?"他往前翻了幾張照片，挑中一張傳了過來。":"他在相簿裡停了一會兒，接著傳來一張舊照。";
      return {momentKey:chosen,storyMode:story,content:story?scene+"\n\n「"+line+"」":line};
    };
  }
  async function prepare(actor,pending,history,settings,request){
    try{
      if(pending.type!=="text"||discussingPhoto(pending.content)||/[報报][銷销]|[轉转][帳账帐賬]/.test(pending.content)||pending.calendarCancelId||pending.requestSongRecommendation||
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
    if(!rules.lookup(key,actor)||item?.role!=="assistant"||(item.type&&item.type!=="text")||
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
  // Older builds saved an automatic source line. Suppress only that exact
  // caption at read time, leaving the stored photo and player edits intact.
  function displayRecord(record){
    const prefix="line-preview-";
    if(!record?.caption||typeof record.id!=="string"||!record.id.startsWith(prefix))return record;
    const key=record.id.slice(prefix.length);
    const photo=rules.lookup(key,"monster")||rules.lookup(key,"ashin");
    return photo&&record.caption===photo.source+" · "+photo.date?{...record,caption:""}:record;
  }
  function bubble(m,actor){
    const p=forMessage(m,actor);
    if(!p)return "";
    return '<div class="lm-row"><button type="button" class="lm-image" data-lm-key="'+p.key+'" data-lm-actor="'+p.actor+'" aria-label="查看照片，'+p.alt+'">'+imageTag(p)+'</button></div>';
  }
  function enablePhotoZoom(dialog,img){
    const points=new Map();
    let scale=1,x=0,y=0,start=null,lastTap=null,maybeTap=false;
    const clamp=(v,range)=>Math.max(-range,Math.min(v,range));
    const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
    function place(next,dx,dy){
      const w=img.naturalWidth,h=img.naturalHeight;
      if(!w||!h)return;
      const fit=Math.min(img.clientWidth/w,img.clientHeight/h);
      scale=Math.max(1,Math.min(5,next));
      x=clamp(dx,Math.max(0,(w*fit*scale-dialog.clientWidth)/2));
      y=clamp(dy,Math.max(0,(h*fit*scale-dialog.clientHeight)/2));
      img.style.transform="translate3d("+x+"px,"+y+"px,0) scale("+scale+")";
      img.style.cursor=scale>1?"grab":"zoom-in";
    }
    const position=e=>({x:e.clientX-innerWidth/2,y:e.clientY-innerHeight/2});
    function gesture(){
      const [a,b]=points.values();
      return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.max(1,distance(a,b))}:{...a,span:1};
    }
    function begin(){start={...gesture(),scale,dx:x,dy:y,time:performance.now()}}
    img.draggable=false;
    img.onpointerdown=e=>{
      if(e.button!==0||points.size>=2)return;
      points.set(e.pointerId,position(e));
      img.setPointerCapture(e.pointerId);
      maybeTap=points.size===1;
      if(!maybeTap)lastTap=null;
      begin();
    };
    img.onpointermove=e=>{
      if(!points.has(e.pointerId))return;
      points.set(e.pointerId,position(e));
      const now=gesture();
      if(distance(now,start)>7)maybeTap=false;
      const next=Math.max(1,Math.min(5,start.scale*now.span/start.span));
      // Keep the same pixel under the fingers while pinching or panning.
      place(next,now.x-(start.x-start.dx)*next/start.scale,now.y-(start.y-start.dy)*next/start.scale);
    };
    img.onpointercancel=img.onlostpointercapture=img.onpointerup=e=>{
      if(!points.delete(e.pointerId))return;
      const p=position(e),time=performance.now();
      if(e.type==="pointerup"&&maybeTap&&time-start.time<350&&distance(p,start)<9){
        if(lastTap&&time-lastTap.time<340&&distance(lastTap,p)<35){
          if(scale>1)place(1,0,0);
          else place(2.5,-1.5*p.x,-1.5*p.y);
          lastTap=null;
        }else lastTap={...p,time};
      }else lastTap=null;
      maybeTap=false;
      if(points.size)begin();
    };
    const resize=()=>{points.clear();lastTap=null;place(1,0,0)};
    window.addEventListener("resize",resize);
    dialog.addEventListener("close",()=>window.removeEventListener("resize",resize),{once:true});
  }
  function view(photo,record){
    if(document.querySelector("dialog.lm-modal"))return;
    const dialog=document.createElement("dialog");
    dialog.className="lm-modal";
    dialog.setAttribute("aria-label",photo.alt);
    dialog.innerHTML='<button type="button" class="lm-close" aria-label="關閉照片">×</button><img>'+
      (record.blob?'<div class="lm-footer"><button type="button" class="lm-save">儲存到照片</button></div>':'');
    const img=dialog.querySelector("img");
    img.src=record.src;
    img.alt=photo.alt;
    document.body.append(dialog);
    dialog.addEventListener("close",()=>dialog.remove(),{once:true});
    dialog.onclick=e=>{if(e.target===dialog||e.target.closest(".lm-close"))dialog.close()};
    const save=dialog.querySelector(".lm-save");
    if(save)save.onclick=async()=>{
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
    enablePhotoZoom(dialog,img);
  }
  document.addEventListener("click",async e=>{
    // Sent photos already live in chat history. Never put them in the public photo cache.
    const sent=e.target.closest?.(".line-root .line-image-content > img,.line-root .role-message-photo");
    if(sent&&/^(?:data:image\/|blob:)/i.test(sent.src)){
      if(!document.querySelector("#lineMessageActionMenu"))view({alt:sent.alt},{src:sent.src});
      return;
    }
    const button=e.target.closest?.("button[data-lm-key]");
    if(!button)return;
    const p=rules.lookup(button.dataset.lmKey,button.dataset.lmActor);
    if(!p)return;
    const record=await load(p);
    if(record&&button.isConnected)view(p,record);
  });
  globalThis.LineMomentUI={warm,direct,prepare,attach,bubble,forMessage,imageTag,historyLabel,displayRecord,
    setup(base,save){endpoint=new URL("/line-moments/",base).href;savePhoto=save}};
})();
