(() => {

  "use strict";
  const span=n=>n?.kind==="widget"?[n.size==="s"?2:4,n.size==="l"?4:2]:[1,1];
  const copy=data=>JSON.parse(JSON.stringify(data));
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const widgetNames={weather:"天氣",calendar:"行事曆",clock:"時鐘",photos:"照片",notes:"備忘錄",birthday:"生日倒數"};
  const sizes={weather:"sm",calendar:"sml",clock:"sm",photos:"sml",notes:"sm",birthday:"sm"};
  const labelFor={settings:"設定",messages:"訊息",music:"音樂",mail:"郵件",phone:"電話",wallet:"錢包"};
  const groups=[
    ["社群",["instagram","line","messages","phone","mail"]],
    ["攝影",["camera","photos","instagram"]],
    ["購物",["shopee","taobao","boutique","apple-store","wallet","hungrypanda","meituan"]],
    ["美食",["hungrypanda","meituan"]],
    ["遊戲",["flight","drawguess","encore","seaside-kitchen","pixel-town","pet-house"]],
    ["工具程式",["clock","settings","weather","voice-memos","maps","safari","appstore"]],
    ["生活",["notes","calendar","date","weather","pet-house"]]
  ];
  const folderTitle=(a,b)=>groups.slice().reverse().find(([,ids])=>ids.includes(a)&&ids.includes(b))?.[0]||"資料夾";
  const uid=prefix=>prefix+"-"+crypto.randomUUID();
  // Positions 0..23 belong to the first page. Negative slots belong to the Dock.
  const capacity=24;
  function cells(item,at=item.at){
    const [w,h]=span(item);
    if(!Number.isSafeInteger(at)||at< -4||at>capacity*99)return [];
    if(at<0)return w===1?[at]:[];
    if(at%4+w>4||at%capacity+4*(h-1)>=capacity)return [];
    return Array.from({length:w*h},(_,i)=>at+(i%w)+Math.floor(i/w)*4);
  }
  function occupancy(items){
    const slots=new Map();
    for(const item of items)for(const n of cells(item))slots.set(n,item);
    return slots;
  }
  function firstFit(items,item,start=0){
    const taken=occupancy(items);
    for(let n=Math.max(0,start);n<=capacity*99;n++){
      const group=cells(item,n);
      if(group.length&&!group.some(i=>taken.has(i)))return n;
    }
    return -1;
  }
  function pin(items,item,at){
    const blocked=new Set(cells(item,at));
    if(!blocked.size)return false;
    const conflicts=items.filter(i=>cells(i).some(n=>blocked.has(n))).sort((a,b)=>a.at-b.at);
    for(const displaced of conflicts)items.splice(items.indexOf(displaced),1);
    item.at=at;
    items.push(item);
    for(const displaced of conflicts){
      let free=firstFit(items,displaced,Math.floor(Math.max(0,at)/capacity)*capacity);
      if(free<0)free=firstFit(items,displaced);
      if(free<0)return false;
      items.push({...displaced,at:free});
    }
    return true;
  }
  const app=(id,at)=>({id,kind:"app",at});
  function normalize(nodes){
    for(let i=nodes.length-1;i>=0;i--){
      const obj=nodes[i];
      if(obj.kind!=="folder"||obj.children.length>1)continue;
      if(!obj.children.length)nodes.splice(i,1);
      else nodes[i]=app(obj.children[0],obj.at);
    }
    // Drop only completely empty pages, retaining every intentional gap within a page.
    const pages=[...new Set(nodes.filter(n=>n.at>=0).map(n=>Math.floor(n.at/capacity)))].sort((a,b)=>a-b);
    for(const item of nodes)if(item.at>=0)item.at=pages.indexOf(Math.floor(item.at/capacity))*capacity+item.at%capacity;
    return nodes;
  }
  function defaultBoard(ids,dock,project){
    const items=[{kind:"widget",id:"initial-left",widget:project==="1128"?"notes":"weather",at:0,size:"s"},
      {kind:"widget",id:"initial-right",widget:"calendar",at:2,size:"s"}];
    let next=8;
    for(const id of ids)items.push(app(id,dock.includes(id)?-1-dock.indexOf(id):next++));
    return {v:1,items,hidden:[]};
  }
  function restore(raw,ids,dock,project){
    if(raw?.v!==1||!Array.isArray(raw.items))return defaultBoard(ids,dock,project);
    const items=[],known=new Set(ids),keys=new Set(ids);
    const take=k=>typeof k==="string"&&known.delete(k);
    const hidden=Array.isArray(raw.hidden)?raw.hidden.filter(take):[];
    for(const row of raw.items.slice(0,200)){
      if(!row||typeof row.id!=="string")continue;
      let item;
      if(row.kind==="app"){
        if(!take(row.id))continue;
        item=app(row.id,row.at);
      }else{
        if(keys.has(row.id)||!/^[\w-]{1,90}$/.test(row.id))continue;
        keys.add(row.id);
        if(row.kind==="folder"&&Array.isArray(row.children)){
          item={kind:"folder",at:row.at,id:row.id,name:String(row.name||"資料夾").slice(0,32),children:row.children.filter(take)};
        }else if(row.kind==="widget"&&Object.hasOwn(sizes,row.widget)&&["s","m","l"].includes(row.size)&&sizes[row.widget].includes(row.size)){
          item={id:row.id,kind:"widget",at:row.at,widget:row.widget,size:row.size};
          if(item.widget==="photos"&&typeof row.photo==="string")item.photo=row.photo;
        }else continue;
      }
      const taken=occupancy(items),slots=cells(item);
      if(!slots.length||slots.some(n=>taken.has(n)))item.at=firstFit(items,item);
      items.push(item);
    }
    // New apps installed after a layout was saved are added without resetting that layout.
    for(const id of known)items.push(app(id,firstFit(items,app(id))));
    return {v:1,items:normalize(items),hidden};
  }
  function extract(items,key){
    const index=items.findIndex(n=>n.id===key);
    if(index>=0)return items.splice(index,1)[0];
    const parent=items.find(n=>n.children?.includes(key));
    if(parent){
      parent.children.splice(parent.children.indexOf(key),1);
      return app(key,parent.at);
    }
  }
  // Keep the page numbers and source folder stable until the finger lifts.
  function planMove(board,key,to,merge=false){
    const next=copy(board),items=next.items;
    const parent=items.find(n=>n.children?.includes(key));
    const item=extract(items,key);
    if(!item||!cells(item,to).length||(!parent&&item.at===to))return board;
    const before=item.at,occupied=occupancy(items),target=occupied.get(to);
    if(merge&&item.kind==="app"&&target&&target!==parent&&target.kind!=="widget"){
      if(target.kind==="folder")target.children.push(key);
      else {
        target.name=folderTitle(target.id,key);
        target.children=[target.id,key];
        target.id=uid("folder");target.kind="folder";
      }
    }else if(target&&target.kind!=="widget"&&item.kind!=="widget"){
      let gap=before;
      if(parent||Math.floor(before/capacity)!==Math.floor(to/capacity)){
        // On a different surface, open a gap toward its first free position.
        const start=to<0?-1:Math.floor(to/capacity)*capacity,count=to<0?4:capacity;
        const slots=Array.from({length:count},(_,k)=>start+(to<0?-k:k));
        const index=slots.indexOf(to);
        gap=slots.slice(index+1).concat(slots.slice(0,index).reverse()).find(n=>!occupied.has(n));
        // A full page spills into the next page along the path to the lifted app.
        if(gap===undefined&&!parent&&before>=0&&to>=0)gap=before;
      }
      if(gap!==undefined){
        const step=Math.sign(gap-to);
        for(let n=to+step;n!==gap;n+=step)if(!occupied.has(n)){gap=n;break}
        const n0=Math.min(gap,to),n1=Math.max(gap,to);
        const middle=items.filter(i=>i.kind!=="widget"&&i.at>=n0&&i.at<=n1).sort((a,b)=>gap<to?a.at-b.at:b.at-a.at);
        let previous=gap;
        for(const i of middle)[i.at,previous]=[previous,i.at];
        items.push({...item,at:to});
      }else if(!parent){
        target.at=before;items.push({...item,at:to});
      }else if(!pin(items,item,to))return board;
    }else if(!pin(items,item,to))return board;
    return next;
  }
  function move(board,key,to,merge){
    const next=planMove(board,key,to,merge);
    if(next!==board)normalize(next.items);
    return next;
  }
  const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const make=(tag,cls,parent)=>{
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    if(parent)parent.append(el);
    return el;
  };
  const glyphs={
    grid:"M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
    plus:"M12 4v16M4 12h16",close:"M5 5l14 14M19 5L5 19",
    trash:"M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7",
    photo:"M2 4h20v16H2zM3 17l6-7 5 6 3-3 5 5M15 9a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0",
    text:"M4 6v-2h16v2M12 4v16M8 20h8",up:"M5 14l7-7 7 7",right:"M9 5l7 7-7 7",back:"M15 5l-7 7 7 7",
    reset:"M4 12a8 8 0 1 1 3 6M4 5v7h7",search:"M18 10a8 8 0 1 0-16 0 8 8 0 1 0 16 0M16 16l6 6",
    stack:"M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",
    pencil:"M4 15L17 2l5 5-13 13-7 2zM14 5l5 5",out:"M10 4H4v16h16v-6M12 12l9-9M13 3h8v8"
  };
  const icon=(k,size=20)=>`<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${glyphs[k]}"/></svg>`;
  const btn=(action,html,value="",cls="",label="")=>`<button type="button" class="${cls}" data-hd-action="${action}" data-v="${esc(value)}" ${label?`aria-label="${esc(label)}"`:""}>${html}</button>`;
  const storageKey=id=>id+":phone-desktop:v1";
  const read=id=>{try{return JSON.parse(localStorage.getItem(storageKey(id)))}catch{return null}};
  const hasWeather=id=>id==="1206"||read(id)?.items?.some?.(w=>w.widget==="weather")===true;

  function mount(env){

    const {home,apps,dockIds,project,iconWrap,tap,toast}=env;
    const ids=apps.map(a=>a.id);
    const pager=home.querySelector("#homePager"),dock=home.querySelector("#dock"),dots=home.querySelector(".page-dots");
    const track=make("div","hd-track"),shelf=make("div","hd-shelf",home),toolbar=make("div","hd-tools",home);
    const folderView=make("div","hd-folder-view",home),panel=make("div","hd-panel",home),guide=make("div","hd-guide",home);
    const art=new Map(),names=new Map(),objectURLs=new Map();
    const reduced=matchMedia("(prefers-reduced-motion:reduce)");
    const one=(q,el=home)=>el.querySelector(q);
    const many=(q,el=home)=>Array.from(el.querySelectorAll(q));
    const visible=()=>!document.hidden&&home.classList.contains("visible");
    const byId=id=>board.items.find(i=>i.id===id);
    const get=id=>byId(id)||(art.has(id)?app(id):null);
    const itemName=i=>i.kind==="widget"?widgetNames[i.widget]:i.kind==="folder"?i.name:names.get(i.id);
    const square=id=>art.get(id)?.querySelector(".app-icon")?.cloneNode(true);
    const badge=()=>'<span class="app-icon-badge" data-app-badge="line" hidden></span>';
    const shelfIcon=id=>{const el=art.get(id);if(el&&el.parentElement!==shelf)shelf.append(el)};
    let board=restore(read(project),ids,dockIds,project);
    let page=0,nPages=1,edit=false,folder="",subPage=0,modal="",selection=null;
    let pointer=null,swallow=false,drag=null,edgeTimer,holdTimer,modeTimer,clockTimer,temporary=[],photoEpoch=0,lastDate="";
    let lastBoard=null;
    const save=()=>{try{localStorage.setItem(storageKey(project),JSON.stringify(board))}catch{toast("儲存空間不足，這次排列只能暫時保留")}};
    function commit(next,follow="",previous){
      if(next!==board)lastBoard=board;
      board=next;
      normalize(board.items);
      if(follow&&byId(follow)?.at>=0)page=Math.floor(byId(follow).at/capacity);
      save();paint(previous);tap(6);
    }
    const nameOf=id=>names.get(id)||widgetNames[id]||"";
    for(const a of apps){
      const name=labelFor[a.id]||a.name;
      const box=make("div");
      box.innerHTML=iconWrap({...a,name},false);
      const node=box.firstElementChild;
      node.setAttribute("aria-label","開啟"+name);
      art.set(a.id,node);names.set(a.id,name);
    }
    pager.replaceChildren(track);
    shelf.hidden=true;folderView.hidden=true;panel.hidden=true;guide.hidden=true;
    home.classList.add("hd-ready");
    toolbar.innerHTML=btn("editMenu","編輯")+btn("done","完成");
    const mergeHint=make("span","hd-merge-hint",toolbar);
    mergeHint.setAttribute("role","status");
    // Fixed app buttons live in one place, including when a folder is closed.
    // This keeps Spotlight, live icons and the LINE badge connected.
    function itemBox(i,index){
      const cell=make("div","hd-cell hd-"+(i.kind==="widget"?"widget-slot":i.kind));
      cell.dataset.key=i.id;
      cell.style.setProperty("--phase",-(index%7)*.056+"s");
      if(i.kind==="app")cell.append(art.get(i.id));
      else if(i.kind==="folder"){
        const button=make("button","app-icon-wrap",cell);
        button.type="button";
        button.setAttribute("aria-label","資料夾 "+i.name);
        const box=make("span","app-icon hd-mini",button);
        for(const id of i.children.slice(0,9)){
          const preview=square(id);
          preview.className="hd-mini-item";box.append(preview);
        }
        if(i.children.includes("line"))button.insertAdjacentHTML("beforeend",badge());
        make("span","app-label",button).textContent=i.name;
      }else{
        const w=make("button","hd-widget hd-"+i.size,cell);
        w.type="button";w.dataset.homeWidget=i.widget==="birthday"?"calendar":i.widget;
        w.setAttribute("aria-label","開啟"+itemName(i));
        w.innerHTML=widgetBody(i);
        make("span","app-label",cell).textContent=itemName(i);
        cell.dataset.size=i.size;
        cell.insertAdjacentHTML("beforeend",btn("customize",icon("pencil",13),i.id,"hd-custom","編輯小工具"));
      }
      cell.insertAdjacentHTML("beforeend",btn("remove","",i.id,"hd-minus","移除"+itemName(i)));
      return cell;
    }
    function badges(){
      const n=env.unread();
      for(const badge of many('[data-app-badge="line"]')){
        badge.textContent=n>99?"99+":String(n);badge.hidden=n<1;
      }
    }
    function slide(n,smooth=true){
      page=clamp(n,0,nPages-1);
      track.style.transition=smooth&&!reduced.matches?"transform .27s cubic-bezier(.22,.68,.34,1)":"none";
      track.style.transform=`translate3d(${-page*100}%,0,0)`;
      [...track.children].forEach((p,j)=>p.inert=j!==page);
      [...dots.children].forEach((b,j)=>{
        if(j===page)b.setAttribute("aria-current","page");
        else b.removeAttribute("aria-current");
      });
    }
    function paint(previous=cellPositions()){
      const pages=Math.max(1,...board.items.map(it=>Math.floor(it.at/capacity)+1));
      nPages=pages+(edit?1:0);
      page=Math.min(page,nPages-1);
      track.replaceChildren();dock.replaceChildren();dots.replaceChildren();
      dots.hidden=nPages===1;
      const grids=[];
      for(let i=0;i<nPages;i++){
        const screen=make("div","hd-page",track);
        screen.setAttribute("aria-label",`第 ${i+1} 頁`);
        const grid=make("div","hd-grid",screen);
        grids.push(grid);
        dots.insertAdjacentHTML("beforeend",btn("page","",i,"",`第 ${i+1} 頁`));
      }
      const all=new Set(ids);
      for(const [n,it] of board.items.entries()){
        const cell=itemBox(it,n);
        if(it.kind==="app")all.delete(it.id);
        if(it.at<0){
          cell.style.gridColumn=String(-it.at);cell.style.gridRow="1";
          dock.append(cell);
        }else{
          const [w,h]=span(it);
          cell.style.gridColumn=`${it.at%4+1}/span ${w}`;
          cell.style.gridRow=`${Math.floor(it.at%capacity/4)+1}/span ${h}`;
          grids[Math.floor(it.at/capacity)].append(cell);
        }
      }
      all.forEach(shelfIcon);
      slide(page,false);
      drawFolder();badges();
      if(previous?.size){
        for(const box of many(".hd-cell")){
          const prior=previous.get(box.dataset.key);
          if(!prior||!prior.width)continue;
          const next=box.getBoundingClientRect(),x=prior.left-next.left,y=prior.top-next.top;
          if((x||y)&&Math.abs(x)<home.clientWidth)box.animate([{transform:`translate(${x}px,${y}px)`},{transform:"none"}],{duration:220,easing:"ease-out"});
        }
      }
      updateClock();
    }
    function drawFolder(rename=false){
      const f=byId(folder);
      for(const btn of many("button[data-app]",folderView))if(!board.items.some(n=>n.id===btn.dataset.app))shelfIcon(btn.dataset.app);
      folderView.replaceChildren();
      if(f?.kind!=="folder"||drag?.out){
        if(!drag?.out)folder="";
        folderView.hidden=true;home.classList.remove("hd-open");return;
      }
      home.classList.add("hd-open");folderView.hidden=false;
      const box=make("div","hd-folder-body",folderView);
      const name=make("input","hd-title",box);
      name.maxLength=32;name.value=f.name;name.readOnly=!edit;name.setAttribute("aria-label","資料夾名稱");
      name.onfocus=()=>{if(!name.readOnly)name.select()};
      name.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();name.blur()}};
      name.onblur=()=>{
        if(!name.isConnected)return;
        const text=name.value.trim()||f.name;name.value=text;
        if(text!==f.name){
          f.name=text;save();
          const label=one(`[data-key="${f.id}"] .app-label`,pager)||one(`[data-key="${f.id}"] .app-label`,dock);
          if(label){label.textContent=text;label.parentElement.setAttribute("aria-label","資料夾 "+text)}
        }
      };
      const pages=Math.ceil(f.children.length/9);
      subPage=clamp(subPage,0,pages-1);
      const inner=make("div","hd-folder-glass",box),grid=make("div","hd-folder-grid",inner);
      f.children.slice(subPage*9,subPage*9+9).forEach((id,i)=>grid.append(itemBox(app(id),i)));
      if(pages>1){
        const bar=make("div","hd-folder-pages",inner);
        for(let j=0;j<pages;j++)bar.insertAdjacentHTML("beforeend",btn("subpage","",j,j===subPage?"on":"",`資料夾第 ${j+1} 頁`));
      }
      if(rename){name.focus({preventScroll:true});name.select()}
    }
    function closeFolder(){
      one(".hd-title")?.blur();
      folder="";subPage=0;drawFolder();
    }
    function setEdit(on){
      if(on===edit)return;
      edit=on;home.classList.toggle("hd-edit",on);
      if(!on){closeFolder();closePanel()}
      paint();
    }
    function goBack(){
      if(modal)closePanel();
      else if(folder)closeFolder();
      else if(edit)setEdit(false);
      else return false;
      return true;
    }


    // Only a local record ID is stored for Photos. Do not persist blobs or previews.
    function usable(r){
      return r?.blob&&!r.deleted&&!r.ph?.deletedAt&&!r.ph?.hidden&&!["sticker","avatar","shared"].includes(r.album)&&!r.type?.startsWith("video/");
    }
    async function loadPhotos(){
      const epoch=++photoEpoch;
      const wanted=new Set(board.items.filter(i=>i.widget==="photos"&&i.photo).map(i=>i.photo));
      for(const [k,url] of objectURLs)if(!wanted.has(k)){
        URL.revokeObjectURL(url);objectURLs.delete(k);
      }
      await Promise.all([...wanted].map(async id=>{
        let record=null;
        try{record=await env.photo(id)}catch{}
        if(epoch!==photoEpoch||!visible())return;
        if(objectURLs.has(id))URL.revokeObjectURL(objectURLs.get(id));
        if(usable(record))objectURLs.set(id,URL.createObjectURL(record.blob));
        else objectURLs.delete(id);
      }));
      if(epoch===photoEpoch)refreshWidgets("photos");
    }
    function dial(){
      const ticks=Array.from({length:60},(_,i)=>`<path transform="rotate(${i*6} 50 50)" d="M50 3v${i%5?2:5}" stroke="${i%5?"#b4b4ba":"#151516"}" stroke-width="${i%5?.6:1.3}"/>`).join("");
      const digits=Array.from({length:12},(_,i)=>`<text x="${50+35*Math.sin(i*Math.PI/6)}" y="${54-35*Math.cos(i*Math.PI/6)}">${i||12}</text>`).join("");
      return `<svg class="hd-dial" viewBox="0 0 100 100" text-anchor="middle" font-size="11.8" font-weight="500"><circle cx="50" cy="50" r="50" fill="white"/>${ticks}${digits}
        <g stroke-linecap="round" stroke="#111" stroke-width="3.4"><path d="M50 50V30"/><path d="M50 50V21"/><path d="M50 58V5" stroke="#ff8d00" stroke-width="1.25"/></g>
        <circle cx="50" cy="50" r="3" fill="#151515"/><circle cx="50" cy="50" r="1.65" fill="#ff8d00"/></svg>`;
    }
    const weekday=d=>new Intl.DateTimeFormat("zh-TW",{weekday:"long"}).format(d);
    let checkedHour=-1;
    function updateClock(){
      const now=new Date(),sec=now.getSeconds(),min=now.getMinutes()+sec/60;
      for(const svg of many(".hd-dial")){
        const hands=svg.querySelector("g").children;
        [now.getHours()*30+min/2,min*6,sec*6].forEach((deg,i)=>hands[i].setAttribute("transform",`rotate(${deg} 50 50)`));
      }
      if(checkedHour!==now.getHours()&&visible()){
        checkedHour=now.getHours();
        if(board.items.some(i=>i.widget==="weather"))env.weather()?.refreshDesktop?.();
      }
      const stamp=now.toDateString();
      if(stamp!==lastDate){
        lastDate=stamp;
        if(art.has("calendar")&&window.systemArtwork)one(".app-icon",art.get("calendar")).innerHTML=window.systemArtwork("calendar");
        refreshWidgets("calendar");refreshWidgets("birthday");refreshWidgets("notes");
      }
      for(const line of many(".hd-time"))line.textContent=now.toLocaleTimeString("zh-TW",{hourCycle:"h23",hour:"2-digit",minute:"2-digit"});
    }
    function widgetBody(item){
      const w=item.widget,now=new Date(),m=now.getMonth()+1,day=now.getDate(),small=item.size==="s";
      let html="",style="";
      if(w==="calendar"){
        const next=env.nextEvent(now);
        const label=next?(next.days===0?"今天":next.days===1?"明天":`還有 ${next.days} 天`):"";
        const event=next?`<strong>${esc(next.event.title)}</strong><span>${label}</span>`:`<span>目前沒有行程</span>`;
        const month=`<div class="hd-month"><b>${m}月</b><div>${Array.from("日一二三四五六",d=>`<i>${d}</i>`).join("")}${env.month(now,"")}</div></div>`;
        const date=`<div class="hd-cal-today"><b>${weekday(now)}</b><strong>${day}</strong><div class="hd-event">${event}</div></div>`;
        html=small?(project==="1128"?month+(next?'<div class="hd-next">'+esc(label+" · "+next.event.title)+'</div>':""):date):date+month;
      }else if(w==="notes"){
        const note=env.note(now);
        const [title,...lines]=note.split("\n");
        html=`<div class="hd-note-head">${icon("pencil",15)} 備忘錄</div><div class="hd-note-text"><b>${esc(title)}</b><span>${esc(lines.join("\n").trim())}</span></div>`;
      }else if(w==="birthday"){
        const nov=project==="1128",name=env.leadName?.()||(nov?"溫尚翊":"陳信宏"),mm=nov?11:12,dd=nov?28:6,y=now.getFullYear();
        const today=Date.UTC(y,m-1,day),year=y+Number(today>Date.UTC(y,mm-1,dd)),days=(Date.UTC(year,mm-1,dd)-today)/86400000;
        html=`<div><b>${esc(name)}的生日</b><span>${mm} 月 ${dd} 日</span></div>
        <svg class="hd-heart" viewBox="0 0 100 100"><path d="M50 86C39 78 7 56 7 34C7 8 39 6 50 28C61 6 93 8 93 34C93 56 61 78 50 86Z" fill="currentColor"/></svg><strong>${days?`${days} <small>天</small>`:"生日快樂"}</strong>`;
      }else if(w==="clock"){
        html=dial()+(small?"":`<div><b>當地時間</b><span class="hd-time"></span><span>${m} 月 ${day} 日 ${weekday(now)}</span></div>`);
      }else if(w==="weather"){
        const d=env.weather()?.desktop?.()||{};
        style=d.background||"";
        html=`<div class="hd-conditions"><b>${esc(d.place||"天氣")}</b><strong>${esc(d.temp||"—°")}</strong><span>${d.glyph||""}${esc(d.label||"選擇城市")}</span><small>${esc(d.range||"點一下查看天氣")}</small></div>
        ${!small?`<div class="hd-forecast">${d.hours?.length?d.hours.map(hour=>`<div><small>${esc(hour.time)}</small>${hour.glyph}<span>${esc(hour.temp)}</span></div>`).join(""):""}</div>`:""}<span class="hd-credit">Open-Meteo</span>`;
      }else if(w==="photos"){
        const url=objectURLs.get(item.photo);
        html=url?`<img src="${esc(url)}" alt="選取的相片" draggable="false">`:`${icon("photo",34)}<span>${item.photo?"請重新選擇照片":"選擇照片"}</span>`;
      }
      return `<div class="hd-face hd-w-${w}" ${style?`style="background:${esc(style)}"`:""}>${html}</div>`;
    }
    function refreshWidgets(which=""){
      if(!visible()||drag)return;
      for(const box of many(".hd-cell.hd-widget-slot:not(.hd-float)")){
        const item=byId(box.dataset.key);
        if(item?.kind!=="widget"||which&&item.widget!==which||item.widget==="clock")continue;
        const button=one("button.hd-widget",box);
        if(button)button.innerHTML=widgetBody(item);
      }
      if(which==="weather"){
        for(const cell of many(".hd-preview.hd-weather",panel)){
          const item={widget:"weather",size:cell.dataset.size};
          cell.innerHTML=widgetBody(item);
        }
      }
    }
    function closePanel(){
      modal="";panel.hidden=true;panel.replaceChildren();home.classList.remove("hd-modal");
      for(const url of temporary)URL.revokeObjectURL(url);
      temporary=[];
    }
    function showPanel(kind,html){
      closePanel();
      modal=kind;panel.dataset.role=kind;
      panel.hidden=false;home.classList.add("hd-modal");
      panel.innerHTML=html;
      updateClock();
    }
    const xButton=()=>btn("close",icon("close",16),"","hd-x","關閉");
    const menuRow=(action,title,symbol,v="",red=false)=>btn(action,esc(title)+icon(symbol),v,red?"hd-red":"");
    function menu(key,rect){
      const i=get(key);
      let actions="";
      if(i){
        if(!edit)actions+=menuRow("enter","編輯主畫面","grid");
        if(i.kind==="folder"){
          actions+=menuRow("rename","重新命名","text",key)+menuRow("unpack","解散資料夾","stack",key);
        }else if(i.kind==="widget"){
          actions+=menuRow("customize","編輯小工具","pencil",key);
          if(i.widget==="photos")actions+=menuRow("changePhoto","選擇照片","photo",key);
        }else if(!folder){
          if(sizes[i.id])actions+=menuRow("choose","加入"+nameOf(i.id)+"小工具","plus",i.id);
          actions+=menuRow("gallery","加入小工具","stack");
        }
        if(i.kind!=="folder")actions+=menuRow("remove",i.kind==="widget"?"移除小工具":"從主畫面移除","trash",key,true);
      }else{
        actions=menuRow("gallery","加入小工具","plus")+menuRow("restoreApps","加入 App","grid");
        if(lastBoard)actions+=menuRow("undo","還原上一步","back");
        actions+=menuRow("askReset","還原主畫面排列","reset");
      }
      showPanel("menu",`<section role="menu" class="hd-pop">${actions}</section>`);
      const box=one(".hd-pop"),r=home.getBoundingClientRect();
      if(i){
        const preview=locate(key)?.cloneNode(true);
        if(preview){
          preview.classList.add("hd-float");preview.inert=true;
          preview.style.cssText="width:"+rect.width+"px;height:"+rect.height+"px;left:"+(rect.left-r.left)+"px;top:"+(rect.top-r.top)+"px;transform:scale(1.06)";
          panel.prepend(preview);
        }
      }
      const y=rect.bottom-r.top+7;
      box.style.top=clamp(y+box.offsetHeight<r.height-26?y:rect.top-r.top-box.offsetHeight-7,6,r.height-box.offsetHeight-6)+"px";
      box.style.left=clamp(rect.left-r.left,12,r.width-box.offsetWidth-12)+"px";
    }
    const previewCard=(type,size,photo)=>`<div class="hd-preview hd-${type} hd-${size}" data-size="${size}">${widgetBody({widget:type,size,photo})}</div>`;
    const appArt=id=>`<span class="hd-small-icon">${square(id==="birthday"?"calendar":id)?.innerHTML||window.systemArtwork?.("calendar")||""}</span>`;
    function gallery(){
      setEdit(true);closeFolder();
      const sections=Object.keys(widgetNames);
      const photoId=board.items.find(n=>n.widget==="photos")?.photo;
      const cards=["weather","clock","calendar","birthday","notes","photos"].map(t=>btn("choose",previewCard(t,"s",photoId)+`<span>${widgetNames[t]}</span>`,t,"hd-sample")).join("");
      const tools=sections.map(t=>btn("choose",appArt(t)+widgetNames[t]+icon("right",15),t,"hd-choice")).join("");
      showPanel("gallery",`<div class="hd-sheet"><div class="hd-handle"></div><header><label>${icon("search",18)}<input type="search" placeholder="搜尋小工具" aria-label="搜尋小工具" autocomplete="off"></label>${xButton()}</header>
        <main><div class="hd-samples">${cards}</div><div class="hd-choices">${tools}</div><p hidden class="hd-no-match">找不到符合的小工具</p></main></div>`);
      one("input",panel).oninput=e=>{
        const term=e.target.value.trim().toLowerCase();
        const aliases={photos:"照片相册相簿图片",notes:"备忘录笔记",calendar:"行事曆日历日曆行程",weather:"天气氣象",clock:"时钟時間",birthday:"生日倒数紀念日"};
        let shown=0;
        for(const b of many('[data-hd-action="choose"]',panel)){
          const k=b.dataset.v;b.hidden=!(k+aliases[k]+widgetNames[k]).includes(term);
          if(!b.hidden)shown++;
        }
        one(".hd-no-match",panel).hidden=shown>0;
        one(".hd-samples").hidden=!!term;
      };
    }
    function customize(sel){
      selection=sel;
      const {widget:w,size,photo}=sel;
      const copy={calendar:"查看日期與最近的共同紀念日",weather:"顯示天氣 App 選取的城市",clock:"跟著手機顯示當地時間",birthday:"看看還有幾天就到他的生日",notes:"顯示備忘錄裡的提醒",photos:"從遊戲相簿挑一張喜歡的照片"};
      const options=Array.from(sizes[w],s=>btn("size",{s:"小型",m:"中型",l:"大型"}[s],s,size===s?"on":"")).join("");
      showPanel("choose",`<div class="hd-sheet hd-detail"><div class="hd-handle"></div><header>${sel.id?"":btn("gallery",icon("back",20),"","hd-x","返回")}${appArt(w)}<b>${widgetNames[w]}</b>${xButton()}</header>
        <main><p>${copy[w]}</p><div class="hd-sizes">${options}</div><div class="hd-surface">${previewCard(w,size,photo)}</div>
        ${w==="photos"?btn("choosePhoto",photo?"更換照片":"選擇照片","","hd-pick"):""}</main>
        ${btn("add",sel.id?"完成":"加入小工具","","hd-primary")}</div>`);
    }
    async function pickPhoto(){
      showPanel("photos",`<div class="hd-sheet"><div class="hd-handle"></div><header>${btn("detail",icon("back",18),"","hd-x","返回")}<b>選擇照片</b>${xButton()}</header><main><p>正在讀取相簿…</p></main></div>`);
      const main=one("main",panel);
      let records=[];
      try{records=(await env.photos()).filter(usable)}catch{}
      if(!main.isConnected)return;
      main.replaceChildren();
      if(!records.length){main.textContent="先在遊戲的「照片」裡加入圖片，就能在這裡選取";return}
      const grid=make("div","hd-picker",main);
      for(const [index,r] of records.entries()){
        const url=URL.createObjectURL(r.blob);temporary.push(url);
        grid.insertAdjacentHTML("beforeend",btn("photo",`<img loading="lazy" src="${url}" alt="相片 ${index+1}">`,r.id));
      }
    }
    function addWidget(){
      if(selection.widget==="photos"&&(!selection.photo||!objectURLs.has(selection.photo)))return pickPhoto();
      const next=copy(board),old=byId(selection.id),i={...selection,kind:"widget",id:old?.id||uid("widget")};
      if(old)extract(next.items,i.id);
      const [w,h]=span(i);
      const free=firstFit(next.items,i,page*capacity);
      const at=old?Math.floor(old.at/24)*24+Math.min(6-h,Math.floor(old.at%24/4))*4+Math.min(old.at%4,4-w)
        :free>=0&&free<(page+1)*capacity?free:page*capacity;
      if(!pin(next.items,i,at))return toast("請先移除一個小工具");
      closePanel();setEdit(true);commit(next,i.id);
      if(i.widget==="weather")env.weather()?.refreshDesktop?.();
    }


    function confirmBox(title,text,yes,action,key=""){
      showPanel("alert",`<div role="alertdialog" class="hd-alert"><b>${esc(title)}</b><p>${esc(text)}</p><div>${btn("close","取消")}${btn(action,yes,key,"hd-red")}</div></div>`);
    }
    function askRemove(k){
      const item=get(k);if(!item)return;
      const f=item.kind==="folder",w=item.kind==="widget";
      confirmBox(`${f?"解散":"移除"}「${itemName(item)}」？`,f?"裡面的 App 會放回主畫面。":w?"App 和資料都會保留。":"仍可使用搜尋開啟，或從「編輯」把 App 加回來。",f?"解散":"移除","confirmRemove",k);
    }
    function removeItem(key){
      const next=copy(board),i=extract(next.items,key);
      if(!i)return;
      if(i.kind==="app")next.hidden.push(key);
      if(i.kind==="folder"){
        for(const [index,id] of i.children.entries()){
          const slot=index===0?i.at:firstFit(next.items,app(id),Math.floor(Math.max(0,i.at)/capacity)*capacity);
          next.items.push(app(id,slot));
        }
      }
      closePanel();commit(next);loadPhotos();
    }
    function showHidden(){
      const list=board.hidden.map(k=>btn("restore",appArt(k)+esc(nameOf(k))+icon("plus"),k,"hd-choice")).join("");
      showPanel("restore",`<div class="hd-sheet"><div class="hd-handle"></div><header><b>加入 App</b>${xButton()}</header><main>${list?`<div class="hd-choices">${list}</div>`:"<p>所有 App 都已經在主畫面上</p>"}</main></div>`);
    }
    function action(button){
      const {hdAction:a,v}=button.dataset;
      switch(a){
        case "editMenu":return menu("",button.getBoundingClientRect());
        case "done":return setEdit(false);
        case "enter":closePanel();return setEdit(true);
        case "page":return slide(Number(v));
        case "subpage":subPage=Number(v);return drawFolder();
        case "close":return closePanel();
        case "gallery":return gallery();
        case "detail":return customize(selection);
        case "choose":return customize({widget:v,size:"s"});
        case "customize":return customize({...byId(v)});
        case "size":return customize({...selection,size:v});
        case "add":return addWidget();
        case "choosePhoto":return pickPhoto();
        case "changePhoto":selection={...byId(v)};return pickPhoto();
        case "photo":{
          const url=one("img",button).src;
          if(objectURLs.has(v))URL.revokeObjectURL(objectURLs.get(v));
          temporary=temporary.filter(src=>src!==url);
          objectURLs.set(v,url);return customize({...selection,photo:v});
        }
        case "remove":case "unpack":return askRemove(v);
        case "confirmRemove":return removeItem(v);
        case "rename":closePanel();setEdit(true);folder=v;return drawFolder(true);
        case "undo":{
          closePanel();if(lastBoard){const previous=lastBoard;commit(previous);lastBoard=null;loadPhotos()}return;
        }
        case "askReset":return confirmBox("還原主畫面排列？","資料夾會解散，小工具和 App 會回到初始排列。遊戲資料不會刪除。","還原","reset");
        case "reset":closePanel();closeFolder();page=0;commit(defaultBoard(ids,dockIds,project));return loadPhotos();
        case "restoreApps":return showHidden();
        case "restore":{
          if(!board.hidden.includes(v))return;
          const next=copy(board);
          next.hidden=next.hidden.filter(k=>k!==v);
          next.items.push(app(v,firstFit(next.items,app(v),page*capacity)));
          closePanel();return commit(next,v);
        }
      }
    }
    function click(e){
      if(swallow&&e.isTrusted&&e.detail){e.stopImmediatePropagation();e.preventDefault();return}
      const target=e.target;
      // Spotlight can launch an app whose only button is stored in a closed folder.
      if(!e.isTrusted&&target.matches("button[data-app]")){env.open(target.dataset.app,false);return}
      const button=target.closest("[data-hd-action]");
      if(button){e.stopPropagation();action(button);return}
      if(modal){
        if(target===panel)closePanel();
        return;
      }
      if(target.closest(".phone-find,.page-dots,.hd-title,.hd-tools"))return;
      const cell=touchCell(e);
      if(folder&&!folderView.contains(target))return;
      if(folder&&!cell){
        if(!target.closest(".hd-folder-glass"))closeFolder();
        return;
      }
      const item=cell&&get(cell.dataset.key);
      if(item?.kind==="folder"){folder=item.id;subPage=0;drawFolder();return}
      if(edit){
        if(item?.kind==="widget")customize({...item});
        else if(!item)setEdit(false);
        return;
      }
      if(!item)return;
      if(item.kind==="widget"&&item.widget==="photos"&&!objectURLs.has(item.photo)){
        selection={...item};pickPhoto();return;
      }
      const id=item.kind==="app"?item.id:one("[data-home-widget]",cell).dataset.homeWidget;
      closeFolder();env.open(id,item.kind==="widget");
    }
    // Pointer capture stays on the home surface when grid nodes are reparented.
    const locate=k=>many(".hd-cell").find(el=>el.dataset.key===k);
    function cellPositions(){
      if(!home.isConnected||!visible()||!edit||reduced.matches)return null;
      // The floating clone comes last, so the dropped app settles from the finger.
      return new Map(many(".hd-cell").map(el=>[el.dataset.key,el.getBoundingClientRect()]));
    }
    // Only the outer cells move. Their buttons keep wiggling, and the saved
    // layout and hit areas stay fixed through every reversal of the gesture.
    function setPreview(next=null,shifts=new Map()){
      if(!drag)return;
      for(const cell of drag.shifts.keys())if(!shifts.has(cell))cell.style.transform="";
      for(const [cell,value] of shifts)if(drag.shifts.get(cell)!==value)cell.style.transform=value;
      drag.shifts=shifts;
      drag.preview=next;
    }
    function previewBoard(at,grid,tray,dockWidth,screenWidth){
      if(drag.preview?.at===at)return;
      const next=planMove(board,drag.key,at),shifts=new Map();
      const slotOrigin=n=>n<0
        ?[tray.left+tray.width/2+(-n-2.5)*dockWidth,tray.top+tray.height/2-drag.tile/2]
        :[grid.left+(n%4+.5)*grid.width/4+(Math.floor(n/capacity)-page)*screenWidth,
          grid.top+Math.floor(n%capacity/4)*grid.height/6];
      for(const item of next.items){
        const old=drag.origins.get(item.id),cell=drag.cells.get(item.id);
        if(!cell||item.id===drag.key||old===item.at)continue;
        const [x,y]=slotOrigin(old),[nx,ny]=slotOrigin(item.at);
        shifts.set(cell,`translate3d(${nx-x}px,${ny-y}px,0)`);
      }
      setPreview({at,next},shifts);
    }
    function previewFolder(index,b){
      if(drag.preview?.index===index)return;
      const next=copy(board),list=next.items.find(i=>i.id===drag.from).children;
      list.splice(list.indexOf(drag.key),1);list.splice(index,0,drag.key);
      const shifts=new Map(),old=byId(drag.from).children;
      old.slice(subPage*9,subPage*9+9).forEach((key,i)=>{
        const to=list.indexOf(key)-subPage*9,cell=drag.cells.get(key);
        if(!cell||key===drag.key||i===to)return;
        const x=(to%3-i%3)*b.width/3,y=(Math.floor(to/3)-Math.floor(i/3))*b.height/3;
        shifts.set(cell,`translate3d(${x}px,${y}px,0)`);
      });
      setPreview({index,next},shifts);
    }
    function clearTarget(){clearMerge();setPreview()}
    function clearTimers(){clearTimeout(holdTimer);clearTimeout(modeTimer)}
    const capture=id=>{try{home.setPointerCapture(id)}catch{}};
    function clearMerge(){
      const hover=drag?.hover;
      if(!hover)return;
      clearTimeout(hover.timer);
      hover.cell.classList.remove("hd-merge");
      mergeHint.textContent="";
      drag.hover=null;
    }
    // A drop reorders by default. Only a steady pause on one icon can arm a folder.
    function folderHover(target,cell,at,x,y){
      const hover=drag.hover;
      // Measure cumulative travel from the start of the pause, even for very slow drags.
      const tolerance=hover?.ready?6:pointer.mergeTolerance;
      if(hover&&hover.cell===cell&&hover.at===at&&Math.hypot(x-hover.x,y-hover.y)<=tolerance)return hover.ready;
      clearMerge();
      const pending=drag.hover={cell,at,x,y,ready:false};
      pending.timer=setTimeout(()=>{
        if(drag?.hover!==pending||drag.hit?.at!==at)return;
        pending.ready=true;
        setPreview();
        cell.classList.add("hd-merge");
        guide.hidden=true;
        mergeHint.textContent=target.kind==="folder"?"放開加入資料夾":"放開建立資料夾";
        tap(8);
      },600);
      return false;
    }
    function cancel(){
      clearTimers();clearTimeout(edgeTimer);clearTarget();
      pointer?.cell?.classList.remove("hd-grab");
      if(drag){
        drag.node.remove();guide.hidden=true;
        home.classList.remove("hd-pulling");
        for(const el of many(".hd-lift"))el.classList.remove("hd-lift");
      }
      if(pointer?.swipe)slide(page);
      const out=drag?.out;
      drag=null;pointer=null;
      home.classList.remove("hd-hold");
      if(out)drawFolder();
    }
    const point=e=>({x:e.clientX,y:e.clientY});
    function touchCell(e){
      const cell=e.target.closest(".hd-cell");
      if(!cell||!e.isTrusted||e.detail===0&&e.type==="click")return cell;
      // WebKit can retarget a touch in the gap to its nearest button.
      // Long pressing the wallpaper there must still enter editing.
      const rect=one(".app-icon,.hd-widget",cell)?.getBoundingClientRect();
      if(!rect)return cell;
      const overLabel=e.target.closest(".app-label");
      if(!overLabel&&(e.clientX<rect.left-5||e.clientX>rect.right+5||e.clientY<rect.top-6||e.clientY>rect.bottom+18))return null;
      return cell;
    }
    function press(e){
      if(!e.isPrimary||e.button!==0){if(pointer)cancel();return}
      swallow=false;
      if(modal||e.target.closest("input,.phone-find,.page-dots,.hd-tools,[data-hd-action]"))return;
      if(folder&&!e.target.closest(".hd-folder-grid"))return;
      const cell=touchCell(e),key=cell?.dataset.key||"";
      const p=pointer={...point(e),key,cell,id:e.pointerId,from:folder,canSwipe:!e.target.closest("#dock"),held:false,swipe:false};
      p.mergeTolerance=e.pointerType==="touch"?3:1;
      if(edit&&!key)return;
      const hold=()=>{
        if(pointer!==p||p.swipe||!visible())return;
        swallow=true;p.held=true;capture(p.id);
        home.classList.add("hd-hold");
        tap(12);
        if(!key){setEdit(true);return}
        // Leave the pressed icon under the finger. Open its menu only on a stationary release.
        p.showMenu=!edit||get(key)?.kind==="folder";
        if(!edit){
          cell.classList.add("hd-grab");
          modeTimer=setTimeout(()=>{
            if(pointer!==p||drag)return;
            p.showMenu=false;cell.classList.remove("hd-grab");setEdit(true);tap(6);
          },440);
        }
      };
      holdTimer=setTimeout(hold,edit?430:360);
    }
    function lift(p){
      clearTimers();p.showMenu=false;p.cell.classList.remove("hd-grab");
      capture(p.id);closePanel();setEdit(true);
      const source=locate(p.key);
      if(!source)return;
      const rect=source.getBoundingClientRect(),node=source.cloneNode(true);
      const tile=one(".app-icon",source)?.offsetWidth||one(".app-icon")?.offsetWidth||rect.width;
      const cells=new Map(many(".hd-cell").map(el=>[el.dataset.key,el]));
      node.classList.add("hd-float");
      node.style.width=rect.width+"px";node.style.height=rect.height+"px";
      node.style.gridArea="auto";
      node.querySelectorAll("[data-app-badge]").forEach(b=>b.removeAttribute("data-app-badge"));
      node.inert=true;
      home.append(node);source.classList.add("hd-lift");
      drag={node,key:p.key,item:get(p.key),dx:clamp(p.x-rect.left,0,rect.width),dy:clamp(p.y-rect.top,0,rect.height),from:p.from,out:false,edge:0,hit:null,
        cells,tile,shifts:new Map(),slots:occupancy(board.items),origins:new Map(board.items.map(it=>[it.id,it.at]))};
      home.classList.add("hd-pulling");swallow=true;tap(7);
    }
    function flipAtEdge(dir){
      if(dir===drag.edge)return;
      clearTimeout(edgeTimer);drag.edge=dir;
      if(!dir)return;
      edgeTimer=setTimeout(()=>{
        if(!drag||drag.edge!==dir)return;
        if(drag.from&&!drag.out){
          const f=byId(drag.from),n=clamp(subPage+dir,0,Math.ceil(f.children.length/9)-1);
          if(n===subPage)return;
          clearTarget();subPage=n;drawFolder();
          drag.cells=new Map(many(".hd-cell").filter(el=>el!==drag.node).map(el=>[el.dataset.key,el]));
          drag.cells.get(drag.key)?.classList.add("hd-lift");
        }else{
          const next=clamp(page+dir,0,nPages-1);if(next===page)return;
          clearTarget();slide(next,false);
        }
        tap(8);drag.edge=0;moveDrag(drag.x,drag.y);
      },535);
    }
    function guideAt(x,y,w,h,r){
      Object.assign(guide.style,{left:(x-r.left)+"px",top:(y-r.top)+"px",width:w+"px",height:h+"px"});
      guide.hidden=false;
    }
    function moveDrag(x,y){
      const r=home.getBoundingClientRect(),i=drag.item;
      drag.x=x;drag.y=y;
      drag.node.style.transform=`translate3d(${x-r.left-drag.dx}px,${y-r.top-drag.dy}px,0) scale(1.075)`;
      guide.hidden=true;
      drag.hit=null;
      if(drag.from&&!drag.out){
        const grid=one(".hd-folder-grid"),b=grid.getBoundingClientRect();
        if(x>=b.left-13&&x<=b.right+13&&y>=b.top-12&&y<=b.bottom+14){
          const col=clamp(Math.floor((x-b.left)*3/b.width),0,2),row=clamp(Math.floor((y-b.top)*3/b.height),0,2);
          const index=Math.min(subPage*9+row*3+col,byId(drag.from).children.length-1);
          drag.hit={index};
          previewFolder(index,b);
          guideAt(b.left+(index%3+.5)*b.width/3-drag.tile/2,b.top+(Math.floor(index%9/3)+.5)*b.height/3-drag.tile/2-9,drag.tile,drag.tile,r);
          flipAtEdge(x<b.left+10?-1:x>b.right-10?1:0);
          return;
        }
        clearTarget();drag.out=true;flipAtEdge(0);drawFolder();tap(5);
      }
      const tray=dock.getBoundingClientRect(),inDock=y>tray.top-4&&y<tray.bottom+8;
      const edge=inDock?0:x<=r.left+20?-1:x>=r.right-20?1:0;
      flipAtEdge(edge);
      if(x<r.left-6||x>r.right+6||y<r.top||y>r.bottom)return clearTarget();
      const grid=track.children[page].firstElementChild,b=grid.getBoundingClientRect();
      const dockWidth=dock.firstElementChild?.getBoundingClientRect().width||b.width/4;
      let at,left,top,width,height;
      const [w,h]=span(i);
      if(inDock){
        if(w!==1)return clearTarget();
        width=dockWidth;height=drag.tile;
        const start=tray.left+tray.width/2-2*width,col=clamp(Math.floor((x-start)/width),0,3);
        at=-1-col;left=start+width*col;top=tray.top+(tray.height-height)/2;
      }else{
        if(y<b.top-18||y>b.bottom+18)return clearTarget();
        const cw=b.width/4,ch=b.height/6;
        const col=clamp(Math.floor((x-b.left-(w>1?drag.dx-cw/2:0))/cw),0,4-w);
        const row=clamp(Math.floor((y-b.top-(h>1?drag.dy-ch/2:0))/ch),0,6-h);
        at=page*capacity+row*4+col;
        left=b.left+col*cw;top=b.top+row*ch;width=w*cw;height=h*ch;
      }
      const target=drag.slots.get(at);
      const cell=target&&drag.cells.get(target.id);
      const icon=cell&&one(".app-icon",cell);
      // Measure the original slot, never a sliding icon or the shrunken folder highlight.
      const centered=!edge&&icon&&i.kind==="app"&&target.kind!=="widget"&&target.id!==i.id&&target.id!==drag.from&&
        Math.abs(x-left-width/2)<icon.offsetWidth*.4&&Math.abs(y-top-icon.offsetHeight/2)<icon.offsetHeight*.43;
      if(!centered)clearMerge();
      const merge=!!centered&&folderHover(target,cell,at,x,y);
      drag.hit={at,merge};
      if(merge)return;
      previewBoard(at,b,tray,dockWidth,r.width);
      if(w===1)guideAt(left+(width-drag.tile)/2,top,drag.tile,drag.tile,r);
      else guideAt(left+5,top+1,width-10,height-9,r);
    }
    function moving(e){
      const p=pointer;
      if(!p||p.id!==e.pointerId)return;
      const dx=e.clientX-p.x,dy=e.clientY-p.y;
      if(!drag&&!p.swipe&&Math.hypot(dx,dy)<(p.held||edit?5:e.pointerType==="touch"?12:8))return;
      clearTimers();
      if(!drag&&p.key&&(p.held||edit))lift(p);
      if(drag){e.preventDefault();moveDrag(e.clientX,e.clientY);return}
      if(p.held)return;
      if(!p.swipe&&(!p.canSwipe||Math.abs(dy)>Math.abs(dx))){swallow=true;pointer=null;return}
      if(!p.swipe)capture(p.id);
      p.swipe=true;swallow=true;
      if(!p.from){
        const d=(page<=0&&dx>0||page===nPages-1&&dx<0)?dx*.24:dx;
        track.style.transition="none";track.style.transform=`translate3d(calc(${-page*100}% + ${d}px),0,0)`;
      }
    }
    function release(e){
      const p=pointer;
      if(!p||p.id!==e.pointerId)return;
      if(!drag&&p.held&&p.key&&Math.hypot(e.clientX-p.x,e.clientY-p.y)>=12)lift(p);
      if(drag){
        moveDrag(e.clientX,e.clientY);
        const {hit,key,from,out,preview}=drag;
        const previous=hit&&cellPositions();
        if(out)folder="";
        cancel();
        if(!hit){if(out){folder=from;drawFolder()}return}
        const next=hit.merge?move(board,key,hit.at,true):preview.next;
        return commit(next,hit.index!=null?"":key,previous);
      }
      const dx=e.clientX-p.x;
      if(p.swipe){
        const step=Math.abs(dx)>37?(dx<0?1:-1):0;
        if(p.from){subPage+=step;drawFolder()}else slide(page+step);
        p.swipe=false;
      }
      const menuRect=p.showMenu&&p.cell.getBoundingClientRect();
      cancel();
      if(menuRect)menu(p.key,menuRect);
    }
    home.addEventListener("click",click);
    home.addEventListener("pointerdown",press);
    home.addEventListener("pointermove",moving);
    home.addEventListener("pointerup",release);
    home.addEventListener("pointercancel",cancel);
    home.addEventListener("lostpointercapture",e=>{if(e.target===home&&pointer?.id===e.pointerId)cancel()});
    home.addEventListener("contextmenu",e=>{if(!e.target.closest("input"))e.preventDefault()});
    home.addEventListener("dragstart",e=>e.preventDefault());
    home.addEventListener("keydown",e=>{
      if(e.key==="Escape"){e.preventDefault();goBack()}
      const cell=e.target.closest(".hd-cell");
      if(cell&&(e.key==="ContextMenu"||e.key==="F10"&&e.shiftKey)){e.preventDefault();menu(cell.dataset.key,cell.getBoundingClientRect())}
    });
    // Re-read private photo visibility after returning from Photos. Stop timers while locked.
    function visibility(){
      clearInterval(clockTimer);cancel();
      if(!visible()){
        closePanel();closeFolder();setEdit(false);++photoEpoch;
        for(const url of objectURLs.values())URL.revokeObjectURL(url);
        objectURLs.clear();
        for(const image of many(".hd-w-photos img"))image.remove();
        return;
      }
      updateClock();refreshWidgets();loadPhotos();badges();
      if(board.items.some(i=>i.widget==="weather"))env.weather()?.refreshDesktop?.();
      clockTimer=setInterval(updateClock,1000);
    }
    let wasVisible=visible();
    new MutationObserver(()=>{
      if(wasVisible===visible())return;
      wasVisible=visible();visibility();
    }).observe(home,{attributes:true,attributeFilter:["class"]});
    document.addEventListener("visibilitychange",()=>{wasVisible=visible();visibility()});
    window.addEventListener("blur",cancel);
    window.addEventListener("pagehide",cancel);
    home.addEventListener("hd-weather",()=>refreshWidgets("weather"));
    paint();visibility();
    return {goBack,refresh:refreshWidgets};

  }
  window.PhoneDesktop={mount,hasWeather,model:{defaultBoard,restore,move,normalize,extract,firstFit,pin,cells}};
})();
