/* The phone owns the status area and Home gesture. Notes owns only this mount. */
(() => {
'use strict';
const symbols = {
  bubble:'M21.5 11c0 4.6-4.3 8-9.6 8a12 12 0 0 1-3.3-.5L3.1 21l1.4-4.7A7.2 7.2 0 0 1 2.4 11c0-4.5 4.3-8 9.5-8s9.6 3.5 9.6 8Z',
  people:'M14.3 7.3a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM2 20c0-4.2 4-6.6 8.2-6.6s8.1 2.4 8.1 6.6ZM17.2 4.2c4 .4 4 6.1.2 6.5m2 3c2 .9 3 2.5 3 4.4',
  personAdd:'M12.7 7.1a3.9 3.9 0 1 1-7.8 0 3.9 3.9 0 0 1 7.8 0ZM1.5 20c0-4.2 3.5-6.6 7.4-6.6s7.5 2.4 7.5 6.6ZM16 9h7m-3.5-3.5v7',
  sharedFolder:'M2 9V6q0-2 2-2h5l2.5 2.4H20q2 0 2 2V18q0 2-2 2H4q-2 0-2-2V9Zm0 0h20M13.6 13a1.6 1.6 0 1 1-3.2 0 1.6 1.6 0 1 1 3.2 0ZM8.7 17.7q3.3-3.9 6.6 0',

  back:'M15.7 3.6 7.4 12l8.3 8.4', next:'M9 5l7 7-7 7', down:'M5 9l7 7 7-7',up:'M5 15l7-7 7 7',
  more:'M4.6 12h.1m7.2 0h.1m7.2 0h.1',plus:'M4 12h16M12 4v16',close:'m5.4 5.4 13.2 13.2m0-13.2L5.4 18.6',
  check:'m4 12.5 5.2 5.6L20 5.3',compose:'M13 4H5.8A2.8 2.8 0 0 0 3 6.8v11.4A2.8 2.8 0 0 0 5.8 21h11.4a2.8 2.8 0 0 0 2.8-2.8V11M10.3 12.3 19.8 2.8a1.55 1.55 0 0 1 2.2 2.2l-9.5 9.5-3.4 1.2z',
  search:'M17.2 10a7.35 7.35 0 1 1-14.7 0 7.35 7.35 0 1 1 14.7 0Zm-2 5.1L21.5 21.5',
  mic:'M8.6 5.1a3.4 3.4 0 1 1 6.8 0v6.5a3.4 3.4 0 0 1-6.8 0zM5.3 10.4v1.3a6.7 6.7 0 0 0 13.4 0v-1.3M12 19v3',
  folder:'M2 6Q2 4 4 4h5l2.5 2.4H20q2 0 2 2V18q0 2-2 2H4q-2 0-2-2ZM2 9.2h20',
  addFolder:'M14.5 20H4q-2 0-2-2V6q0-2 2-2h5l2.5 2.4H20q2 0 2 2V13M2 9.2h20M16 18.3h6.5M19.25 15v6.5',
  trash:'M3 5.5h18M9 5.5V4q0-2 2-2h2q2 0 2 2v1.5M5.2 6l.9 13q.1 2.5 2.4 2.5h7q2.3 0 2.4-2.5l.9-13M10 9.4l.2 8M14 9.4l-.2 8',
  pin:'m7.1 12.9-5 8.6 8.8-5.2 4.2 4.1c1.3-2.2 1.5-4.2.5-6.5l4.3-5.6L22 8l-6-6-.3 2.1-5.6 4.3c-2.3-.9-4.3-.8-6.5.4z',
  unpin:'M3 3l18 18M11.5 7.3l4.2-3.2L16 2l6 6-2.1.3-3.2 4.2M7.6 8Q5 8 3.5 9l11.4 11.4Q16 19 16 16M8.7 15.3 2.6 21.4',
  share:'M8 8H5.8Q4 8 4 10v9q0 2 2 2h12q2 0 2-2v-9q0-2-2-2h-2M12 15V1.7M8 5.6l4-4 4 4',
  move:'M2 12h10m-4-4 4 4-4 4M5 5V3h5l2.4 2.5H20q2 0 2 2V18q0 2-2 2H7q-2 0-2-2',
  gallery:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',list:'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5',
  select:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM7 12l3.6 3.6L17 8.4',
  sort:'M3 5h12m-12 5h9m-9 5h6m9-11v16m-4-4 4 4 4-4',
  calendar:'M3 6q0-2 2-2h14q2 0 2 2v13q0 2-2 2H5q-2 0-2-2zM3 9h18M8 2v4m8-4v4m-9 7h1m4 0h1m3 0h1M7 17h1m4 0h1',
  copy:'M9 9q0-2 2-2h8q2 0 2 2v11q0 2-2 2h-8q-2 0-2-2ZM15 4q0-2-2-2H5q-2 0-2 2v11q0 2 2 2h1',
  undo:'M8.2 5 3 10.4l5.2 5.2M3 10.4h10q7.5 0 7.5 8.6', redo:'m15.8 5 5.2 5.4-5.2 5.2m5.2-5.2H11q-7.5 0-7.5 8.6',
  todo:'M2 6.5a3.4 3.4 0 1 1 6.8 0 3.4 3.4 0 1 1-6.8 0Zm1.9 0 1 1 1.9-2M2 17.5a3.4 3.4 0 1 1 6.8 0 3.4 3.4 0 1 1-6.8 0ZM12 6.5h10M12 17.5h10',
  clip:'m9.4 12.5 6.4-6.4a2.05 2.05 0 0 1 2.9 2.9l-9.4 9.4a3.9 3.9 0 0 1-5.5-5.5L14 2.7a5.7 5.7 0 0 1 8 8L12 20.8a7.2 7.2 0 0 1-5.1 2',
  draw:'M22.5 12a10.5 10.5 0 1 1-21 0 10.5 10.5 0 1 1 21 0ZM8 21l1-6 3-10 3 10 1 6M9 15h6m-4.4-5h2.8',
  table:'M2 6q0-2 2-2h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2zM2 9h20M2 14h20M9 4v16',
  photo:'M2 6q0-2 2-2h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2zm0 11 6-6 4 4 3-3 7 6M17 8a1.3 1.3 0 1 1-2.6 0 1.3 1.3 0 1 1 2.6 0',
  camera:'M2 9q0-2 2-2h3l2-3h6l2 3h3q2 0 2 2v9q0 2-2 2H4q-2 0-2-2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  dash:'M2 5h3m-3 7h3m-3 7h3M9 5h13M9 12h13M9 19h13',
  num:'M9 5h13M9 12h13M9 19h13M2.1 4l1.6-1v4m-2 4c.4-2 4.3-1.2 2.8.9l-2.7 2H5m-3.1 3.9q1.1-1.2 2.5-.4.9 1-.7 1.7 2.4.7.8 2-1.3.8-2.7-.4',
  in:'M3 4h18M3 20h18M11 9h10m-10 6h10M2 9l4 3-4 3',out:'M3 4h18M3 20h18M11 9h10m-10 6h10M6 9l-4 3 4 3',
  high:'M5 15 17 3q1.5-1.5 3 0l1 1q1.5 1.5 0 3L9 19Zm-1 4 2-2 2 2-2 2H2zM11 22h11M9 11l4 4',
  save:'M12 2v13m-5-5 5 5 5-5M3 14v5q0 2 2 2h14q2 0 2-2v-5',
  note:'M4 5q0-3 3-3h10q3 0 3 3v14q0 3-3 3H7q-3 0-3-3zM4 8h16M8 12h8m-8 4h5'
};
const icon=(name,size=22)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="'+(name==='pin'?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(name==='more'?3.6:name==='back'||name==='check'?2.6:name==='pin'?0.95:1.75)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+symbols[name]+'"/></svg>';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(a,t,body,key='',cls='',disabled=false)=>'<button type="button" aria-label="'+esc(t)+'" data-na="'+a+'" data-k="'+esc(key)+'" class="'+cls+'"'+(disabled?' disabled':'')+'>'+(body||esc(t))+'</button>';
const round=(a,t,s,key='',cls='',size=22)=>button(a,t,icon(s,size),key,'nt-circle nt-glass '+cls);
const opt=(a,t,s,k='',cls='')=>button(a,t,(s?icon(s,21):'')+'<span>'+esc(t)+'</span>',k,'nt-opt '+cls);
const uid=()=>crypto.randomUUID();
const days=(d,n)=>{const t=new Date(d); t.setHours(0,0,0,0);return t.setDate(t.getDate()+n)};
const dateFull=t=>new Date(t).toLocaleString('zh-TW',{year:'numeric',month:'long',day:'numeric',hour:'numeric',minute:'2-digit'});
const pretty=t=>t>=days(Date.now(),-1)&&t<days(Date.now(),0)?'昨天':new Date(t).toLocaleString('zh-TW',t>=days(Date.now(),0)?{hour:'2-digit',minute:'2-digit',hourCycle:'h23'}:t>=days(Date.now(),-6)?{weekday:'long'}:{year:'numeric',month:'numeric',day:'numeric'});
const title=n=>n.text.trim().split(/\r?\n/)[0].trim()||'新增備忘錄';
const firstMedia=n=>n.rows?.find(r=>r.media)?.media;
const mediaKeys=n=>n.rows?.filter(r=>r.media).map(r=>r.media)||[];
const tags=n=>n.text.match(/#[\p{L}\p{M}\p{N}_-]+/gu)||[];
const group=(d,now=Date.now())=>{
  if(d>=days(now,0))return '今天';
  if(d>=days(now,-1))return '昨天';
  if(d>=days(now,-7))return '過去 7 天';
  if(d>=days(now,-30))return '過去 30 天';
  return new Date(d).toLocaleString('zh-TW',new Date(d).getFullYear()===new Date().getFullYear()?{month:'long'}:{year:'numeric'});
};
const end=()=>'<div class="nt-spacer"></div>';
// If storage is full, keep unsaved edits across an in-game Home gesture.
const pendingDrafts=new Map();
function mount({appWindow:app,prefix,reminder,signature,photos,haptic,fromWidget,journals}){
  app.innerHTML='<div class="app-status-spacer"></div><section class="nt-root" aria-label="備忘錄"><div class="nt-stage"></div><div class="nt-overlay"></div><div class="nt-toast" role="status"></div></section><div class="app-homebar" role="button" aria-label="回到主畫面"></div>';
  const root=app.querySelector('.nt-root'),stage=root.firstElementChild,overlay=stage.nextElementSibling,notice=overlay.nextElementSibling;
  const one=s=>root.querySelector(s), all=s=>Array.from(root.querySelectorAll(s));
  const controller=new AbortController(),{signal}=controller;
  const alive=()=>!signal.aborted&&root.isConnected;
  const noteMap=new Map(),prefsKey=prefix.replace(/note:$/,'notes-settings'),special='reminder',held=new Map();
  const pref={folders:[],collapsed:{},order:'updated',gallery:false,dates:true};
  let current='main',mode='list',searching=false,query='',filter='',selected=null,edit=null,scroll=0,findFrom='',focused=null;
  let journal,timer,mic,disposeLayer,dbPromise,swipe,skipUntil=0,err=false;
  const toast=message=>{clearTimeout(timer);notice.textContent=message;notice.classList.add('nt-up');timer=setTimeout(()=>notice.classList.remove('nt-up'),3000)};
  function db(){
    return dbPromise??=new Promise((ok,bad)=>{
      const req=indexedDB.open(prefix+'attachments',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('images');
      req.onerror=()=>bad(req.error);req.onsuccess=()=>ok(req.result);
    });
  }
  async function imageStore(action,id,val){
    const base=await db();
    return new Promise((ok,bad)=>{
      const tx=base.transaction('images',action==='get'?'readonly':'readwrite'),s=tx.objectStore('images');
      const rq=action==='put'?s.put(val,id):s[action](id);
      tx.oncomplete=()=>ok(rq.result);tx.onabort=()=>bad(tx.error);
    });
  }
  const photoUrl=async id=>{
    if(held.has(id))return held.get(id);
    const data=await imageStore('get',id);
    if(!data||!alive())return '';
    if(!held.has(id))held.set(id,URL.createObjectURL(new Blob([data.bytes],{type:data.type})));
    return held.get(id);
  };
  async function hydrate(scope=stage){
    for(const el of scope.querySelectorAll('img[data-photo]:not([src])')){
      const id=el.dataset.photo;
      photoUrl(id).then(url=>{if(url&&el.isConnected)el.src=url}).catch(()=>{el.alt='無法讀取照片'});
    }
  }
  const saveImage=async blob=>{const id=uid();await imageStore('put',id,{bytes:await blob.arrayBuffer(),type:blob.type});return id};
  function collect(keys){
    if(!keys.length)return;
    const keep=new Set([...noteMap.values(),...pendingDrafts.values()].flatMap(mediaKeys));
    for(const id of new Set(keys))if(!keep.has(id)){
      imageStore('delete',id).catch(()=>{});if(held.has(id))URL.revokeObjectURL(held.get(id));held.delete(id);
    }
  }
  function read(){
    try{
      try{const saved=JSON.parse(localStorage.getItem(prefsKey));if(Array.isArray(saved?.folders))Object.assign(pref,saved)}catch{err=true}
      for(let j=0;j<localStorage.length;j++){
        const k=localStorage.key(j);if(!k?.startsWith(prefix))continue;
        try{
          const n=JSON.parse(localStorage.getItem(k)),id=k.slice(prefix.length);
          if(typeof n?.text!=='string')continue;
          if(!Array.isArray(n.rows))delete n.rows;
          noteMap.set(id,{...n,id,folder:n.folder||'main',updated:+n.updated||Date.now(),created:+n.created||+n.updated||Date.now()});
        }catch{err=true}
      }
    }catch{err=true}
    const m=noteMap.get(special);
    if(!m||m.dynamic){
      const now=Date.now();
      noteMap.set(special,{folder:'main',pinned:true,created:now,updated:now,...m,id:special,dynamic:true,
        text:reminder.title+'\n'+reminder.detail+'\n\n♡　'+signature});
    }
    for(const n of noteMap.values())if(n.trash&&n.trash<Date.now()-30*86400000)erase(n);
    if(err)toast('有部分備忘錄無法讀取，原始資料已保留');
    for(const [k,draft] of pendingDrafts){
      if(!k.startsWith(prefix))continue;
      noteMap.set(draft.id,draft);
      if(!put(draft))toast('儲存空間不足，有變更尚未儲存，請先拷貝內容');
    }
  }
  function put(n){
    try{localStorage.setItem(prefix+n.id,JSON.stringify(n));noteMap.set(n.id,n);pendingDrafts.delete(prefix+n.id);return true}
    catch{toast('無法儲存，請確認裝置的可用空間');return false}
  }
  function erase(n){
    try{
      if(n.id===special){
        const stub={id:special,text:'',hidden:true,trash:0};
        if(!put(stub))return false;
      }else{localStorage.removeItem(prefix+n.id);noteMap.delete(n.id)}
      pendingDrafts.delete(prefix+n.id);collect(mediaKeys(n));return true;
    }catch{toast('無法刪除備忘錄');return false}
  }
  function settings(patch){
    try{localStorage.setItem(prefsKey,JSON.stringify({...pref,...patch}));Object.assign(pref,patch);return true}
    catch{toast('無法儲存設定');return false}
  }
  const active=()=>Array.from(noteMap.values()).filter(n=>!n.hidden&&!n.trash);
  const removed=()=>Array.from(noteMap.values()).filter(n=>n.trash);
  const folders=()=>[{id:'main',name:'備忘錄'},...pref.folders];
  const folderName=k=>({all:'所有備忘錄',trash:'最近刪除'}[k]||folders().find(f=>f.id===k)?.name||'備忘錄');
  const dismiss=()=>{
    const editor=overlay.classList.contains('nt-jneditor');
    disposeLayer?.();disposeLayer=null;overlay.replaceChildren();overlay.className='nt-overlay';
    if(editor){overlay.removeAttribute('style');viewport()}
    journal?.afterDismiss();
  };
  function layer(html,type='sheet',endFn){
    dismiss();disposeLayer=endFn;
    overlay.className='nt-overlay nt-active nt-'+type;
    overlay.innerHTML='<button data-na="dismiss" class="nt-veil" aria-label="關閉"></button><section role="dialog" aria-modal="true" class="nt-panel">'+html+'</section>';
    if(type==='jneditor')viewport();
    return overlay.lastElementChild;
  }
  const sheetHeader=(t,right='',left=round('dismiss','關閉','close','','',18))=>'<div class="nt-sheethead">'+left+'<strong>'+esc(t)+'</strong>'+right+'</div>';
  const ask=(message,label,yes,destructive=true)=>{
    const panel=layer('<div class="nt-question">'+esc(message)+'</div><div class="nt-answers">'+button('dismiss','取消')+button('confirm',label,'','',destructive?'nt-danger':'nt-yellow')+'</div>','alert');
    panel.querySelector('[data-na=confirm]').onclick=()=>{dismiss();yes()};
  };
  const tip=(glyph,t,p='')=>'<div class="nt-empty">'+icon(glyph,47)+'<strong>'+esc(t)+'</strong><span>'+esc(p)+'</span></div>';
  const glassTools=inside=>'<div class="nt-glass nt-pair">'+inside+'</div>';
  const more=()=>round('more','更多','more','','',21);
  const searchBar=()=>'<label class="nt-glass nt-search">'+icon('search',22)+'<input type="search" enterkeyhint="search" id="nt-query" aria-label="搜尋" placeholder="搜尋" value="'+esc(query)+'" autocomplete="off">'+
    (query?button('clear','清除搜尋',icon('close',12)):window.SpeechRecognition||window.webkitSpeechRecognition?button('dictate','聽寫',icon('mic',22)):'')+'</label>';
  const compose=()=>round('new','新增備忘錄','compose','','nt-compose',24);
  const topTitle=(t,count='')=>'<div class="nt-smalltitle"><b>'+esc(t)+'</b><small>'+esc(count)+'</small></div>';
  const bottom=extra=>'<footer class="nt-bottom">'+extra+'</footer>';
  const toggle=(a,t,open,k='',glyph='')=>button(a,t,'<b>'+(glyph?icon(glyph,18):'')+esc(t)+'</b>'+icon(open?'down':'next',17),k,'nt-heading');
  const mark=on=>'<i class="nt-choice '+(on?'nt-picked':'')+'">'+(on?icon('check',15):'')+'</i>';
  const name=()=>mode==='folders'?'檔案夾':current.startsWith('#')?current:folderName(current);
  function records(){
    const term=query.normalize().toLocaleLowerCase().trim();
    const rows=(!searching&&current==='trash'?removed():active()).filter(n=>{
      if(searching)return (!term||n.text.normalize().toLocaleLowerCase().includes(term))&&(!filter||(
        filter==='photos'?firstMedia(n):filter==='todo'?n.rows?.some(b=>b.kind==='todo'):filter==='pinned'?n.pinned:tags(n).includes(filter)));
      return current==='all'||current==='trash'||n.folder===current||tags(n).includes(current);
    });
    const sort=pref.order;
    return rows.sort((a,b)=>(current==='trash'&&!searching?b.trash-a.trash:Number(!!b.pinned)-Number(!!a.pinned))||
      (sort==='title'?title(a).localeCompare(title(b),'zh-TW'):b[sort]-a[sort]));
  }
  function folderPage(){
    const items=active(),count=k=>items.filter(n=>k==='all'||n.folder===k).length;
    const row=(k,label,num,s='folder')=>button('folder',label,icon(s,24)+'<span>'+esc(label)+'</span><small>'+num+'</small>'+icon('next',15),k,'nt-folder');
    const labels=[...new Set(items.flatMap(tags))].sort();
    const opened=!pref.collapsed.device;
    return '<div class="nt-folderpage">'+toggle('collapse','在我的 iPhone 上',opened,'device')+
      (opened?'<div class="nt-group">'+(pref.folders.length?row('all','所有備忘錄',items.length):'')+folders().map(f=>row(f.id,f.name,count(f.id))).join('')+
      (removed().length?row('trash','最近刪除',removed().length,'trash'):'')+'</div>':'')+
      (journal?.section()||'')+
      (labels.length?toggle('collapse','標籤',!pref.collapsed.tags,'tags')+(pref.collapsed.tags?'':'<div class="nt-tags">'+labels.map(l=>button('folder',l,'',l)).join('')+'</div>'):'')+'</div>';
  }
  function preview(n){
    const lines=n.text.trim().split(/\r?\n/);lines.shift();
    if(firstMedia(n)&&lines.every(v=>v==='照片'||!v))return mediaKeys(n).length+' 張照片';
    return lines.join(' ').trim()||'沒有其他文字';
  }
  function card(n,grid){
    const url=firstMedia(n),attachment=url?'<img data-photo="'+esc(url)+'" alt="照片">':'';
    const date=n.trash?Math.max(1,Math.ceil((n.trash+2592000000-Date.now())/86400000))+' 天':pretty(n.updated);
    const todo=n.rows?.find(row=>row.kind==='todo');
    const extra=(searching||current==='all'||current.startsWith('#'))?'<em>'+icon('folder',13)+esc(folderName(n.folder))+'</em>':'';
    const lead=selected?mark(selected.has(n.id)):'';
    if(grid)return button('open',title(n),'<div class="nt-preview">'+(attachment||'<b>'+esc(title(n))+'</b><p>'+esc(preview(n))+'</p>')+lead+'</div><b>'+esc(title(n))+'</b><small>'+esc(date)+'</small>',n.id,'nt-tile');
    const front=button('open',title(n),lead+'<span class="nt-copy"><b>'+esc(title(n))+'</b><small><time>'+esc(date)+'</time>'+(todo?'<i class="nt-dot"></i>':'')+'<span>'+esc(preview(n))+'</span></small>'+extra+'</span>'+attachment,n.id,'nt-face');
    const action=(a,t,s)=>button(a,t,icon(s,22),n.id,'nt-'+a);
    return '<div class="nt-row" data-id="'+esc(n.id)+'">'+(selected?'':(n.trash?'<div class="nt-right">'+action('restore','復原','undo')+action('delete','刪除','trash')+'</div>':
      '<div class="nt-left">'+action('pin',n.pinned?'取消釘選':'釘選',n.pinned?'unpin':'pin')+'</div><div class="nt-right">'+action('share','分享','share')+action('move','搬移','folder')+action('delete','刪除','trash')+'</div>'))+front+'</div>';
  }
  function contents(){
    if(mode==='folders'&&!searching)return folderPage();
    const rows=records(),grid=pref.gallery&&!searching&&!selected;
    if(searching&&!query&&!filter){
      return '<h2>建議項目</h2><div class="nt-group">'+opt('filter','包含照片的備忘錄','photo','photos')+
        opt('filter','包含檢查表的備忘錄','todo','todo')+opt('filter','已釘選的備忘錄','pin','pinned')+'</div>';
    }
    let html=searching?(filter?button('unfilter',({photos:'照片',todo:'檢查表',pinned:'已釘選'})[filter],icon('close',14)+({photos:'照片',todo:'檢查表',pinned:'已釘選'})[filter],'','nt-filter'):''):
      journal&&current==='main'?'<div class="jn-top"><h1>'+esc(name())+'</h1>'+journal.shortcut()+'</div>':'<h1>'+esc(name())+'</h1>';
    if(!rows.length)return html+tip(searching?'search':'note',searching?'找不到結果':'沒有備忘錄');
    if(!searching&&current==='trash')html+='<p class="nt-explain">備忘錄會在刪除後保留 30 天，之後將永久刪除。</p>';
    const sections=new Map();
    for(const n of rows){
      const label=searching?'搜尋結果':n.trash?'':n.pinned?'已釘選':pref.dates&&pref.order!=='title'?group(n[pref.order]):'';
      if(!sections.has(label))sections.set(label,[]);
      sections.get(label).push(n);
    }
    for(const [label,list] of sections){
      if(label==='已釘選'){html+=toggle('collapse',label,!pref.collapsed.pinned,'pinned','pin');if(pref.collapsed.pinned)continue}
      else if(label)html+='<h2>'+esc(label)+'</h2>';
      html+='<div class="'+(grid?'nt-grid':'nt-group')+'">'+list.map(n=>card(n,grid)).join('')+'</div>';
    }
    return html;
  }
  function list(reset=false){
    dismiss();focused=null;
    const returning=!!edit;
    if(edit){edit.close();edit=null;app.classList.remove('nt-writing')}
    if(reset)scroll=0;
    const foldersMode=mode==='folders',trash=current==='trash',count=records().length;
    const nameText=searching?'搜尋':name();
    const header=selected?button('all',selected.size===count?'取消全選':'全選','','','nt-glass nt-textbtn')+
        topTitle(selected.size?'已選取 '+selected.size+' 則':'選取備忘錄')+round('cancelSelect','完成','check','','nt-gold'):
      searching?topTitle('搜尋'):
      foldersMode?'<h1>檔案夾</h1>'+glassTools(button('addFolder','新增檔案夾',icon('addFolder',24))+button('manage','編輯檔案夾',icon('more',21))):
      round('parent','檔案夾','back')+topTitle(nameText,count+' 則備忘錄')+more();
    const foot=selected?button('batchMove',(trash?'復原':'搬移')+(selected.size?'':'全部'),'','','nt-textbtn nt-glass')+
        button('batchDelete','刪除'+(selected.size?'':'全部'),'','','nt-textbtn nt-glass nt-danger'):
        searchBar()+(searching?round('stop','取消搜尋','close'):trash?round('select','選取備忘錄','select'):compose());
    stage.innerHTML='<header class="nt-nav'+(selected?' nt-selecting':'')+'">'+header+'</header><main class="nt-feed'+(searching?' nt-looking':'')+'"><div class="nt-results">'+contents()+'</div>'+end()+'</main>'+bottom(foot);
    const feed=one('.nt-feed');
    feed.onscroll=()=>{one('.nt-nav')?.classList.toggle('nt-compact',feed.scrollTop>40)};
    if(returning)feed.classList.add('nt-backwards');
    feed.scrollTop=scroll;feed.onscroll();hydrate();
    const field=one('#nt-query');
    if(field){
      field.onfocus=()=>{if(!searching){searching=true;findFrom=scroll=feed.scrollTop;beginSearch()}};
      field.oninput=()=>{query=field.value;redrawSearch()};
      field.onkeydown=e=>{if(e.key==='Escape')stopSearch();if(e.key==='Enter')field.blur()};
    }
  }
  // Keep the same input while the software keyboard opens and while composing Chinese.
  function beginSearch(){
    const footer=one('.nt-bottom'),header=one('.nt-nav');
    header.innerHTML=topTitle('搜尋');one('.nt-feed').classList.add('nt-looking');
    footer.lastElementChild.outerHTML=round('stop','取消搜尋','close');
    redrawSearch();
  }
  function redrawSearch(){
    const field=one('#nt-query');if(field.value!==query)field.value=query;
    field.nextElementSibling?.remove();
    if(query)field.insertAdjacentHTML('afterend',button('clear','清除搜尋',icon('close',12)));
    else if(window.SpeechRecognition||window.webkitSpeechRecognition)field.insertAdjacentHTML('afterend',button('dictate','聽寫',icon('mic',22)));
    one('.nt-results').innerHTML=contents();one('.nt-feed').scrollTop=0;hydrate();
  }
  function stopSearch(){mic?.abort();searching=false;query=filter='';scroll=Number(findFrom)||0;list()}
  function dictate(){
    if(mic){mic.stop();return}
    if(!searching){searching=true;findFrom=scroll;beginSearch()}
    try{
      mic=new (window.SpeechRecognition||window.webkitSpeechRecognition)();mic.lang='zh-TW';
      mic.onresult=e=>{if(searching&&one('#nt-query')){query=e.results[0][0].transcript;redrawSearch()}};
      mic.onend=()=>{mic=null;one('.nt-search')?.classList.remove('nt-hearing')};
      mic.onerror=e=>{if(e.error!=='aborted'&&alive())toast('無法使用聽寫，可以直接輸入文字')};
      mic.start();one('.nt-search').classList.add('nt-hearing');
    }catch{mic=null;toast('無法使用聽寫')}
  }
  function folderForm(id){
    const old=pref.folders.find(f=>f.id===id),t=old?'重新命名':'新增檔案夾';
    const panel=layer(sheetHeader(t,round('saveFolder','完成','check','','nt-gold'))+
      '<input id="nt-name" autocomplete="off" maxlength="80" aria-label="檔案夾名稱" placeholder="名稱" value="'+esc(old?.name)+'">','form');
    const field=panel.querySelector('input'),save=panel.querySelector('[data-na=saveFolder]');
    field.oninput=()=>{save.disabled=!field.value.trim()};field.oninput();
    save.onclick=()=>{
      const v=field.value.trim();if(!v)return;
      if(folders().some(f=>f.name===v&&f.id!==id)){toast('已經有同名的檔案夾');return}
      const f=old?pref.folders.map(x=>x.id===id?{id,name:v}:x):[...pref.folders,{id:uid(),name:v}];
      if(settings({folders:f,collapsed:{...pref.collapsed,device:false}}))list();
    };
    field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)save.click()};
    field.focus();field.select();
  }
  function manage(k){
    if(!k){
      layer(sheetHeader('編輯檔案夾')+'<div class="nt-group">'+pref.folders.map(f=>opt('manage',f.name,'folder',f.id)).join('')+
        opt('addFolder','新增檔案夾','addFolder')+'</div>');return;
    }
    layer('<strong class="nt-menutitle">'+esc(folderName(k))+'</strong>'+opt('rename','重新命名','compose',k)+opt('drop','刪除檔案夾','trash',k,'nt-danger'),'menu');
  }
  function removeFolder(k){
    if(!pref.folders.some(f=>f.id===k))return;
    ask('刪除「'+folderName(k)+'」？其中的備忘錄將移至「最近刪除」。','刪除',()=>{
      for(const n of active().filter(n=>n.folder===k))if(!put({...n,trash:Date.now(),folder:'main'}))return;
      if(settings({folders:pref.folders.filter(f=>f.id!==k)})){current='main';list(true)}
    });
  }
  function options(){
    if(mode==='folders')return manage();
    layer((journal&&current!=='trash'?opt('jn-create','新增共享檔案夾','personAdd')+'<hr>':'')+opt('select','選取備忘錄','select')+opt('gallery',pref.gallery?'以列表顯示':'以圖庫顯示',pref.gallery?'list':'gallery')+
      (current==='trash'?'':'<hr>'+opt('sort','排序方式','sort')+opt('dates',pref.dates?'取消依日期分組':'依日期分組','calendar'))+
      (pref.folders.some(f=>f.id===current)?'<hr>'+opt('rename','重新命名','compose',current)+opt('drop','刪除檔案夾','trash',current,'nt-danger'):''),'menu');
  }
  function sortMenu(){
    layer('<strong class="nt-menutitle">排序方式</strong>'+[['updated','編輯日期'],['created','製作日期'],['title','標題']].map(([k,t])=>
      opt('order',t,k===pref.order?'check':'',k)).join(''),'menu');
  }
  function peek(n){
    const id=firstMedia(n);
    return button('peek','打開備忘錄','<strong>'+esc(title(n))+'</strong>'+
      '<span>'+esc(n.text.trim().split(/\r?\n/).slice(1,6).join('\n'))+'</span>'+
      (id?'<img data-photo="'+esc(id)+'" alt="照片">':''),n.id,'nt-peek');
  }
  function actions(n,inside=false){
    if(!n)return;
    focused=n;
    const key=n.id;
    layer((inside?'':peek(n))+(n.trash?opt('restore','復原','undo',key):
      opt('pin',n.pinned?'取消釘選':'釘選',n.pinned?'unpin':'pin',key)+
      (inside?opt('find','在備忘錄中尋找','search',key):opt('share','分享','share',key))+
      opt('move','搬移','folder',key)+opt('duplicate','製作複本','copy',key))+
      '<hr>'+opt('delete',n.trash?'永久刪除':'刪除','trash',key,'nt-danger'),inside?'menu':'context');
    if(!inside)hydrate(overlay);
  }
  function leaveAfterChange(){selected=null;list()}
  function move(items){
    const restore=!!items[0]?.trash;
    const panel=layer(sheetHeader(restore?'復原備忘錄':'搬移備忘錄')+'<div class="nt-group">'+folders().map(f=>
      opt('destination',f.name,'folder',f.id)).join('')+'</div>');
    for(const b of panel.querySelectorAll('[data-na=destination]'))b.onclick=()=>{
      for(const n of items)if(!put({...n,folder:b.dataset.k,trash:0}))return;
      leaveAfterChange();
    };
  }
  function remove(items){
    if(!items.length)return;
    const permanently=!!items[0].trash;
    ask(permanently?'永久刪除這 '+items.length+' 則備忘錄？此動作無法還原。':'將這 '+items.length+' 則備忘錄移至「最近刪除」？',permanently?'永久刪除':'刪除',()=>{
      for(const n of items)if(!(permanently?erase(n):put({...n,trash:Date.now()})))return;
      leaveAfterChange();
    });
  }
  async function share(n){
    if(!n)return;
    const panel=layer(sheetHeader('傳送副本')+'<div class="nt-shareline">'+icon('note',34)+'<b>'+esc(title(n))+'</b></div><div class="nt-group">'+
      (navigator.share?opt('native','分享文字','share'):'')+opt('copy','拷貝文字','copy')+opt('download','儲存為文字檔','save')+'</div>');
    panel.onclick=async e=>{
      const a=e.target.closest('button')?.dataset.na;
      try{
        if(a==='copy'){await navigator.clipboard.writeText(n.text);toast('已拷貝')}
        else if(a==='native')await navigator.share({title:title(n),text:n.text});
        else if(a==='download'){
          const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([n.text],{type:'text/plain;charset=utf-8'}));
          a.download=title(n).slice(0,55)+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6000);
        }else return;
        dismiss();
      }catch(error){if(error.name!=='AbortError')toast('無法傳送文字，請試試儲存為文字檔')}
    };
  }
  function open(n,fresh=false){
    if(!n)return;
    dismiss();mic?.abort();
    if(edit)edit.close();
    else scroll=one('.nt-feed')?.scrollTop||0;
    app.classList.add('nt-writing');
    edit=window.PhoneNotesPaper({
      root,stage,one,all,signal,alive,esc,icon,button,round,opt,layer,dismiss,sheetHeader,ask,toast,glassTools,compose,bottom,
      n,fresh,put,photos,hydrate,keepDraft:entry=>pendingDrafts.set(prefix+entry.id,entry),
      discardBlank:id=>{if(noteMap.has(id)&&!noteMap.get(id).text.trim())erase(noteMap.get(id))},saveImage,collect,dateFull,haptic,actions,share,back:()=>list(),uid,
      remove:item=>remove([item]),restore:item=>move([item]),newNote
    });
  }
  function newNote(){
    const id=uid(),updated=Date.now(),folder=folders().some(f=>f.id===current)?current:'main';
    open({id,updated,folder,created:updated,text:current.startsWith('#')&&!searching?'\n'+current:''},true);
  }
  function closeSwipe(){
    const r=one('.nt-row.nt-reveal');
    if(r){r.classList.remove('nt-reveal','nt-rightward');r.style.removeProperty('--delta')}
  }
  function gesture(){
    let hold,releasedOnOverlay=false;
    // A touch release may target the panel that just appeared below the finger.
    let edge;
    root.addEventListener('pointerdown',e=>{
      releasedOnOverlay=false;edge=null;
      if(e.clientX-root.getBoundingClientRect().left<18&&!e.target.closest('button,input,.nt-overlay,.nt-marks')&&!overlay.childElementCount){
        edge={id:e.pointerId,x:e.clientX,y:e.clientY};
      }
    },{capture:true});
    root.addEventListener('pointercancel',()=>{edge=null});
    root.addEventListener('pointerup',e=>{
      if(!edge||e.pointerId!==edge.id)return;
      const dx=e.clientX-edge.x,dy=Math.abs(e.clientY-edge.y);edge=null;
      if(dx<65||dy>dx*.52)return;
      releasedOnOverlay=true;
      if(journal?.active())journal.back();else if(edit)edit.handle('back');else if(searching)stopSearch();
      else if(selected){selected=null;list()}else if(mode==='list')handle('parent','');
    },{capture:true});
    root.addEventListener('click',e=>{
      if(releasedOnOverlay){releasedOnOverlay=false;e.preventDefault();e.stopImmediatePropagation()}
    },true);
    function abort(){clearTimeout(hold);swipe=null}
    stage.addEventListener('pointerdown',e=>{
      if(edit||selected||!e.isPrimary||e.button!==0)return;
      if(e.target.closest('.nt-left,.nt-right'))return;
      const hit=e.target.closest('[data-na=open],[data-na=folder]');
      if(!hit){closeSwipe();return}
      const k=hit.dataset.k,r=hit.closest('.nt-row'),n=noteMap.get(k);
      if(one('.nt-reveal')){closeSwipe();skipUntil=Date.now()+360;return}
      swipe={x:e.clientX,y:e.clientY,hit,r,k,n,dx:0};
      if(n||pref.folders.some(f=>f.id===k))hold=setTimeout(()=>{
        releasedOnOverlay=true;skipUntil=Date.now()+350;abort();haptic(8);n?actions(n):manage(k);
      },520);
    });
    stage.addEventListener('pointermove',e=>{
      if(!swipe)return;
      const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;
      if(Math.hypot(dx,dy)<7)return;
      clearTimeout(hold);
      if(!swipe.dx&&(!swipe.r||Math.abs(dy)>Math.abs(dx))){abort();return}
      const {r,n}=swipe;
      swipe.hit.setPointerCapture?.(e.pointerId);
      swipe.dx=Math.min(n.trash?0:78,Math.max(n.trash?-120:-176,dx));
      r.classList.add('nt-reveal','nt-tracking');r.classList.toggle('nt-rightward',dx>0);
      r.style.setProperty('--delta',swipe.dx+'px');
    });
    const finish=e=>{
      if(swipe?.r){
        const {r,n,dx}=swipe;
        r.classList.remove('nt-tracking');
        if(dx)skipUntil=Date.now()+180;
        if(e.type==='pointercancel'||Math.abs(dx)<30)closeSwipe();
        else{r.style.setProperty('--delta',(dx>0?62:n.trash?-112:-168)+'px');haptic(4)}
      }
      abort();
    };
    stage.addEventListener('pointerup',finish);
    stage.addEventListener('pointercancel',finish);
    stage.addEventListener('contextmenu',e=>{if(e.target.closest('.nt-face,.nt-folder,.nt-tile'))e.preventDefault()});
    signal.addEventListener('abort',abort);
  }
  function handle(a,k){
    if(a.startsWith('jn-'))return journal?.handle(a,k);
    if(edit&&edit.handle(a,k))return;
    const n=k?noteMap.get(k)||focused:null;
    if(!edit)scroll=one('.nt-feed')?.scrollTop||0;
    const batch=()=>records().filter(n=>!selected.size||selected.has(n.id));
    switch(a){
      case 'dismiss':return dismiss();
      case 'parent':mode='folders';current='main';return list(true);
      case 'folder':mode='list';current=k;return list(true);
      case 'addFolder':case 'rename':return folderForm(k);
      case 'manage':return manage(k);
      case 'drop':return removeFolder(k);
      case 'more':return options();
      case 'gallery':settings({gallery:!pref.gallery});return list(true);
      case 'sort':return sortMenu();
      case 'order':settings({order:k});return list(true);
      case 'dates':settings({dates:!pref.dates});return list(true);
      case 'collapse':settings({collapsed:{...pref.collapsed,[k]:!pref.collapsed[k]}});return list();
      case 'select':selected=new Set();return list();
      case 'all':selected=new Set(selected.size===records().length?[]:records().map(n=>n.id));return list();
      case 'batchMove':return batch().length?move(batch()):null;
      case 'batchDelete':return remove(batch());
      case 'cancelSelect':selected=null;return list();
      case 'filter':filter=k;return redrawSearch();
      case 'unfilter':filter='';return redrawSearch();
      case 'dictate':return dictate();
      case 'clear':query='';redrawSearch();return one('#nt-query').focus();
      case 'stop':return stopSearch();
      case 'new':return newNote();
      case 'peek':return open(n);
      case 'open':
        if(skipUntil>Date.now())return;
        if(!selected)return open(n);
        if(selected.has(k))selected.delete(k);else selected.add(k);
        return list();
      case 'share':return share(n);
      case 'restore':case 'move':return move([n]);
      case 'delete':return remove([n]);
      case 'pin':
        if(n&&put({...n,pinned:!n.pinned})){
          if(!n.pinned&&pref.collapsed.pinned)settings({collapsed:{...pref.collapsed,pinned:false}});
          if(edit){edit.pin(!n.pinned);dismiss()}else list(!n.pinned);
          haptic(6);
        }
        return;
      case 'duplicate':{
        const copy={...n,id:uid(),pinned:false,dynamic:false,updated:Date.now(),created:Date.now()};
        if(put(copy))open(copy);
      }
    }
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('[data-na]');
    if(b&&!b.disabled&&root.contains(b)){
      if(b.closest('.nt-search'))e.preventDefault();
      handle(b.dataset.na,b.dataset.k||'');
    }else if(!edit)closeSwipe();
  });
  // Safari can pan over the page. The installed phone stays at the top,
  // even when WebKit reports a keyboard-sized offset in the visual viewport.
  function sharedViewport(rect,v,installed){
    if(!v||!v.height||v.scale>=1.06)return null;
    const offset=Math.max(0,v.offsetTop||0);
    // In a compressed portrait viewport both gaps can exceed the height
    // reported between them. Its lower edge still identifies the keyboard.
    const compressed=rect.height>rect.width&&rect.top>=0&&
      Math.min(offset,rect.bottom-offset-v.height)>v.height;
    const top=installed||compressed?0:offset;
    const bottom=(compressed?offset:top)+v.height;
    const covered=Math.max(0,top-rect.top)+Math.max(0,rect.bottom-bottom);
    return covered>105&&bottom>rect.top&&top<rect.bottom?{top,bottom}:null;
  }
  function viewport(){
    if(!alive())return;
    const v=window.visualViewport,rect=app.getBoundingClientRect(),isTyping=root.contains(document.activeElement);
    const editor=overlay.classList.contains('nt-jneditor');
    if(editor||one('.jn-commentbox')){
      const pane=editor?overlay:stage;
      const frame=isTyping&&sharedViewport(rect,v,document.documentElement.classList.contains('ios-home-launch'));
      root.style.marginBottom=root.style.marginTop='';
      app.classList.toggle('nt-keyboard',!!frame);
      // Measure the unshrunk parent after hiding the Home bar. Changing
      // only the reader keeps its toolbar and input outside the scroller.
      const box=root.getBoundingClientRect();
      const top=(frame?Math.max(0,Math.round(frame.top-box.top)):0)+'px';
      const bottom=(frame?Math.max(0,Math.round(box.bottom-frame.bottom)):0)+'px';
      if(pane.style.getPropertyValue('--jn-top')!==top||pane.style.getPropertyValue('--jn-bottom')!==bottom){
        pane.style.setProperty('--jn-top',top);
        pane.style.setProperty('--jn-bottom',bottom);
        if(!editor&&frame)journal?.reveal();
      }
      return !!frame;
    }
    const inset=isTyping&&v&&v.scale<1.06?Math.round(rect.bottom-v.offsetTop-v.height):0;
    const shift=isTyping&&v&&v.scale<1.06?Math.max(0,Math.round(v.offsetTop-rect.top)):0;
    const keyboard=inset+shift>105;
    app.classList.toggle('nt-keyboard',keyboard);
    root.style.marginBottom=keyboard?Math.max(inset,0)+'px':'';
    root.style.marginTop=keyboard?shift+'px':'';
    if(keyboard)edit?.reveal();
  }
  // Recheck after the Chinese candidate bar settles, including iOS opens
  // that omit the last visualViewport event. Stop on app unmount.
  if(window.watchWritingViewport)window.watchWritingViewport(root,viewport,signal);
  else{
    for(const event of ['resize','scroll'])window.visualViewport?.addEventListener(event,viewport,{signal,passive:true});
    window.addEventListener('resize',viewport,{signal,passive:true});
    for(const event of ['focusin','focusout'])root.addEventListener(event,()=>requestAnimationFrame(viewport));
  }
  root.addEventListener('keydown',e=>{
    if(e.isComposing)return;
    if(e.key==='Escape'){
      if(overlay.childElementCount)dismiss();
      else if(journal?.active())journal.back();else if(edit)edit.handle('back');else if(searching)stopSearch();else if(selected){selected=null;list()}
    }
    if((e.metaKey||e.ctrlKey)&&e.key==='f'){e.preventDefault();if(edit)edit.handle('find');else one('.nt-search input')?.focus()}
  });
  window.addEventListener('pagehide',()=>edit?.save(),{signal});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)edit?.save()},{signal});
  if(journals&&window.PhoneNotesSharing){
    journal=window.PhoneNotesSharing.attach(journals,{app,stage,root,overlay,one,button,icon,round,glassTools,esc,
      layer,ask,dismiss,sheetHeader,mark,bottom,topTitle,group,pretty,dateFull,toast,tip,signal,share,haptic,
      parent:()=>handle('parent','')});
    journals.wake();
  }
  read();gesture();
  if(fromWidget&&!noteMap.get(special)?.hidden&&!noteMap.get(special)?.trash)open(noteMap.get(special));
  else list();
  return ()=>{
    edit?.close();dismiss();controller.abort();mic?.abort();clearTimeout(timer);
    if(root.contains(document.activeElement))document.activeElement.blur();
    for(const url of held.values())URL.revokeObjectURL(url);
    held.clear();dbPromise?.then(db=>db.close()).catch(()=>{});
    app.classList.remove('nt-writing','nt-keyboard');
    root.remove();
  };
}
// A quota error can leave the newest edit only in this page's memory.
function pendingForBackup(){
  return Array.from(pendingDrafts,([key,draft])=>[key,JSON.stringify(draft)]);
}
window.PhoneNotes={mount,pendingForBackup};
})();
