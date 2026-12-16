// LINE attachments. Only player-to-player conversations use the text transport.
// Character messages keep the structured record on the device and send a caption.
(() => {
  "use strict";
  const MAX_LAT=85.051129;
  const esc=s=>String(s??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  const tidy=(s,max)=>typeof s==="string"?Array.from(s.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g," ").replace(/\s+/g," ").trim()).slice(0,max).join(""):"";
  const idOK=id=>typeof id==="string"&&/^[a-z0-9_-]{8,80}$/i.test(id);
  const codeOK=code=>typeof code==="string"&&/^(1128|1206)-[0-9A-Z]{8}$/.test(code)&&code.startsWith(document.documentElement.dataset.phone+"-");
  const dateOK=day=>typeof day==="string"&&/^[1-9]\d{3}-\d{2}-\d{2}$/.test(day)&&Number.isFinite(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day;
  const clockOK=t=>typeof t==="string"&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t);
  function clean(v,remote=false){
    if(!v||typeof v!=="object")return null;
    const {kind,lat,lon,id,day,time,code}=v;
    const name=tidy(v.name,80);
    if(kind==="location"&&name&&Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=MAX_LAT&&Math.abs(lon)<=180)
      return {kind,name,lat:+lat.toFixed(6),lon:+lon.toFixed(6),address:tidy(v.address,160)};
    if(kind==="contact"&&name){
      if(codeOK(code))return {kind,name,code};
      if(!remote&&typeof id==="string"&&/^[a-z0-9_-]{1,100}$/i.test(id))return {kind,name,id};
    }
    if(kind==="event"&&name&&idOK(id)&&dateOK(day)&&clockOK(time))return {kind,id,name,day,time,place:tidy(v.place,90)};
    if(kind==="poll"&&idOK(id)&&name&&Array.isArray(v.options)&&v.options.length>=2&&v.options.length<=8){
      const options=v.options.map(s=>tidy(s,40));
      if(options.every(Boolean)&&new Set(options).size===options.length)return {kind,id,name,options};
    }
    if(kind==="vote"&&idOK(id)&&name&&Number.isInteger(v.choice)&&v.choice>=0&&v.choice<8)
      return {kind,id,name,choice:v.choice};
    return null;
  }
  const ll=p=>p.lat.toFixed(6)+","+p.lon.toFixed(6);
  const apple=p=>"https://maps.apple.com/?ll="+ll(p)+"&q="+encodeURIComponent(p.name);
  const title={location:"位置資訊",contact:"聯絡資訊",event:"行事曆",poll:"投票",vote:"投票"};
  function caption(p){
    const prefix="["+title[p.kind]+"] ";
    switch(p.kind){
      case "vote":return prefix+"我投「"+p.name+"」";
      case "event":return prefix+p.name+" · "+p.day+" "+p.time+(p.place?" · "+p.place:"");
      case "poll":return prefix+p.name+"　"+p.options.join(" / ");
      default:return prefix+p.name;
    }
  }
  function prompt(p,state){
    const text=caption(p);
    if(p.kind==="poll"&&Array.isArray(state?.ballots)){
      const results=p.options.map((option,i)=>{
        const voters=state.ballots.filter(b=>b.choice===i).map(b=>b.id==="me"?"玩家":b.name);
        return option+"（"+voters.length+" 票"+(voters.length?"，"+voters.join("、"):"")+"）";
      });
      return "[群組投票] "+p.name+"　"+results.join(" / ");
    }
    if(p.kind==="poll")return text+"（若要參與，請以自己的語氣接話，表態時用「我投」加上以「」括住的單一選項原文）";
    if(p.kind==="location")return text+(p.name==="我的位置"?"（玩家分享了目前定位，未提供詳細地址或距離）":"（這是分享的地點，未必是玩家目前所在，沒有提供其他地址或距離）");
    return text;
  }
  // A location remains a usable map link even in a client without the card UI.
  function wire(value){
    const p=clean(value,true);
    if(!p)return "";
    if(p.kind==="location")return caption(p)+(p.address?" · "+p.address:"")+" "+apple(p);
    if(p.kind==="contact")return caption(p)+" · LINE ID "+p.code;
    return "["+title[p.kind]+"] "+JSON.stringify(p);
  }
  function parse(raw){
    if(typeof raw!=="string"||raw.length>2000||!raw.startsWith("["))return null;
    let p;
    try{
      if(raw.startsWith("[位置資訊] ")){
        const link=raw.lastIndexOf(" https://maps.apple.com/?");
        if(link<0)return null;
        const params=new URL(raw.slice(link+1)).searchParams;
        const [lat,lon]=(params.get("ll")||"").split(",").map(Number);
        const name=params.get("q");
        const address=raw.slice(("[位置資訊] "+name+" · ").length,link);
        p=clean({kind:"location",name,lat,lon,address},true);
      }else if(raw.startsWith("[聯絡資訊] ")){
        const m=raw.match(/^\[聯絡資訊\] (.+) · LINE ID (\S+)$/);
        if(m)p=clean({kind:"contact",name:m[1],code:m[2]},true);
      }else if(/^\[(投票|行事曆)\] \{/.test(raw)){
        p=clean(JSON.parse(raw.slice(raw.indexOf("{"))),true);
      }
      return p&&wire(p)===raw?p:null;
    }catch{return null}
  }
  const preview=s=>{const p=parse(s);return p?caption(p):s};
  const glyphs={
    location:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>',
    contact:'<rect x="2" y="4" width="20" height="16" rx="3"/><circle cx="8.5" cy="10" r="2.3"/><path d="M5 16c.5-3.8 6.5-3.8 7 0M15 10h4m-4 4h3"/>',
    event:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7.5 3v4m9-4v4M3 10h18M8 14h1m3 0h1m3 0h1M8 17h1m3 0h1"/>',
    poll:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 16v-4m4 4V7.5m4 8.5v-6"/>',
    vote:'<path d="m4 12 5 5L20 6"/>',
    back:'<path d="m15.5 3-9 9 9 9"/>',
    close:'<path d="m5 5 14 14M5 19 19 5"/>',
    next:'<path d="m9 5 7 7-7 7"/>',
    locate:'<path d="M3 11 21 3l-8 18-2-8Z"/>',
    search:'<circle cx="10" cy="10" r="7"/><path d="m16 16 5 5"/>'
  };
  const icon=k=>'<svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+glyphs[k]+'</svg>';
  const menu=()=>["location","contact","poll","event"].map(k=>'<button type="button" data-inbox="share" data-share-kind="'+k+'"><span>'+icon(k)+'</span>'+title[k]+'</button>').join("");
  const pin='<svg class="ls-pin" width="34" height="42" viewBox="0 0 34 42" aria-hidden="true"><path d="M17 41S1 26 1 16a16 16 0 1 1 32 0C33 26 17 41 17 41Z" fill="#08b957" stroke="white" stroke-width="1.6"/><circle cx="17" cy="16" r="6.3" fill="white"/></svg>';
  const mapModule=()=>import("./maps/line-picker.js?v=2");
  // Build links ourselves from checked coordinates. Received text never supplies HTML or an arbitrary URL.
  function card(value,mid="",state,message){
    const p=clean(value);
    if(!p)return "";
    if(p.kind==="event"&&window.LineEventView)return window.LineEventView.card(p,mid,esc,icon,message);
    const {kind,name}=p;
    const visual=kind==="location"?'<span class="ls-map-thumb"><line-mini-map data-lat="'+p.lat+'" data-lon="'+p.lon+'" aria-hidden="true"></line-mini-map>'+pin+'<small>© OpenStreetMap</small></span>':
      '<span class="ls-kind">'+icon(kind)+title[kind]+'</span>';
    const sub=kind==="location"?p.address||ll(p):kind==="event"?p.day+" "+p.time+(p.place?" · "+p.place:""):kind==="contact"?(p.code?"LINE ID "+p.code:"查看好友"):kind==="vote"?"查看投票結果":Array.isArray(state?.ballots)?LinePoll.summary(state.ballots):p.options.length+" 個選項 · 前往投票";
    return '<button type="button" class="ls-card ls-'+kind+'" data-inbox="share" data-share-mid="'+esc(mid)+'" data-share-record="'+esc(JSON.stringify(p))+'">'+visual+'<span class="ls-copy"><strong>'+esc(kind==="vote"?"我投「"+name+"」":name)+'</strong><small>'+esc(sub)+'</small></span></button>';
  }
  if(window.customElements&&!customElements.get("line-mini-map")){
    const observe=window.IntersectionObserver&&new IntersectionObserver(entries=>{
      for(const e of entries)e.target.visible(e.isIntersecting);
    });
    customElements.define("line-mini-map",class extends HTMLElement{
      connectedCallback(){if(observe)observe.observe(this);else this.visible(true)}
      disconnectedCallback(){observe?.unobserve(this);this.visible(false)}
      visible(on){
        if(!on){this.pending=null;this.dispose?.();this.dispose=null;return}
        if(this.pending||!this.isConnected)return;
        const token=this.pending={};
        mapModule().then(api=>{
          if(this.pending===token&&this.isConnected)this.dispose=api.thumbnail(this,{lat:+this.dataset.lat,lon:+this.dataset.lon});
        }).catch(()=>this.classList.add("ls-unavailable"));
      }
    });
  }

  // Votes are ordinary messages in the originating room. Only the latest valid
  // choice per actual sender counts. Never accept a voter identity from a card.
  function tally(poll,rows){
    const voters=new Map();
    const start=rows.findIndex(r=>r.share?.kind==="poll"&&r.share.id===poll.id);
    if(start>=0){
      let inReply=true;
      for(const r of rows.slice(start+1)){
        const p=r.share;
        if(p?.kind==="vote"&&p.id===poll.id&&poll.options[p.choice]===p.name&&r.actor)voters.set(r.actor,p.choice);
        if(!r.bot||p)inReply=false;
        if(inReply&&r.actor&&!voters.has(r.actor)){
          const m=r.text?.match(/我投「([^」]+)」/);
          const choice=m?poll.options.indexOf(m[1]):-1;
          if(choice>=0)voters.set(r.actor,choice);
        }
      }
    }
    return {counts:poll.options.map((_,i)=>[...voters.values()].filter(n=>n===i).length),mine:voters.get("me"),total:voters.size,voters};
  }
  const uid=()=>crypto.randomUUID();
  function ics(p){
    const encode=s=>s.replace(/[\\,;]/g,"\\$&");
    const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Phone//LINE Calendar//ZH","BEGIN:VEVENT",
      "UID:"+p.id+"@phone.local","DTSTAMP:"+new Date().toISOString().replace(/[-:]|\.\d+/g,""),
      "DTSTART:"+p.day.replaceAll("-","")+"T"+p.time.replace(":","")+"00",
      "SUMMARY:"+encode(p.name),"LOCATION:"+encode(p.place),"END:VEVENT","END:VCALENDAR"];
    return lines.join("\r\n")+"\r\n";
  }
  let session;
  function close(){
    if(!session)return;
    const s=session;session=null;
    s.abort.abort();
    s.root.remove();
    s.host.inert=s.inert;
    if(s.opener?.isConnected)s.opener.focus({preventScroll:true});
  }
  function sync(){if(session&&!session.valid())close()}
  function open(env,kind,view){
    close();
    const {host,valid}=env;
    if(!valid())return;
    const root=document.createElement("section");
    const abort=new AbortController(),signal=abort.signal,opener=host.querySelector(".li-plus");
    session={abort,root,host,valid,inert:host.inert,opener};
    host.inert=true;
    root.className="ls-sheet";
    root.setAttribute("role","dialog");root.setAttribute("aria-modal","true");
    root.setAttribute("aria-label",title[kind]);
    root.innerHTML='<header><button type="button" data-close aria-label="關閉">'+icon("close")+'</button><strong>'+title[kind]+'</strong><button type="button" data-send hidden>傳送</button></header><main></main>';
    host.parentElement.append(root);
    const $=s=>root.querySelector(s),main=$("main"),send=$("[data-send]"),heading=$("header strong");
    const alive=()=>!signal.aborted&&root.isConnected&&valid();
    $("[data-close]").onclick=close;
    $("[data-close]").focus({preventScroll:true});
    root.addEventListener("keydown",e=>{if(e.key==="Escape"&&!e.isComposing){e.stopPropagation();close()}});
    root.addEventListener("click",e=>e.stopPropagation());
    window.watchWritingViewport?.(root,preparing=>window.fitWritingViewport(root,main,{inline:true,preparing}),signal);
    function publish(value){
      const p=clean(value,env.social);
      if(!alive()){close();return}
      if(!p||send.disabled)return;
      if(env.busy()){env.toast("請等目前的訊息傳送完再試");return}
      send.disabled=true;
      close();
      Promise.resolve().then(()=>{if(valid())return env.send(p)}).catch(e=>env.toast(e.message||"訊息未能傳送"));
    }
    const row=(k,label,sub,index)=>'<button type="button" class="ls-row" data-row="'+index+'"><i>'+icon(k)+'</i><span><b>'+esc(label)+'</b><small>'+esc(sub)+'</small></span>'+icon("next")+'</button>';
    const actions=(items,handler)=>main.querySelectorAll("[data-row]").forEach(b=>b.onclick=()=>handler(items[+b.dataset.row]));
    const act=(label,fn)=>{send.hidden=false;send.disabled=false;send.textContent=label;send.onclick=fn};
    if(kind==="event"&&window.LineEventView){
      window.LineEventView.mount({env,root,main,view,alive,close,signal,esc,icon,publish,clean,ics});return;
    }
    if(kind==="location"){
      main.className="ls-map";
      main.innerHTML='<p role="status">正在載入地圖…</p>';
      mapModule().then(api=>{
        if(alive())api.mount({main,send,view,signal,icon,esc,pin,apple,ll,clean,publish,alive,recipient:env.recipient,social:env.social});
      }).catch(()=>{if(alive())main.innerHTML='<p role="alert">無法載入地圖，請確認網路後再開啟</p>'});
      return;
    }
    function contact(p){
      const sub=p.code?"LINE ID "+p.code:"角色好友";
      main.innerHTML='<div class="ls-detail">'+icon("contact")+'<h2>'+esc(p.name)+'</h2><p>'+esc(sub)+'</p><p>'+(view?"":'將這張聯絡人卡片傳給「'+esc(env.recipient)+'」')+'</p></div>';
      if(view){
        if(p.code&&env.ownCode===p.code)return;
        act(p.code?"查看":"聊天",()=>{if(alive()){close();env.visit(p)}});
      }else act("傳送",()=>publish(p));
    }
    if(kind==="contact"){
      if(view){contact(view);return}
      const list=env.contacts();
      main.innerHTML='<p>'+(env.social?"選擇要分享 LINE ID 的玩家":"選擇角色好友，僅分享顯示名稱")+'</p>'+
        list.map((p,i)=>row("contact",p.name,p.code||"角色好友",i)).join("")+(list.length?"":"<p>目前沒有可分享的好友</p>");
      actions(list,contact);
      return;
    }
    function poll(p){
      const {counts,mine,total}=tally(p,env.rows());
      heading.textContent="投票";
      main.innerHTML='<h2>'+esc(p.name)+'</h2><p>'+total+' 票 · 單選，可更改選擇</p>'+
        p.options.map((v,i)=>'<button type="button" class="ls-option" aria-pressed="'+(i===mine)+'" style="--portion:'+(total?counts[i]*100/total:0)+'%"><span>'+esc(v)+'</span><b>'+counts[i]+' 票</b></button>').join("");
      let choice=mine;
      act("投票",()=>publish({kind:"vote",id:p.id,choice,name:p.options[choice]}));
      send.disabled=true;
      const options=main.querySelectorAll(".ls-option");
      options.forEach((b,i)=>b.onclick=()=>{choice=i;send.disabled=i===mine;options.forEach(el=>el.setAttribute("aria-pressed",String(b===el)))});
    }
    function event(p){
      main.innerHTML='<div class="ls-detail">'+icon("event")+'<h2>'+esc(p.name)+'</h2><p>'+p.day+' '+p.time+'</p><p>'+esc(p.place)+'</p><a download="LINE.ics">加入行事曆</a></div>';
      const link=$(".ls-detail a"),url=URL.createObjectURL(new Blob([ics(p)],{type:"text/calendar;charset=utf-8"}));
      link.href=url;
      signal.addEventListener("abort",()=>URL.revokeObjectURL(url),{once:true});
    }
    const isPoll=kind==="poll"||kind==="vote";
    if(isPoll&&env.polls){
      LinePoll.mount({env,view,main,signal,alive,heading,send,act,esc,create,row});
      return;
    }
    const items=env.rows().map(r=>r.share).filter(p=>p?.kind===(isPoll?"poll":"event")).reverse();
    if(view){
      const p=kind==="vote"?items.find(x=>x.id===view.id):view;
      if(!p){main.innerHTML="<p>在目前的訊息中找不到這則投票</p>";return}
      if(isPoll)poll(p);else event(p);
      return;
    }
    function create(){
      heading.textContent=isPoll?"建立投票":"建立行程";
      const d=new Date(),today=new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
      const field=(name,label,max)=>'<label>'+label+'<input type="text" name="'+name+'" maxlength="'+max+'" autocomplete="off" placeholder="請輸入'+label+'"></label>';
      main.innerHTML='<form>'+field("title",isPoll?"投票主題":"行程名稱",80)+(isPoll?'<div class="ls-choices">'+field("option","選項 1",40)+field("option","選項 2",40)+'</div><button type="button" class="ls-add">＋ 新增選項</button>':'<label>日期<input type="date" name="day" value="'+today+'"></label><label>時間<input type="time" name="time" value="18:00"></label>'+field("place","地點（選填）",90))+'<p role="alert"></p><p>傳送至「'+esc(env.recipient)+'」</p></form>';
      if(!isPoll&&env.calendarAsk){
        const note=document.createElement("p");
        note.textContent="開始前 5 分鐘，"+env.recipient+" 會傳 LINE 問妳";
        $("form").appendChild(note);
      }
      const form=$("form");
      if(isPoll)$(".ls-add").onclick=()=>{
        const n=form.querySelectorAll("input[name=option]").length+1;
        $(".ls-choices").insertAdjacentHTML("beforeend",field("option","選項 "+n,40));
        $(".ls-add").hidden=n>=8;
      };
      form.onsubmit=e=>{
        e.preventDefault();
        const data=new FormData(form),name=data.get("title"),id=(isPoll&&env.polls?"v2-":"")+uid();
        const p=clean(isPoll?{kind:"poll",id,name,options:data.getAll("option").filter(s=>s.trim())}:
          {kind:"event",id,name,day:data.get("day"),time:data.get("time"),place:data.get("place")});
        if(!p){$("[role=alert]").textContent=isPoll?"請填主題及至少兩個不同的選項":"請填行程名稱及正確的日期和時間";return}
        publish(p);
      };
      act("傳送",()=>form.requestSubmit());
    }
    if(!items.length){create();return}
    act("新增",create);
    main.innerHTML=items.map((p,i)=>row(p.kind,p.name,isPoll?p.options.length+" 個選項":p.day+" "+p.time,i)).join("");
    actions(items,p=>{send.hidden=true;if(isPoll)poll(p);else event(p)});
  }
  window.LineShare={open,close,sync,clean,wire,parse,preview,card,caption,prompt,menu,tally,ics};
})();
