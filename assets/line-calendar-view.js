// The shared calendar is a view of this room's cards, not a second message store.
(() => {
  "use strict";
  const pad=n=>String(n).padStart(2,"0");
  const dayKey=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
  const dateAt=day=>new Date(day+"T12:00:00");
  const shortDay=day=>Number(day.slice(5,7))+"月"+Number(day.slice(8))+"日（"+"日一二三四五六"[dateAt(day).getDay()]+"）";
  const dateLabel=day=>day.slice(0,4)+"年"+shortDay(day);
  const status=(e,now)=>e.cancelled?"cancelled":e.at<=now?"done":"next";
  const labels={next:"即將到來",cancelled:"已取消",done:"已完成"};
  function entries(rows,now=Date.now()){
    const seen=new Set(),result=[];
    for(const r of rows){
      if(r.share?.kind!=="event"||r.unconfirmed)continue;
      const p=r.share,at=r.start||LineCalendar.start(p);
      if(!at||seen.has(p.id))continue;
      seen.add(p.id);
      const e={p,at,mine:r.actor==="me",cancelled:Number(r.cancelled)||0,reminded:!!r.reminded,
        retry:!!r.retry};
      e.state=status(e,now);
      result.push(e);
    }
    return result.sort((a,b)=>a.at-b.at);
  }
  function history(events,which){
    return events.filter(e=>e.state===which).sort((a,b)=>b.at-a.at);
  }
  function monthGrid(day){
    const d=dateAt(day.slice(0,7)+"-01"),offset=d.getDay();
    const cells=Math.ceil((offset+new Date(d.getFullYear(),d.getMonth()+1,0).getDate())/7)*7;
    d.setDate(1-offset);
    return Array.from({length:cells},()=>{const key=dayKey(d);d.setDate(d.getDate()+1);return key});
  }
  function card(p,mid,esc,icon,m={}){
    const cancelled=!!(m.calendarCancelledAt||m.calendarCancellation);
    const done=!cancelled&&(m.calendarStart||LineCalendar.start(p))<=Date.now();
    return '<button type="button" class="ls-card ls-event lc-card'+(cancelled?' lc-off':'')+'" data-inbox="share" data-share-mid="'+esc(mid)+'" data-share-record="'+esc(JSON.stringify(p))+'">'+
      '<span class="lc-band">'+icon("event")+(cancelled?'已取消行程':done?'已完成行程':'已建立行程')+'</span>'+
      '<span class="ls-copy"><strong>'+esc(p.name)+'</strong><small>'+esc(shortDay(p.day))+' '+p.time+'</small>'+
      (p.place?'<small>'+esc(p.place)+'</small>':'')+'</span><span class="lc-link">查看行程詳情</span></button>';
  }
  const paths={
    history:'<path d="M3 4v6h6M3.4 10a9 9 0 1 1 1 7M12 7v5l3 2"/>',
    more:'<g fill="currentColor" stroke="none"><circle cx="12" cy="5" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="12" cy="19" r="1.7"/></g>',
    plus:'<path d="M4 12h16M12 4v16"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6.5V12l4 2.5"/>',
    bell:'<path d="M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20q2 2 4 0M12 2v1"/>',
    copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V3H3v13h2"/>'
  };
  function mount({env,root,main,view,alive,close,signal,esc,icon,publish,clean,ics}){
    root.classList.add("lc");
    const $=s=>root.querySelector(s),head=$("header"),recipient=esc(env.recipient);
    const glyph=k=>paths[k]?'<svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[k]+'</svg>':icon(k);
    const btn=(key,label,content)=>'<button type="button" data-lc="'+key+'" aria-label="'+esc(label)+'">'+content+'</button>';
    const all=()=>entries(env.rows());
    let today=dayKey(new Date()),day=today,which="",mode="",selected="",timer,url="",sending=false;
    const release=()=>{clearTimeout(timer);if(url)URL.revokeObjectURL(url);url=""};
    signal.addEventListener("abort",release,{once:true});
    function top(next,title,right="",back=true){
      release();mode=next;main.scrollTop=0;
      head.innerHTML=(back?btn("back","返回",glyph("back")):btn("exit","關閉",glyph("close")))+
        '<strong>'+title+'</strong><div>'+right+'</div>';
      main.className="lc-"+mode;
      root.querySelector(".lc-overlay")?.remove();
      root.querySelector(".lc-add")?.remove();
      if(next!=="create"){
        const items=all(),nextTime=Math.min(new Date(new Date().setHours(24,0,0,0)).getTime(),...items.filter(e=>e.state==="next").map(e=>e.at));
        timer=setTimeout(refresh,Math.max(5,nextTime-Date.now()+10));
      }
    }
    function refresh(){
      if(!alive()||sending||mode==="create")return;
      const now=dayKey(new Date());
      if(day===today)day=now;
      today=now;
      if(mode==="detail")details(selected);
      else if(mode==="history")archive(which);
      else month();
    }
    document.addEventListener("visibilitychange",()=>{if(!document.hidden)refresh()},{signal});
    function item(e){
      const p=e.p;
      return '<button type="button" class="lc-item" data-event="'+esc(p.id)+'"><span><b>'+p.time+'</b>'+
        (e.reminded&&e.state==="next"?'<small>已提醒</small>':'')+'</span><span><strong>'+esc(p.name)+'</strong>'+
        (p.place?'<small>'+esc(p.place)+'</small>':'')+(e.retry?'<small class="lc-red">通知未送達</small>':'')+'</span>'+glyph("next")+'</button>';
    }
    function list(items,empty){
      let previous="";
      return items.map(e=>{
        const date=e.p.day,heading=previous===date?"":'<h3>'+esc(dateLabel(date))+'</h3>';
        previous=date;return heading+item(e);
      }).join("")||'<p class="lc-empty">'+empty+'</p>';
    }
    function month(){
      which="";selected="";
      top("month",recipient,btn("history","歷史紀錄",glyph("history")+'<span>歷史紀錄</span>'),false);
      const next=all().filter(e=>e.state==="next"),ym=day.slice(0,7);
      const grid=monthGrid(day),chosen=next.filter(e=>e.p.day===day);
      const byDay=new Map();
      for(const e of next){if(!byDay.has(e.p.day))byDay.set(e.p.day,[]);byDay.get(e.p.day).push(e)}
      const title=day.slice(0,4)+'年 '+Number(day.slice(5,7))+'月';
      main.innerHTML='<div class="lc-pager">'+btn("prev","上個月",glyph("back"))+'<b>'+title+'</b>'+btn("next","下個月",glyph("next"))+
        btn("today","回到今天","今天")+'</div><div class="lc-grid">'+'日一二三四五六'.split("").map(w=>'<small>'+w+'</small>').join("")+
        grid.map(k=>{
          const events=byDay.get(k)||[];
          return '<button type="button" data-date="'+k+'" aria-pressed="'+(k===day)+'" aria-label="'+esc(dateLabel(k))+'，'+events.length+' 個行程" class="'+
            (k===today?'current ':'')+(k.startsWith(ym)?'':'other')+'"><span>'+Number(k.slice(-2))+'</span>'+
            (events.length?'<b>'+esc(events[0].p.name)+'</b>'+(events.length>1?'<em>+'+(events.length-1)+'</em>':''):'')+'</button>';
        }).join("")+'</div><section class="lc-agenda"><h3>'+esc(shortDay(day))+(day===today?'・今天':'')+'</h3>'+
        (chosen.map(item).join("")||'<p>這天沒有行程</p>')+
        (next.some(e=>e.p.day!==day)?'<h4>即將到來</h4>'+list(next.filter(e=>e.p.day!==day),""):'')+'</section>';
      const plus=document.createElement("button");plus.type="button";plus.className="lc-add";plus.dataset.lc="add";
      plus.setAttribute("aria-label","新增行程");plus.innerHTML=glyph("plus");root.appendChild(plus);
    }
    function archive(filter){
      const events=all();
      which=filter||(events.some(e=>e.state==="cancelled")?"cancelled":"done");
      top("history","歷史紀錄");
      main.innerHTML='<div class="lc-segments">'+["done","cancelled"].map(k=>'<button type="button" data-lc="'+k+'" aria-pressed="'+(which===k)+'">'+labels[k]+'</button>').join("")+
        '</div>'+list(history(events,which),"還沒有"+labels[which]+"的行程");
    }
    function details(id){
      const e=all().find(e=>e.p.id===id);
      if(!e){env.toast("找不到這個行程");month();return}
      const p=e.p;day=p.day;selected=p.id;
      top("detail","行程詳情",btn("more","更多選項",glyph("more")));
      const field=(symbol,label,value)=>'<div class="lc-field">'+glyph(symbol)+'<span>'+label+'</span><b>'+esc(value)+'</b></div>';
      main.innerHTML='<div class="lc-title"><h2>'+esc(p.name)+'</h2>'+(e.state!=="next"?'<span class="'+(e.cancelled?"lc-red":"")+'">'+labels[e.state]+'</span>':'')+'</div>'+
        '<p class="lc-when">'+esc(dateLabel(p.day))+' '+p.time+'</p>'+
        field("event","共用行事曆",env.recipient)+(p.place?field("location","地點",p.place):"")+
        (env.calendarAsk?field("bell","提醒通知",e.cancelled?"已取消":e.reminded?"已提醒":e.state==="done"?"已結束":"5 分鐘前"):"")+
        (e.cancelled?field("clock","取消時間",new Date(e.cancelled).toLocaleString("zh-TW",{hour12:false,month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"})):"")+
        (e.retry?btn("retry","重新傳送取消通知","重新傳送取消通知"):"")+
        (e.state==="next"?'<a download="LINE.ics">加入行事曆</a>':btn("history","歷史紀錄","查看歷史紀錄"));
      if(e.state==="next"){
        url=URL.createObjectURL(new Blob([ics(p)],{type:"text/calendar;charset=utf-8"}));
        $("main a").href=url;
      }
    }
    function overlay(content,modal=false){
      $(".lc-overlay")?.remove();
      const el=document.createElement("div");
      el.className="lc-overlay"+(modal?" lc-modal":"");
      el.innerHTML='<section role="dialog" aria-modal="true">'+content+'</section>';
      root.appendChild(el);
      el.addEventListener("click",e=>{if(e.target===el&&!sending)el.remove()});
      el.querySelector("button")?.focus({preventScroll:true});
    }
    function options(){
      const e=all().find(e=>e.p.id===selected);
      if(!e)return month();
      overlay(btn("copy","複製",glyph("copy")+"複製")+
        (env.cancelEvent&&e.mine&&e.state==="next"?btn("cancel","取消行程",glyph("close")+"取消行程"):""));
    }
    function confirm(removing,p){
      const action=removing?"取消行程":"新增行程";
      overlay('<h2>'+action+'</h2><p>'+esc(p.name)+'<br>'+esc(shortDay(p.day))+' '+p.time+'</p>'+
        (removing?'<label><input type="checkbox" checked data-notify><span>傳送提醒至聊天室</span></label>':'')+
        '<div>'+btn("dismiss","返回","返回")+btn(removing?"confirm":"submit",action,action)+'</div>',true);
    }
    let draft;
    function create(copy){
      top("create","建立行程",btn("save","建立","建立"));
      const soon=new Date(Date.now()+3600000),start=copy&&day<today?today:day;
      const sameDay=start===today;
      const nextTime=pad(soon.getHours())+":"+pad(soon.getMinutes());
      main.innerHTML='<form><input name="title" aria-label="行程名稱" placeholder="行程名稱" maxlength="80" autocomplete="off" required>'+
        '<label>日期<input name="day" type="date" required></label><label>時間<input name="time" type="time" required></label>'+
        '<label>地點<input name="place" type="text" placeholder="選填" maxlength="90"></label><p role="alert"></p>'+
        (env.calendarAsk?'<p>'+glyph("bell")+"開始前 5 分鐘，"+recipient+" 會傳 LINE 問妳</p>":"")+
        '<p>共用行事曆・'+recipient+'</p>'+btn("month","查看行事曆",glyph("event")+"查看行事曆")+'</form>';
      const form=$("form"),fields=form.elements;
      fields.namedItem("title").value=copy?.name||"";
      fields.namedItem("day").value=!copy&&sameDay?dayKey(soon):start;
      fields.namedItem("time").value=copy?.time||(sameDay?nextTime:"18:00");
      fields.namedItem("place").value=copy?.place||"";
      form.onsubmit=e=>{
        e.preventDefault();
        const f=new FormData(form);
        draft=clean({kind:"event",id:crypto.randomUUID(),name:f.get("title"),day:f.get("day"),time:f.get("time"),place:f.get("place")});
        if(!draft||!LineCalendar.start(draft)){$("[role=alert]").textContent="請填寫行程名稱及正確的日期和時間";return}
        confirm(false,draft);
      };
    }
    async function cancel(retry){
      const entry=all().find(e=>e.p.id===selected);
      if(!entry?.mine||!env.cancelEvent||!(retry?entry.retry:entry.state==="next"))return refresh();
      if(env.busy()){env.toast("請等這則訊息傳送完再試");return}
      const notify=retry||$("[data-notify]").checked;
      sending=true;
      try{
        const done=env.cancelEvent(entry.p,notify,retry);
        close();
        await done;
      }catch(error){env.toast(error.message||"請重新開啟行事曆")}
      finally{sending=false}
    }
    root.addEventListener("click",event=>{
      const el=event.target.closest("button");
      if(!el||el.disabled||sending||!alive())return;
      if($(".lc-overlay")&&!el.closest(".lc-overlay"))return;
      if(el.dataset.date){day=el.dataset.date;month();return}
      if(el.dataset.event){details(el.dataset.event);return}
      const p=()=>all().find(e=>e.p.id===selected)?.p;
      switch(el.dataset.lc){
        case "exit":close();break;
        case "back":if(mode==="detail"&&which)archive(which);else month();break;
        case "today":day=dayKey(new Date());month();break;
        case "next":case "prev":{
          const d=dateAt(day);d.setDate(1);d.setMonth(d.getMonth()+(el.dataset.lc==="next"?1:-1));
          if(d.getFullYear()>=1000&&d.getFullYear()<=9999){day=dayKey(d);month()}break;
        }
        case "month":month();break;
        case "history":archive(mode==="detail"?all().find(e=>e.p.id===selected)?.state:"");break;
        case "done":case "cancelled":archive(el.dataset.lc);break;
        case "more":options();break;
        case "add":create();break;
        case "save":$("form").requestSubmit();break;
        case "submit":publish(draft);break;
        case "dismiss":$(".lc-overlay")?.remove();break;
        case "copy":create(p());break;
        case "cancel":if(p())confirm(true,p());break;
        case "confirm":cancel(false);break;
        case "retry":cancel(true);break;
      }
    });
    if(view)details(view.id);
    else if(env.calendarHome)month();
    else create();
  }
  window.LineEventView={mount,card,entries,history,monthGrid};
})();
