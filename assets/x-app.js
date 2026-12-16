(() => {
  "use strict";
  const W=window.XWorld;
  const esc=s=>String(s??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
  const logo='<path fill="currentColor" stroke="none" d="M2.2 2h6.2l5.07 6.8L19.35 2h2.29l-7.12 8.18L22.1 22h-6.18l-5.42-7.7L3.78 22H1.5l7.94-9.1zM5.27 3.55l11.49 16.9h2.22L7.52 3.55z" fill-rule="evenodd"/>';
  const icons={
    x:logo,
    home:"M2.5 9.4 12 2.5l9.5 6.9V21h-6.3v-5a3.2 3.2 0 0 0-6.4 0v5H2.5z",
    search:"M18 10.5a7.6 7.6 0 1 1-15.2 0 7.6 7.6 0 1 1 15.2 0m-2 5.2 5.3 5.5",
    bell:"M3 18h18l-1.8-3.8V10a7.2 7.2 0 1 0-14.4 0v4.2zM10 21q2 2.5 4 0",
    chat:"M5 4h14a2.5 2.5 0 0 1 2.5 2.5v11A2.5 2.5 0 0 1 19 20H5a2.5 2.5 0 0 1-2.5-2.5v-11A2.5 2.5 0 0 1 5 4zM3 6l9 7 9-7",
    lens:"M20.7 8.7A9 9 0 0 1 8 20l4-4m-9-1a9 9 0 0 1 12-11L9 11 22 2 11 15 2 22l9-11",
    reply:"M12 3h1.2a8 8 0 0 1 8 8 8.5 8.5 0 0 1-3.5 6.9L12 22v-3H11a8 8 0 1 1 0-16z",
    repost:"m1 8 4-4 4 4M5 4v12q0 3 3 3h4m11-3-4 4-4-4m4 4V8q0-3-3-3h-4",
    heart:"M12 21C4 16.2 2 12.6 2 8.5A5.3 5.3 0 0 1 12 6a5.3 5.3 0 0 1 10 2.5C22 12.6 20 16.2 12 21z",
    stats:"M4 20v-8M9.3 20V4m5.4 16V8M20 20v-5",
    mark:"M5 3h14v18l-7-4.8L5 21z",
    share:"M12 15V2.8m-4.6 5L12 3l4.6 4.8M4 13v6q0 2 2 2h12q2 0 2-2v-6",
    dots:'<g fill="currentColor" stroke="none"><circle cx="4.8" cy="12" r="1.65"/><circle cx="12" cy="12" r="1.65"/><circle cx="19.2" cy="12" r="1.65"/></g>',
    plus:"M12 3v18M3 12h18",back:"M20 12H4m7-7-7 7 7 7",close:"M5 5l14 14M5 19 19 5",down:"m6 9 6 6 6-6",
    adjust:"M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0m8 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
    person:"M16.5 7A4.5 4.5 0 1 1 7.5 7a4.5 4.5 0 1 1 9 0M3.5 21v-1q.7-6 8.5-6t8.5 6v1z",
    photo:"M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2zM3 17l5-5 4 4 4-6 5 7M9 8a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 1 1 2.2 0",
    quote:"M12 4H5q-2 0-2 2v13q0 2 2 2h13q2 0 2-2v-7m-11 3 1-4L19 2l3 3-9 9z",
    check:"m4 12 5 5L20 6",mute:"M3 10h4l5-5v14l-5-5H3zM16 9l6 6m0-6-6 6",
    trash:"M3 6h18M9 3h6M6 6l1 15h10l1-15m-8 4v7m4-7v7",
    copy:"M4 16H3V3h13v1M8 8h13v13H8z",send:"M2 3l20 9L2 21l3-9zm3 9h16",
    userplus:"M12 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M1 20q0-6 7-6t7 6M19 7v8m-4-4h8",
    world:"M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20",
    smile:"M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 14q4 5 8 0M8.5 9h.1m6.8 0h.1"
  };
  const ico=(name,size=22,fill=false)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" aria-hidden="true">${icons[name].startsWith("<")?icons[name]:'<path d="'+icons[name]+'"/>'}</svg>`;
  const icon=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><rect width="60" height="60" fill="#020202" rx="13"/><g color="white" transform="translate(9 9) scale(1.75)">${logo}</g></svg>`;
  const artTypes=["tower","cat","bus","blue","sea","red","night","pink","stage","bear","cinema","coffee","peach","mono","lilac","lemon","lime","ink","mint","ruby","slate","jade","sky"];
  function art(key){
    return "xx-art xx-"+(artTypes.includes(key)?key:"cat");
  }
  const av=(a,large="")=>`<span class="xx-avatar ${art(a?.avatar)} ${large}"></span>`;
  const cmd=(name,id="")=>`data-x="${name}" data-k="${esc(id)}"`;
  const btn=(action,label,inside,id="",cls="")=>`<button type="button" class="${cls}" ${cmd(action,id)} aria-label="${esc(label)}">${inside}</button>`;
  const fmt=n=>n>=10000?(n/10000).toFixed(1).replace(/\.0$/,"")+"萬":n>=1000?(n/1000).toFixed(1).replace(/\.0$/,"")+"K":n>0?n:"";
  const age=at=>{const n=(Date.now()-at)/1000,d=new Date(at);return n<60?"現在":n<3600?Math.floor(n/60)+"分":n<86400?Math.floor(n/3600)+"小時":(d.getMonth()+1)+"月"+d.getDate()+"日"};
  const empty=(title,desc="")=>`<div class="xx-empty"><strong>${title}</strong>${desc}</div>`;
  function load(store,key){
    const text=store.getItem(key);
    if(!text)return W.create();
    const s=JSON.parse(text);
    if(s?.v!==1||!Array.isArray(s.accounts)||!s.accounts.some(a=>a.id===s.active)||!Array.isArray(s.posts)||!Array.isArray(s.mail))throw Error("目前無法讀取 X，已保留原資料");
    return s;
  }
  let badgeTimer;
  function badge(env,current){
    clearTimeout(badgeTimer);
    let n=0;
    try{
      const c=env.context(),key=env.key(),store=env.store,now=Date.now();
      if(current||store.getItem(key)){
        const s=current||load(store,key);
        n=W.unread(s,c,now)+(c.stage&&s.stage!==c.stage?1:0);
        let due=Infinity;
        for(const rows of [s.posts,s.mail])for(const m of rows){
          if(m.to===s.active&&m.at>now&&m.at<due)due=m.at;
        }
        if(Number.isFinite(due))badgeTimer=setTimeout(()=>badge(env),Math.min(2147483647,due-now+40));
      }else if(c.stage)n=1;
    }catch{}
    document.querySelectorAll('[data-app-badge="x"]').forEach(el=>{el.hidden=n===0;el.textContent=n>99?"99+":String(n)});
  }
  let dispose;
  function close(){dispose?.();dispose=null}
  function open(host,env){
    close();
    const key=env.key(),store=env.store,ctx=env.context(),ctrl=new AbortController(),signal=ctrl.signal;
    const valid=()=>!env.leaving()&&env.key()===key;
    let state=load(store,key);
    if(W.evolve(state,ctx,Date.now()))store.setItem(key,JSON.stringify(state));
    host.innerHTML='<div class="app-status-spacer"></div><main class="xx" aria-label="X 遊戲內社群"></main><div class="app-homebar"></div>';
    const root=host.querySelector(".xx"),one=q=>root.querySelector(q);
    const active=()=>!signal.aborted&&root.isConnected&&env.visible();
    const stack=[];
    const by=id=>W.person(state,id);
    const account=()=>W.me(state);
    let snapshot,byId,counts;
    const items=()=>snapshot||W.visible(state,ctx,Date.now());
    const find=id=>!id?undefined:byId?byId.get(id):items().find(p=>p.id===id);
    let sheet=null,screen={page:"home",id:""},timer=0;
    function commit(fn){
      if(!valid())throw Error("故事或玩家已切換，請重新開啟 X");
      const next=load(store,key);
      if(next.active!==state.active)throw Error("帳號已切換，請重新開啟 X");
      const out=fn(next,W.me(next));
      try{store.setItem(key,JSON.stringify(next))}
      catch{throw Error("手機空間不足，這次變更尚未儲存")}
      state=next;badge(env,next);return out;
    }
    function toast(text){if(active())env.toast(text)}
    const wrap=fn=>async e=>{try{await fn(e)}catch(err){toast(err?.message||"暫時無法完成，請再試一次")}};
    function navigate(page,id="",extra={}){
      sheet=null;
      stack.push({...screen,y:one(".xx-scroll")?.scrollTop||0});
      screen={page,id,...extra};draw(0);
    }
    function reset(page="home"){
      sheet=null;stack.length=0;screen={page,id:""};draw(0);
    }
    function back(){
      if(sheet){sheet=null;overlay();return}
      screen=stack.pop()||{page:"home",id:""};draw(screen.y||0);
    }
    // Keep photo data out of both LINE's localStorage quota and model requests.
    const photos=new Map(),photoId=value=>typeof value==="string"&&/^shot-[a-f0-9-]{36}$/.test(value);
    function photoOp(op,id,data){
      const phone=window.StoryPhone,dbName=key.split(":")[0]+"-x-media-v1";
      return phone.withStore(phone,dbName,"shots",db=>new Promise((resolve,reject)=>{
        const tx=db.transaction("shots",op==="get"?"readonly":"readwrite");
        const store=tx.objectStore("shots"),row=key+"/"+id;
        const req=op==="put"?store.put({id:row,data}):op==="delete"?store.delete(row):store.get(row);
        tx.oncomplete=()=>resolve(req.result?.data);
        tx.onabort=tx.onerror=()=>reject(Error("照片未能儲存，請檢查手機空間"));
      }));
    }
    function fillPhotos(){
      for(const img of root.querySelectorAll("img[data-shot]:not([src])")){
        const id=img.dataset.shot;
        if(!photos.has(id))photos.set(id,photoOp("get",id).catch(()=>""));
        photos.get(id).then(src=>{
          if(!active()||!img.isConnected)return;
          if(src&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(src))img.src=src;
          else img.alt="照片已無法開啟";
        });
      }
    }

    const picture=p=>photoId(p?.pic)?
      `<img class="xx-img" data-shot="${p.pic}" alt="貼文照片">`:p?.pic&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(p.pic)?
      `<img class="xx-img" src="${p.pic}" alt="貼文照片">`:p?.art?`<span class="xx-img ${art(p.art)}" role="img" aria-label="底片相片"></span>`:"";
    const avatarBtn=(id,size="")=>btn("profile",by(id).name,av(by(id),size),id,"xx-avlink");
    const personHead=id=>`<span class="xx-whom" ${cmd("profile",id)}><b>${esc(by(id).name)}</b><span>@${esc(by(id).tag)}</span></span>`;
    function rich(t){
      return esc(t).replace(/#[\p{L}\p{N}_]+|@[a-z0-9_]+/giu,match=>`<span class="xx-link" ${cmd("term",match)}>${match}</span>`);
    }
    function quote(p){
      return !p?'<div class="xx-quote xx-gray">無法查看這則貼文</div>':
      `<div class="xx-quote" ${cmd("thread",p.id)}><div class="xx-row">${av(by(p.a),"tiny")}${personHead(p.a)}<small>· ${age(p.at)}</small></div><div class="xx-text">${rich(p.t)}</div>${picture(p)}</div>`;
    }
    const count=(p,kind)=>state.accounts.filter(a=>a[kind].includes(p.id)).length;
    const views=p=>{
      const age=Math.max(0,Date.now()-p.at);
      const seed=parseInt(p.id.slice(0,4),16);
      const reach=p.arc?47+seed%1924:13+seed%224;
      return (p.v||Math.max(1,Math.floor(reach*(1-Math.exp(-age/180000)))))+(p.reads||0);
    };
    function actions(p){
      const me=account(),v=views(p),seed=parseInt(p.id.slice(0,4),16);
      const total=k=>counts?counts[k].get(p.id)||0:items().filter(m=>m[k]===p.id).length;
      const action=(event,label,name,n,cls="",on=false)=>btn(event,label,ico(name,18,on&&name!=="repost")+(n?'<span>'+fmt(n)+'</span>':""),p.id,(on?"on ":"")+cls);
      return `<div class="xx-actions">
        ${action("reply","回覆","reply",total("p"))}
        ${action("repost","轉發或引用","repost",Math.floor(v/(66+seed%108))+count(p,"reposts")+total("q"),"xx-rt",me.reposts.includes(p.id))}
        ${action("like","喜歡","heart",Math.floor(v/(14+seed%18))+count(p,"likes"),"xx-like",me.likes.includes(p.id))}
        ${action("stats","查看次數","stats",views(p))}
        <span>${action("mark","加入書籤","mark",0,"xx-mark",me.marks.includes(p.id))}${action("share","分享","share")}</span>
      </div>`;
    }
    function post(p,big=false,line=false){
      if(!p)return empty("無法查看這則貼文");
      const a=by(p.a),to=p.p&&find(p.p),photo=picture(p);
      const info=big?`<div class="xx-who" ${cmd("profile",p.a)}><b>${esc(a.name)}</b><span>@${esc(a.tag)}</span></div>`:personHead(p.a)+`<small>· ${age(p.at)}</small>`;
      const stamp=new Date(p.at).toLocaleString("zh-TW",{hour:"numeric",minute:"2-digit"});
      return `<article class="xx-post${big?' xx-full':''}${line?' xx-line':''}" ${cmd("thread",p.id)} aria-label="${esc(a.name)}的貼文">
        ${avatarBtn(p.a)}
        <div class="xx-row xx-by">${info}${btn("more","更多",ico("dots",19),p.id,"xx-more")}</div>
        <div class="xx-body">${to&&!line?`<div class="xx-replying">回覆 ${rich('@'+by(to.a).tag)}</div>`:""}
        ${p.t?`<div class="xx-text">${rich(p.t)}</div>`:""}${photo?btn("image","查看圖片",photo,p.id,"xx-photo"):""}${p.q?quote(find(p.q)):""}
        ${big?`<div class="xx-stamp">${stamp} · ${new Date(p.at).toLocaleDateString("zh-TW")} · <b>${fmt(views(p))}</b> 次查看</div>`:""}
        ${actions(p)}</div></article>`;
    }
    const list=posts=>posts.length?posts.map(p=>post(p)).join(""):empty("這裡還沒有貼文");
    const tabs=(values,current,action="tab")=>'<div class="xx-tabs">'+values.map(([id,name])=>btn(action,name,"<span>"+name+"</span>",id,current===id?"selected":"")).join("")+"</div>";
    const menu=()=>btn("menu","帳號選單",av(account(),"mini"),"","xx-menu");
    const head=(title,sub="",right="",base=false)=>`<div class="xx-head">${base?menu():btn("back","返回",ico("back"))}<div class="xx-title">${esc(title)}${sub?`<small>${esc(sub)}</small>`:""}</div>${right}</div>`;
    const center=(name,cls="")=>`<div class="xx-header ${cls}">${name}</div>`;
    function timeline(){
      const a=account(),all=items();
      const reposted=state.accounts.filter(u=>u.id===a.id||a.following.includes(u.id)).flatMap(u=>u.reposts.map(find).filter(Boolean));
      if(a.tab==="following")return [...new Set([...reposted,...all.filter(p=>a.following.includes(p.a)||p.a===a.id)])];
      const top=all.filter(p=>!p.p);
      if(a.latest)return top;
      const starter=top.find(p=>p.clue&&!p.early);
      const freshRT=reposted.filter(p=>state.accounts.some(u=>u.reposts.includes(p.id)&&Date.now()-(u.repostedAt?.[p.id]||0)<900000));
      if(!starter)return [...new Set([...freshRT,...top])];
      const image=top.find(p=>p.a==="lens"&&p.art);
      const reactions=top.filter(p=>p.q&&p.arc===starter.arc);
      const order=[...freshRT,...top.filter(p=>p.at>(starter?.at||0)&&(!W.people[p.a]||p.to===a.id)),starter,reactions.find(p=>p.a==="dream"),reactions.find(p=>p.a==="salt"),image,...top];
      return [...new Set(order.filter(Boolean))];
    }
    function homePosts(){
      const rows=timeline(),a=account(),all=items(),limit=screen.limit||40;
      if(!rows.length)return empty("還沒有跟隨的貼文","到搜尋找幾個喜歡的帳號吧");
      const content=rows.slice(0,limit).map(p=>{
        const rt=state.accounts.find(b=>(b.id===a.id||a.following.includes(b.id))&&b.reposts.includes(p.id));
        const credit=rt?`<div class="xx-credit" ${cmd("profile",rt.id)}>${ico("repost",15)}${esc(rt.name)} 已轉發</div>`:"";
        if(a.latest||a.tab==="following"||!p.fan||p.p||p.q)return credit+post(p);
        const reply=all.find(r=>r.p===p.id&&!r.source);
        return credit+(reply?'<div class="xx-inline">'+post(p,false,true)+post(reply)+'</div>':post(p));
      }).join("");
      return content+(rows.length>limit?btn("older","顯示更多貼文","顯示更多貼文","","xx-morelink xx-link"):"");
    }
    function thread(id){
      const p=find(id),all=items();
      if(!p)return empty("這則貼文已無法查看");
      const chain=W.ancestors(all,p).slice(0,-1);
      const direct=all.filter(r=>r.p===id);
      const child=r=>{
        const kids=all.filter(k=>k.p===r.id);
        return post(r,false,kids.length>0)+kids.slice(0,2).map(k=>post(k)).join("")+(kids.length>2?btn("thread","顯示其他回覆","顯示其他回覆",r.id,"xx-link xx-morelink"):"");
      };
      const quotes=all.filter(r=>r.q===id);
      return chain.map(r=>post(r,false,true)).join("")+post(p,true)+
        tabs([["replies","回覆"],["quotes","引用 "+(quotes.length||"")]],screen.tab||"replies")+
        (screen.tab==="quotes"?list(quotes):direct.length?direct.map(child).join(""):empty("還沒有人回覆","搶先說說妳的想法"));
    }
    const fanList=(ids,act="profile")=>ids.map(id=>btn(act,by(id).name,av(by(id))+personHead(id)+ico(act==="dm"?"chat":"person",19),id,"xx-fan")).join("");
    const fanIds=()=>Object.keys(W.people).filter(id=>!account().muted.includes(id));
    function search(text){
      const all=items(),term=text.trim().toLowerCase();
      if(term){
        const people=[...fanIds(),...state.accounts.map(a=>a.id)].filter(id=>(by(id).name+" @"+by(id).tag).toLowerCase().includes(term));
        const hits=all.filter(r=>(r.t+" @"+by(r.a).tag+" "+by(r.a).name+" "+(r.topic?"#"+r.topic:"")).toLowerCase().includes(term));
        return fanList(people)+(hits.length?list(hits):people.length?"":empty("找不到相關結果","試試其他關鍵字或帳號"));
      }
      const tags=[...new Set(all.flatMap(p=>p.t.match(/#[\p{L}\p{N}_]+/gu)||[]))].slice(0,8);
      return `<h2>為你推薦的趨勢</h2>`+tags.map((t,i)=>{
        const posts=all.filter(p=>p.t.includes(t)||"#"+p.topic===t);
        return btn("term",t,`<small>${i+1} · ${posts[0]?.arc?"娛樂":"生活"} · 流行趨勢</small><b>${esc(t)}</b><small>${posts.length} 則貼文</small>`,t,"xx-trend");
      }).join("")+'<h2>你可能會喜歡</h2>'+fanList(fanIds().filter(id=>!account().following.includes(id)).slice(0,5));
    }
    function profile(id){
      const a=by(id),own=id===state.active,npc=!!W.people[id],followed=account().following.includes(id),muted=account().muted.includes(id);
      const all=items(),mine=all.filter(p=>p.a===id);
      const posts=screen.tab==="media"?mine.filter(p=>p.pic||p.art):screen.tab==="comments"?mine:
        all.filter(p=>p.a===id&&!p.p||a.reposts?.includes(p.id));
      return `<div class="xx-cover ${art(npc?"sea":"night")}"></div><div class="xx-profile">
        <div class="xx-row">${av(a,"large")}<span class="xx-gap"></span>${own?btn("edit","編輯個人資料","編輯個人資料","","xx-outline"):
        (npc?btn("dm","傳送訊息",ico("chat",18),id,"xx-round"):"")+btn("follow",followed?"正在跟隨":"跟隨",followed?"正在跟隨":"跟隨",id,followed?"xx-outline":"xx-dark")}
        </div><h2>${esc(a.name)}</h2><div class="xx-gray">@${esc(a.tag)}</div>
        <div class="xx-bio">${esc(a.bio)}</div>
        <b>${npc?103+id.length*17:a.following.length}</b> <span class="xx-gray">正在跟隨</span>　<b>${(npc?777+id.charCodeAt(0)*id.length:0)+state.accounts.filter(r=>r.following.includes(id)).length}</b> <span class="xx-gray">位跟隨者</span>
        ${muted?btn("mute","取消靜音","取消靜音",id,"xx-link"):""}</div>`+
        tabs([["posts","貼文"],["comments","回覆"],["media","媒體"]],screen.tab||"posts")+
        (posts.length?posts.map(p=>(p.a!==id?`<div class="xx-credit">${ico("repost",15)}${esc(a.name)} 已轉發</div>`:"")+post(p)).join(""):empty("這裡還沒有貼文"));
    }
    const myMail=()=>state.mail.filter(m=>(m.to===state.active||m.a===state.active)&&m.at<=Date.now()&&!account().muted.includes(m.a)).sort((a,b)=>a.at-b.at);
    function inbox(){
      const last=new Map();
      myMail().forEach(m=>{const id=m.a===state.active?m.to:m.a;last.delete(id);last.set(id,m)});
      return (last.size?Array.from(last).reverse().map(([id,m])=>btn("dm",by(id).name,av(by(id))+`<div>${personHead(id)}<div class="xx-snippet">${esc(m.t)}</div></div><small>${age(m.at)}</small>`,id,"xx-fan"+(m.a===id&&m.at>(account().mailSeen[id]||0)?" xx-unread":""))).join(""):empty("歡迎來到收件匣","在這裡和故事裡的粉絲私下聊天"))+
        '<h2>開始對話</h2>'+fanList(fanIds().filter(id=>!last.has(id)),"dm");
    }
    function dm(id){
      const a=by(id);
      return `<div class="xx-dm-top" ${cmd("profile",id)}>${av(a,"big")}<b>${esc(a.name)}</b><small>@${esc(a.tag)}</small>${esc(a.bio)}</div>`+myMail().filter(m=>m.to===id||m.a===id).map(m=>`<div class="xx-msg ${m.a===id?'':'out'}"><p>${esc(m.t)}</p><small>${age(m.at)}</small></div>`).join("");
    }
    function summary(){
      const all=items(),p=all.find(r=>r.clue&&!r.early)||all.find(r=>r.fan&&!r.p&&!r.q)||all.find(r=>!r.p&&!r.q);
      if(!p)return empty("還沒有討論串");
      const other=all.filter(r=>r.id!==p.id&&(p.arc?r.arc===p.arc:r.p===p.id||r.q===p.id));
      return `<div class="xx-brief">${ico("lens",36)}<h2>${p.topic?"#"+esc(p.topic):"大家在聊什麼"}</h2><p>${p.topic?"討論從 @"+by(p.a).tag+" 的這篇貼文開始。目前有 "+new Set(other.map(r=>r.a)).size+" 個其他帳號加入，以下是各方說法。":"這是故事裡最近的一則公開貼文。"}</p>${quote(p)}</div>`+list(other.length?other:all.filter(r=>r.id!==p.id).slice(0,5));
    }
    function draw(y=one(".xx-scroll")?.scrollTop||0){
      if(!active())return;
      snapshot=W.visible(state,ctx,Date.now());
      byId=new Map(snapshot.map(p=>[p.id,p]));
      counts={p:new Map(),q:new Map()};
      for(const r of snapshot)for(const k of ["p","q"])if(r[k])counts[k].set(r[k],(counts[k].get(r[k])||0)+1);
      let top="",body="",bottom="",floating=false;
      const {page,id,tab}=screen,a=account(),all=items(),isMail=page==="dm";
      const messages=myMail().filter(m=>m.to===a.id&&m.at>(a.mailSeen[m.a]||0)).length;
      const notes=W.notices(state,ctx,Date.now());
      const unread=notes.filter(n=>n.at>a.seen).length;
      switch(page){
        case "home":
          top=`<div class="xx-head">${menu()}${btn("top","回到最上方",ico("x",27),"","xx-logo")}${btn("adjust","時間軸設定",ico("adjust",21))}</div>`+
            tabs([["for","為你推薦"],["following","正在跟隨"]],a.tab,"feed");
          body=homePosts();floating=true;break;
        case "thread":
          top=head("貼文");body=thread(id);
          if(find(id))bottom=`<div class="xx-replybar">${menu()}${btn("reply","發佈回覆","發佈你的回覆",id,"xx-inputlook")}</div>`;
          break;
        case "explore":
          top=`<div class="xx-head">${menu()}<form class="xx-search" data-form="search">${ico("search",17)}<input type="text" enterkeyhint="search" maxlength="80" placeholder="搜尋 X" aria-label="搜尋 X" value="${esc(screen.term)}"></form>${btn("clear","清除搜尋",ico(screen.term?"close":"adjust",20))}</div>`;
          body=search(screen.term||"");floating=true;break;
        case "brief":top=head("焦點討論","遊戲內公開串文", "",true);body=summary();break;
        case "profile":top=head(by(id).name,all.filter(p=>p.a===id).length+" 則貼文");body=profile(id);floating=true;break;
        case "saves":top=head("紀錄","@"+a.tag);body=tabs([["marks","書籤"],["likes","喜歡的內容"]],tab||"marks")+list(a[tab||"marks"].map(find).filter(Boolean));break;
        case "alerts":{
          top=head("通知","",btn("adjust","偏好設定",ico("adjust",21)),true)+tabs([["all","全部"],["mentions","回覆"],["quotes","引用"]],tab||"all");
          const filtered=notes.filter(n=>!tab||tab==="all"||(tab==="quotes"?n.q:n.p));
          body=filtered.length?filtered.map(p=>`<div class="${p.at>a.seen?'xx-unread':''}">${p.q?'<div class="xx-credit">引用了你的貼文</div>':""}${post(p)}</div>`).join(""):empty("還沒有通知","有人回覆或引用你的貼文時，會出現在這裡");
          if(unread)commit((s,a)=>{a.seen=Date.now()});
          break;
        }
        case "inbox":top=head("訊息","","",true);body=inbox();break;
        case "dm":
          top=head(by(id).name,"@"+by(id).tag,avatarBtn(id,"mini"));body=dm(id);
          if(myMail().some(m=>m.a===id&&m.at>(a.mailSeen[id]||0)))commit((s,a)=>{a.mailSeen[id]=Date.now()});
          bottom=`<form class="xx-replybar" data-form="dm">${av(a,"mini")}<input type="text" name="msg" class="xx-inputlook" autocomplete="off" placeholder="開始新的訊息" maxlength="280" required><button type="submit" aria-label="送出訊息" class="xx-link">${ico("send")}</button></form>`;break;
      }
      const nav=[["home","首頁","home"],["explore","搜尋","search"],["brief","焦點討論","lens"],["alerts","通知","bell",page==="alerts"?0:unread],["inbox","訊息","chat",messages]];
      const navBar=bottom||'<nav class="xx-nav">'+nav.map(([to,label,ic,num])=>btn("nav",label,ico(ic,26,page===to&&["home","bell"].includes(ic))+(num?'<sup>'+fmt(num)+'</sup>':""),to,to===page?"xx-active":"")).join("")+"</nav>";
      root.innerHTML=`<div class="xx-frame">${center(top)}<div class="xx-scroll">${body}</div>
        ${floating?btn("compose","發佈貼文",ico("plus",29),"","xx-fab"):""}${navBar}</div><div class="xx-layer"></div>`;
      const box=one(".xx-scroll");box.scrollTop=y===Infinity?box.scrollHeight:y;
      snapshot=byId=counts=null;
      if(sheet)overlay();else fillPhotos();schedule();
    }
    const row=(action,label,ic,key="",extra="")=>btn(action,label,ico(ic,23)+esc(label),key,"xx-item "+extra);
    function accounts(){
      return state.accounts.map(a=>btn("switch",a.name,av(a,"mini")+personHead(a.id)+(a.id===state.active?ico("check",19):""),a.id,"xx-fan")).join("")+row("new","建立新帳號","userplus");
    }
    const inSheet=(inside,side=false)=>`<div class="xx-backdrop" ${cmd("dismiss")}></div><section role="dialog" class="${side?"xx-side":"xx-modal"}">${side?"":'<div class="xx-grip"></div>'}${inside}</section>`;
    function drawer(){
      const a=account();
      return inSheet(`<div class="xx-self">${avatarBtn(a.id,"big")}${btn("accounts","切換帳號",ico("dots"),"","xx-round")}</div>
      <div class="xx-myname" ${cmd("profile",a.id)}><strong>${esc(a.name)}</strong><small>@${esc(a.tag)}</small></div>
      <div class="xx-sizes"><b>${a.following.length}</b> 正在跟隨　<b>${state.accounts.filter(b=>b.following.includes(a.id)).length}</b> 位跟隨者</div>
      ${row("profile","個人資料","person",a.id)}${row("saves","紀錄","mark")}${row("edit","編輯個人資料","quote")}${row("adjust","設定","adjust")}
      <div class="xx-rule"></div>${accounts()}<small class="xx-caption">平行世界裡的 X · 虛構帳號與劇情<br>只在這支遊戲手機內互動</small>`,true);
    }
    function editor(edit){
      const a=edit?account():{name:"",tag:"",bio:"",avatar:"cat"};
      return `<form class="xx-editor" data-form="account"><div class="xx-head">${btn("dismiss","取消","取消")}<b>${edit?"編輯個人資料":"建立新帳號"}</b><button type="submit" class="xx-dark">${edit?"儲存":"建立"}</button></div>
      <div class="xx-compose-scroll"><div class="xx-choices">${artTypes.map(k=>`<label><input type="radio" name="avatar" value="${k}" ${a.avatar===k?"checked":""} aria-label="${k}">${av({avatar:k})}</label>`).join("")}</div>
      <label class="xx-field">名稱<input type="text" name="nickname" maxlength="25" autocomplete="off" value="${esc(a.name)}" placeholder="想怎麼被稱呼？" required></label>
      <label class="xx-field">使用者名稱<input type="text" name="tag" autocomplete="off" autocapitalize="none" maxlength="16" placeholder="@username" value="${esc(a.tag)}" required></label>
      <label class="xx-field">自我介紹<textarea rows="3" maxlength="120" name="bio">${esc(a.bio)}</textarea></label>
      <small>這是故事內帳號，不連接真實 X。其他人只看得到這個帳號的公開資料。</small></div></form>`;
    }
    function composer(){
      const a=account(),p=sheet.id&&find(sheet.id),reply=sheet.mode==="reply",q=sheet.mode==="quote";
      return `<form class="xx-editor" data-form="post">
        <div class="xx-head">${btn("dismiss","取消","取消")}${btn("as","選擇發文帳號","@"+esc(a.tag)+ico("down",16),"","xx-as")}
        <button type="submit" class="xx-submit" disabled>${reply?"回覆":"發佈"}</button></div>
        <div class="xx-compose-scroll">
        ${reply&&p?`<div class="xx-parent">${av(by(p.a))}<div>${personHead(p.a)}<div class="xx-text">${rich(p.t)}</div><small>回覆 @${esc(by(p.a).tag)}</small></div></div>`:""}
        <div class="xx-write">${av(a)}<div><textarea name="text" maxlength="560" placeholder="${reply?"發佈你的回覆":q?"加入留言":"有什麼新鮮事？"}" aria-label="貼文內容"></textarea>
        <div class="xx-preview"></div>${q?quote(p):""}</div></div>
        </div>
        <div class="xx-reach">${ico("world",17)} 遊戲內所有人都可以回覆</div>
        <div class="xx-tools">
        <label aria-label="新增照片">${ico("photo")}<input type="file" accept="image/jpeg,image/png,image/webp,image/heic" hidden></label>
        ${btn("emoji","表情符號",ico("smile"))}${btn("hashtag","加入標籤","#")}${btn("mention","提及帳號","@")}
        <span class="xx-gap"></span><span class="xx-count"></span></div><div class="xx-extras"></div></form>`;
    }
    function meter(){
      const field=one('[name="text"]');if(!field)return;
      const n=Array.from(field.value.trim()).length;
      one(".xx-submit").disabled=(!sheet.photo&&!n)||n>280||!!sheet.busy;
      const ring=one(".xx-count");
      ring.style.setProperty("--n",Math.min(100,n*100/280)+"%");ring.textContent=n>=255?280-n:"";
      ring.classList.toggle("over",n>280);
    }
    function overlay(){
      let html="",focus="";
      const el=one(".xx-layer"),a=account();
      const {type,id}=sheet||{},p=find(id);
      switch(type){
        case "menu":html=drawer();break;
        case "accounts":html=inSheet(accounts());break;
        case "edit":case "new":html=editor(type==="edit");break;
        case "adjust":html=inSheet('<h2>時間軸設定</h2>'+row("sort","為你推薦",a.latest?"home":"check","rank")+row("sort","最新貼文優先",a.latest?"check":"home","latest")+'<h3>已靜音的帳號</h3>'+(a.muted.length?a.muted.map(k=>row("mute","取消靜音 @"+by(k).tag,"mute",k)).join(""):'<p class="xx-caption">尚未將任何人靜音</p>'));break;
        case "repost":html=inSheet(row("rt",a.reposts.includes(id)?"取消轉發":"轉發","repost",id)+row("quote","引用","quote",id));break;
        case "stats":html=inSheet('<h2>'+fmt(views(p))+' 次查看</h2><p class="xx-caption">故事中這則貼文的瀏覽次數，同一帳號可能看過多次。</p>');break;
        case "more":html=inSheet((p.a===a.id?row("delete","刪除貼文","trash",id,"xx-danger"):
          row("follow",(a.following.includes(p.a)?"取消跟隨":"跟隨")+" @"+by(p.a).tag,"person",p.a)+row("mute","靜音 @"+by(p.a).tag,"mute",p.a))+
          row("mark",a.marks.includes(id)?"移除書籤":"加入書籤","mark",id));break;
        case "delete":html=inSheet('<h2>要刪除貼文嗎？</h2>'+row("confirmDelete","刪除","trash",id,"xx-danger"));break;
        case "share":html=inSheet(row("copy","複製貼文文字","copy",id)+row("quote","引用貼文","quote",id)+'<h3>透過遊戲內私訊分享</h3>'+fanList(fanIds(),"shareDM"));break;
        case "image":html=`<div class="xx-lightbox" ${cmd("dismiss")}>${btn("dismiss","關閉",ico("close"))}${picture(p)}</div>`;break;
        case "compose":html=composer();focus='[name="text"]';break;
      }
      if(sheet&&!["menu","edit","new","compose","image"].includes(type))html=html.replace("</section>",btn("dismiss","取消","取消","","xx-cancel")+"</section>");
      el.innerHTML=html;fillPhotos();
      if(focus){one(focus).focus({preventScroll:true});meter()}
    }
    function begin(type,id=""){sheet={type,id};overlay()}
    function compose(mode,id=""){
      if(mode!=="compose"&&!find(id))return;
      sheet={type:"compose",mode,id};overlay();
    }
    function refresh(){
      const activeId=state.active;
      if(!valid()){env.home();return}
      state=load(store,key);
      if(state.active!==activeId){reset();return}
      if(!sheet&&!one("input:focus,textarea:focus"))draw();
      else schedule();
    }
    // Wake up for a scheduled post rather than re-reading every photo on a polling loop.
    function schedule(){
      clearTimeout(timer);
      const now=Date.now();
      let next=Infinity;
      for(const rows of [state.posts,state.mail])for(const m of rows){
        if(m.at>now&&m.at<next)next=m.at;
      }
      if(!Number.isFinite(next))return;
      const arrive=wrap(()=>{
        if(!active())return;
        if(!valid()){env.home();return}
        if(sheet||one("input:focus,textarea:focus")){
          timer=setTimeout(arrive,1200);return;
        }
        if(screen.page==="dm")draw(Infinity);
        else if(screen.page==="home"&&one(".xx-scroll").scrollTop>55){
          if(!one(".xx-new"))one(".xx-frame").insertAdjacentHTML("beforeend",btn("top","顯示新貼文","↑ 顯示新貼文","","xx-new"));
          schedule();
        }else draw();
      });
      timer=setTimeout(arrive,Math.min(2147483647,next-now+40));
    }
    async function send(options){
      const ai=env.configured();
      const draft=sheet,author=state.active;
      const photo=options.photo?"shot-"+crypto.randomUUID():"";
      let job;
      if(photo){
        draft.busy=true;meter();
        try{await photoOp("put",photo,options.photo)}
        catch{if(sheet===draft){draft.busy=false;meter()}throw Error("未能儲存照片，貼文仍在草稿中")}
      }
      try{
        if(photo&&(sheet!==draft||!active()||author!==state.active))throw Error("草稿已變更，未發佈照片");
        job=commit(s=>{
          const turn=W.publish(s,ctx,Date.now(),options,ai);
          if(photo)turn.entry.pic=photo;
          return turn;
        });
        if(photo)photos.set(photo,Promise.resolve(options.photo));
      }catch(e){
        if(photo){
          if(sheet===draft){draft.busy=false;meter()}
          await photoOp("delete",photo).catch(()=>{});
        }
        throw e;
      }
      sheet=null;
      if(job.mail)draw(Infinity);
      else if(options.parent&&screen.page==="thread"&&screen.id===options.parent){
        screen.tab="replies";draw();
        const reply=one('.xx-post[data-k="'+job.entry.id+'"]');
        reply?.scrollIntoView({block:"nearest"});
      }
      else navigate("thread",job.entry.id);
      if(!ai||!job.plans.length)return;
      let answer;
      try{
        const res=await env.request(job.payload,AbortSignal.timeout(30000));
        if(res.ok)answer=(await res.json()).replies;
      }catch{}
      // Never redirect a late response to another player, story, or selected account.
      if(!valid())return;
      const updated=load(store,key);
      if(!W.settle(updated,job,answer,Date.now()))return;
      store.setItem(key,JSON.stringify(updated));
      badge(env,updated);
      if(active()&&updated.active===state.active){state=updated;schedule()}
      else window.dispatchEvent(new CustomEvent("x-settled",{detail:key}));
    }
    async function shrink(file){
      const url=URL.createObjectURL(file),image=new Image();
      try{
        image.src=url;await image.decode();
        const ratio=Math.min(1,800/Math.max(image.naturalWidth,image.naturalHeight));
        const canvas=document.createElement("canvas");
        canvas.width=Math.round(image.naturalWidth*ratio);canvas.height=Math.round(image.naturalHeight*ratio);
        const ctx=canvas.getContext("2d");ctx.fillStyle="white";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
        const pic=canvas.toDataURL("image/jpeg",.76);
        if(pic.length>420000)throw Error();
        return pic;
      }catch{throw Error("無法加入這張照片，請換一張較小的圖片")}
      finally{URL.revokeObjectURL(url)}
    }
    root.addEventListener("change",wrap(async e=>{
      const file=e.target.files?.[0];if(!file||sheet?.type!=="compose")return;
      const initial=sheet;if(initial.busy)return;initial.busy=true;meter();
      try{
        const pic=await shrink(file);
        if(sheet!==initial||!active())return;
        sheet.photo=pic;
        one(".xx-preview").innerHTML=picture({pic})+btn("unpic","移除照片",ico("close",17));
      }finally{if(sheet===initial){initial.busy=false;meter()}}
    }),{signal});
    root.addEventListener("submit",wrap(async e=>{
      e.preventDefault();e.stopPropagation();
      const form=e.target,values=new FormData(form);
      switch(form.dataset.form){
        case "search":screen.term=form.querySelector("input").value;draw(0);break;
        case "account":{
          const edit=sheet.type==="edit";
          commit(s=>W.account(s,{name:values.get("nickname"),tag:values.get("tag"),avatar:values.get("avatar"),bio:values.get("bio")},edit));
          if(edit){sheet=null;draw()}else{reset();toast("已切換至 @"+account().tag)}
          break;
        }
        case "dm":await send({mail:screen.id,text:values.get("msg")});break;
        case "post":{
          if(sheet.busy)return;
          const {id,mode,photo}=sheet;
          await send({text:values.get("text"),parent:mode==="reply"?id:"",quote:mode==="quote"?id:"",photo});break;
        }
      }
    }),{signal});
    root.addEventListener("input",e=>{
      const el=e.target;
      if(el.name==="text"){el.style.height="auto";el.style.height=el.scrollHeight+"px";meter()}
      if(el.closest(".xx-search")){screen.term=el.value;one(".xx-scroll").innerHTML=search(screen.term);fillPhotos();one(".xx-scroll").scrollTop=0}
    },{signal});
    root.addEventListener("click",wrap(async e=>{
      const b=e.target.closest("button[data-x]")||e.target.closest("[data-x]");
      if(!b||!root.contains(b))return;
      e.preventDefault();e.stopPropagation();
      if(!valid()){env.home();return}
      const {x,k}=b.dataset;
      if(sheet?.type==="compose"&&sheet.busy)return;
      if(sheet?.type==="compose"&&!["as","dismiss","switch","emoji","insert","mention","hashtag","unpic"].includes(x))return;
      if(["menu","new","edit","accounts","adjust","image","stats","share","more","delete","repost"].includes(x)){begin(x,k);return}
      if(["compose","reply","quote"].includes(x)){compose(x,k);return}
      if(["profile","saves","dm"].includes(x)){
        if(x==="dm"&&account().muted.includes(k)){toast("請先取消靜音");return}
        navigate(x,k);if(x==="dm")one(".xx-scroll").scrollTop=one(".xx-scroll").scrollHeight;return;
      }
      if(["like","rt","mark","follow","mute"].includes(x)){
        const prop={like:"likes",rt:"reposts",mark:"marks",follow:"following",mute:"muted"}[x];
        commit((s,a)=>{
          W.toggle(a[prop],k);
          if(x==="rt"){
            a.repostedAt||={};
            if(a.reposts.includes(k))a.repostedAt[k]=Date.now();else delete a.repostedAt[k];
          }
        });sheet=null;
        if(x==="mute")reset();else draw();
        return;
      }
      if(x==="switch"){
        if(!state.accounts.some(a=>a.id===k))return;
        const editing=sheet?.type==="compose";
        commit(s=>{s.active=k});
        if(editing){
          one(".xx-as").innerHTML="@"+esc(account().tag)+ico("down",16);one(".xx-write .xx-avatar").outerHTML=av(account());
          one(".xx-extras").replaceChildren();return;
        }
        reset();return;
      }
      if(x==="as"||x==="emoji"||x==="mention"){
        const extras=one(".xx-extras");if(extras.children.length){extras.replaceChildren();return}
        extras.innerHTML=x==="as"?state.accounts.map(a=>btn("switch",a.name,av(a,"tiny")+" @"+esc(a.tag),a.id)).join(""):
          (x==="emoji"?["😂","🥹","🫠","🙃","😭","😌","🥲","🤍","🫶","👀","🤡","🤔"]:fanIds().map(id=>"@"+by(id).tag+" ")).map(t=>btn("insert",t,esc(t),t)).join("");
        return;
      }
      if(x==="hashtag"||x==="insert"){
        const input=one('[name="text"]');input.setRangeText(x==="insert"?k:"#",input.selectionStart,input.selectionEnd,"end");
        one(".xx-extras").replaceChildren();input.focus();input.dispatchEvent(new Event("input",{bubbles:true}));return;
      }
      if(x==="unpic"){sheet.photo="";one(".xx-preview").replaceChildren();one('[type="file"]').value="";meter();return}
      if(x==="dismiss"){
        if(sheet?.type==="compose"&&(one('[name="text"]').value||sheet.photo)&&!confirm("捨棄這則草稿？"))return;
        sheet=null;draw();return;
      }
      if(x==="thread"){
        if(screen.page==="thread"&&screen.id===k)return;
        commit(s=>{const p=s.posts.find(r=>r.id===k);if(p)p.reads=(p.reads||0)+1});
        navigate("thread",k);return;
      }
      if(x==="confirmDelete"){
        const shot=commit((s,a)=>{
          const removed=s.posts.find(p=>p.a===a.id&&p.id===k);
          if(!removed)return;
          s.posts=s.posts.filter(p=>p.id!==k&&p.source!==k);
          for(const b of s.accounts)for(const prop of ["likes","marks","reposts"])b[prop]=b[prop].filter(v=>v!==k);
          return removed.pic;
        });
        reset();
        if(photoId(shot)){
          photos.delete(shot);await photoOp("delete",shot);
        }
        return;
      }
      if(x==="copy"){
        const p=find(k);
        await navigator.clipboard.writeText("【遊戲內虛構貼文】@"+by(p.a).tag+"　"+p.t);
        sheet=null;overlay();toast("已複製文字");return;
      }
      if(x==="shareDM"){
        const p=find(sheet.id);sheet=null;navigate("dm",k);
        await send({mail:k,text:Array.from("@"+by(p.a).tag+"　"+(p.t||"分享了照片")).slice(0,280).join("")});return;
      }
      if(x==="older"){screen.limit=(screen.limit||40)+40;draw();return}
      if(x==="top"){state=load(store,key);draw(0);return}
      if(x==="sort"){commit((s,a)=>{a.latest=k==="latest"});reset();return}
      if(x==="term"){navigate("explore","",{term:k});return}
      if(x==="clear"){if(screen.term)reset("explore");else begin("adjust");return}
      if(x==="feed"){screen.limit=40;commit((s,a)=>{a.tab=k});draw(0);return}
      if(x==="nav"){reset(k);return}
      if(x==="tab"){screen.tab=k;draw();return}
      if(x==="back")back();
    }),{signal});
    window.addEventListener("x-settled",wrap(e=>{if(e.detail===key)refresh()}),{signal});
    window.addEventListener("storage",wrap(e=>{if(e.key?.endsWith(key)||!valid())refresh()}),{signal});
    window.watchWritingViewport?.(root,preparing=>{
      const editor=one(".xx-editor")||one(".xx-frame");
      return window.fitWritingViewport(editor,one(".xx-compose-scroll"),{preparing});
    },signal);
    dispose=()=>{ctrl.abort();clearTimeout(timer);root.remove()};
    badge(env,state);draw(0);
  }
  window.XPhone={open,close,icon,badge};
})();
