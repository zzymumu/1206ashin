(() => {
'use strict';
const glyphs={
  globe:'<circle cx="12" cy="12" r="10.3"/><path d="M2 12h20M12 1.8v20.4M4.3 5.8C8.6 8 15.4 8 19.7 5.8M4.3 18.2C8.6 16 15.4 16 19.7 18.2M11.7 2.1c-6.1 4-6.1 15.8 0 19.8m.6 0c6.1-4 6.1-15.8 0-19.8"/>',
  alarm:'<path fill="currentColor" stroke="none" d="M1 8.5A5.8 5.8 0 0 1 8.4 1.1c.5.2.5.9.1 1.1A16 16 0 0 0 2 8.6q-.6.8-1-.1m22 0a5.8 5.8 0 0 0-7.4-7.4c-.5.2-.5.9-.1 1.1A16 16 0 0 1 22 8.6q.6.8 1-.1"/><circle cx="12" cy="12.9" r="8.8" stroke-width="2.3"/><path d="M12 7.2v5.7L16 15M5.8 19.3l-2 2.6m14.4-2.6 2 2.6" stroke-width="2.1"/>',
  watch:'<path d="M10 1.7h4M12 1.7v3m6.6 2.4 1.6-2.2m-.8-.6 1.6 1.2" stroke-width="2"/><circle cx="12" cy="13.6" r="8.9" stroke-width="2.4"/><path d="M12 7.7v5.9" stroke-width="2"/><circle cx="12" cy="13.6" r="1.2" fill="currentColor" stroke="none"/>',
  timer:'<path d="M12 2.2a9.8 9.8 0 1 1-8.2 4.5M12 2.2v4.5" stroke-width="2.4"/><path d="m11.5 13.5-5-8 7 6a1.36 1.36 0 1 1-2 2" fill="currentColor" stroke-width=".7"/>',
  close:'<path d="m5.2 5.2 13.6 13.6m0-13.6L5.2 18.8"/>',add:'<path d="M3 12h18M12 3v18"/>',
  check:'<path d="m4 12 5 5.4L20 5.2" stroke-width="2.8"/>',back:'<path d="M15.5 3.5 7 12l8.5 8.5" stroke-width="2.7"/>',next:'<path d="m9 5 7 7-7 7" stroke-width="3"/>',
  drag:'<path d="M3 7.3h18M3 12h18M3 16.7h18" stroke-width="2.3"/>',minus:'<path d="M4.5 12h15" stroke-width="3.4"/>',
  trash:'<path d="M3 6h18m-12 0V4q0-1.8 2-1.8h2q2 0 2 1.8v2M5 6l1 13.4q.1 2.3 2.2 2.3h7.6q2 0 2.2-2.3L19 6m-9.2 3.6.4 8.6m4-8.6-.4 8.6"/>',
  bed:'<path fill="currentColor" stroke="none" d="M2.3 12.2v-6q0-2 2.2-2h15q2.2 0 2.2 2v6H20V9q0-1.2-1.2-1.2h-5Q12.6 7.8 12.6 9v3.2h-1.2V9q0-1.2-1.2-1.2h-5Q4 7.8 4 9v3.2zm-1.8 2.4c0-.9.7-1.6 1.6-1.6h19.8c.9 0 1.6.7 1.6 1.6v4.6a1.1 1.1 0 0 1-2.2 0v-1H2.7v1a1.1 1.1 0 0 1-2.2 0z"/>',
  search:'<circle cx="10.3" cy="10.3" r="7.3"/><path d="m16 16 5.1 5.1" stroke-width="2.6"/>',
  pause:'<path d="M8 5.2v13.6M16 5.2v13.6" stroke-width="4.5"/>',
  play:'<path fill="currentColor" stroke="none" d="M6 4.8Q6 2 8.4 3.4l12.1 7.1q2.4 1.5 0 3L8.4 20.6Q6 22 6 19.2z"/>',
  bell:'<path fill="currentColor" stroke="none" d="M11 2a1 1 0 0 1 2 0v1c5 .8 5.8 4.3 6 8 0 3 1 4 2 5.6q1 1.9-1.4 1.9H4.4Q2 18.5 3 16.6C4 15 5 14 5 11c.2-3.7 1-7.2 6-8zM9 20h6q-3 5.5-6 0"/>'
};
const icon=(k,size=22)=>'<svg aria-hidden="true" viewBox="0 0 24 24" width="'+size+'" height="'+size+'" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+(k==='globe'?1.4:2)+'">'+glyphs[k]+'</svg>';
const names=['世界時鐘','鬧鐘','碼錶','計時器'],symbols=['globe','alarm','watch','timer'];
const alias={'Asia/Calcutta':'Asia/Kolkata','Asia/Katmandu':'Asia/Kathmandu','Europe/Kiev':'Europe/Kyiv','Asia/Saigon':'Asia/Ho_Chi_Minh','America/Godthab':'America/Nuuk','America/Buenos_Aires':'America/Argentina/Buenos_Aires','Etc/UTC':'UTC'};
const places=window.PhoneClockPlaces||[];
const dayWords=['日','一','二','三','四','五','六'];
const summary=days=>days.length===7?'每天':!days.length?'永不':days.join()==='1,2,3,4,5'?'平日':days.join()==='0,6'?'週末':days.map(d=>'週'+dayWords[d]).join('、');
const mins=value=>+value.slice(0,2)*60 + +value.slice(3,5);
const formatters=new Map();
function wall(zone,date){
  if(!formatters.has(zone))formatters.set(zone,new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}));
  const d=Object.fromEntries(formatters.get(zone).formatToParts(date).map(p=>[p.type,p.value]));
  const day=Date.UTC(d.year,d.month-1,d.day)/86400000;
  return {day,minutes:day*1440+Number(d.hour)*60+Number(d.minute),time:d.hour+':'+d.minute};
}
function offset(here,there){
  const delta=there.minutes-here.minutes,n=Math.abs(delta),day=there.day===here.day?'今天':there.day<here.day?'昨天':'明天';
  const diff=n%60===0?n/60+' 小時':Math.floor(n/60)+' 小時 '+n%60+' 分鐘';
  return day+'，'+(delta===0?'±0 小時':(delta<0?'−':'+')+diff);
}
const zoneName=z=>places.find(p=>p[0]===(alias[z]||z)&&p[4]===p[0].split('/').at(-1).replaceAll('_',' '))?.[2]||z.split('/').at(-1).replaceAll('_',' ');
const normal=t=>t.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f _-]/g,'').replaceAll('臺','台');
let catalog=null;
function entries(){
  if(catalog)return catalog;
  let chinese,english;
  try{chinese=new Intl.DisplayNames('zh-TW',{type:'region'});english=new Intl.DisplayNames('en',{type:'region'})}catch{}
  const known=new Set(places.map(p=>p[0]));
  const extra=(Intl.supportedValuesOf?.('timeZone')||[]).filter(z=>!known.has(alias[z]||z)).map(z=>[z,'',zoneName(z),'',zoneName(z)]);
  catalog=[...places,...extra].map(([zone,code,name,alt,en])=>{
    const country=code&&code!=='001'?(chinese?.of(code)||code):'';
    const query=normal([name,alt,en,country,code?english?.of(code):'',code].join(' '));
    return {zone,name,country,query,en,letter:en[0].toUpperCase()};
  }).sort((a,b)=>a.en.localeCompare(b.en,'en'));
  return catalog;
}
function open(app,engine){
  const {s,id,esc,stamp,pad,duration,units,nextAt,elapsed,left,alarm,localZone,sounds,arm,timerAction,begin,commit,check,preview,hush,toast,haptic}=engine;
  app.innerHTML='<div class="app-status-spacer"></div><section class="tc-root" aria-label="時鐘" aria-live="off"><div class="tc-main"></div><nav class="tc-tabs" aria-label="時鐘功能"></nav><div class="tc-overlay"></div></section><div class="app-homebar" aria-label="回到主畫面" role="button"></div>';
  const root=app.querySelector('.tc-root'),main=root.firstElementChild,nav=main.nextElementSibling,overlay=nav.nextElementSibling;
  const one=selector=>root.querySelector(selector),all=selector=>Array.from(root.querySelectorAll(selector));
  const controller=new AbortController(),{signal}=controller;
  const valid=()=>root.isConnected&&!signal.aborted;
  let editing=false,sheet='',draft=null,detail='',timerDraft=null,wheels=[],swipe,drag,skip=false,raf=0,secondTick=0;
  const button=(a,label,inside='',key='',cls='',off=false)=>'<button type="button" data-tc="'+a+'" data-key="'+esc(key)+'" aria-label="'+esc(label)+'" class="'+cls+'"'+(off?' disabled':'')+'>'+(inside||esc(label))+'</button>';
  const circle=(a,label,g,key='',cls='',size=22)=>button(a,label,icon(g,size),key,'tc-circle tc-glass '+cls);
  const small=(a,t,key='')=>button(a,t,'',key,'tc-small');
  const link=(a,t,value='',key='')=>button(a,t,'<span>'+esc(t)+'</span><span class="tc-value">'+esc(value)+'</span>'+icon('next',14),key,'tc-item');
  const toggle=(a,label,on,k='')=>'<button type="button" data-tc="'+a+'" data-key="'+esc(k)+'" role="switch" aria-label="'+esc(label)+'" aria-checked="'+on+'" class="tc-switch"><i></i></button>';
  const checkrow=(a,t,k,on)=>button(a,t,'<span>'+esc(t)+'</span>'+(on?icon('check',18):''),k,'tc-item tc-option'+(on?' tc-chosen':''));
  const pair=(l,r)=>'<div class="tc-actions">'+l+r+'</div>';
  const big=(a,t,cls='',k='',off=false)=>button(a,t,'',k,'tc-big '+cls,off);
  const group=content=>'<div class="tc-group">'+content+'</div>';
  const del=(k,action='delete')=>button(action,'刪除',icon('trash',23),k,'tc-delete');
  const red=(k)=>button('expose','移除',icon('minus',15),k,'tc-remove');
  const row=(k,html,cls='',canDelete=true)=>'<div class="tc-row '+cls+'" data-row="'+esc(k)+'">'+(canDelete?del(k):'')+
    '<div class="tc-front">'+(editing&&canDelete?red(k):'')+html+'</div></div>';
  const alarmList=()=>s.alarms.filter(a=>!a.sleep).sort((a,b)=>a.time.localeCompare(b.time));
  const regular=()=>s.timers.find(t=>t.id===detail);
  const findAlarm=k=>s.alarms.find(a=>a.id===k);
  const findTimer=k=>s.timers.find(a=>a.id===k);
  function tabs(){
    nav.innerHTML=names.map((t,i)=>'<button data-tc="tab" type="button" aria-pressed="'+(i===s.tab)+'" data-key="'+i+'">'+icon(symbols[i],26)+'<span>'+t+'</span></button>').join('');
  }
  function page(contents,canEdit,plus=true){
    const t=names[s.tab];
    main.innerHTML='<header class="tc-nav">'+(canEdit||editing?button('edit',editing?'完成':'編輯','','','tc-glass tc-edit'+(editing?' tc-orange':'')):'<span></span>')+
      '<b>'+t+'</b>'+(plus?circle('add','新增'+(s.tab===0?'城市':t),'add','','tc-orange',25):'<span></span>')+'</header>'+
      '<div class="tc-scroll"><h1>'+t+'</h1>'+contents+'</div>';
    const scroll=main.querySelector('.tc-scroll');
    scroll.onscroll=()=>{
      main.firstChild.classList.toggle('tc-scrolled',scroll.scrollTop>0);
      main.firstChild.classList.toggle('tc-compact',scroll.scrollTop>38);
    };
  }
  function world(){
    page(s.cities.length?s.cities.map(c=>{
      const zone=c.zone==='local'?localZone():c.zone,name=c.name||zoneName(zone);
      return row(c.id,'<div class="tc-place"><small></small><strong>'+esc(name)+'</strong></div><time data-zone="'+esc(zone)+'"></time>'+
        (editing?button('drag','重新排序 '+name,icon('drag',25),c.id,'tc-drag'):''),'tc-city');
    }).join(''):'<p class="tc-empty">沒有世界時鐘</p>',!!s.cities.length);
    zones();
  }
  function zones(){
    const now=new Date(),here=wall(localZone(),now);
    for(const t of main.querySelectorAll('time[data-zone]')){
      const there=wall(t.dataset.zone,now),text=offset(here,there);
      if(t.textContent!==there.time)t.textContent=there.time;
      const info=t.previousElementSibling.firstChild;if(info.textContent!==text)info.textContent=text;
    }
  }
  const alarmCaption=a=>a.nap?'稍後提醒 '+stamp(new Date(a.nap)):(a.label||'鬧鐘')+(a.days.length?'，'+summary(a.days):'');
  function dayOf(at){
    const target=new Date(at),today=new Date();
    if(target.toDateString()===today.toDateString())return '今天';
    today.setDate(today.getDate()+1);
    return target.toDateString()===today.toDateString()?'明天':'週'+dayWords[target.getDay()];
  }
  function alarms(){
    const sleep=s.alarms.find(a=>a.sleep);
    const sleepTime=sleep?.nap||sleep?.at;
    const sleepInfo=sleep&&(sleep.enabled||sleep.nap)?'<b>'+esc(stamp(new Date(sleepTime)))+'</b><span>'+esc(dayOf(sleepTime))+'，起床</span>':
      '<strong>'+(sleep?'鬧鐘已關閉':'沒有鬧鐘')+'</strong>';
    const rest=alarmList();
    const heading='<h2 class="tc-wake-heading">'+icon('bed',25)+'睡眠 <i></i> 起床</h2>'+
      '<div class="tc-wake"><div>'+sleepInfo+'</div>'+small('wake',sleep?'更改':'設定')+'</div>';
    const cards=rest.map(a=>{
      const title=a.label||'鬧鐘',on=!!(a.enabled||a.nap),label=alarmCaption(a);
      return row(a.id,button('alarm',a.time+' '+title,'<time>'+esc(a.time)+'</time><span>'+esc(label)+'</span>',a.id,'tc-alarm-open')+
        (editing?icon('next',16):toggle('enable',a.time+' 鬧鐘',on,a.id)),'tc-alarm'+(on?'':' tc-off'));
    }).join('');
    page(heading+(rest.length?'<h2 class="tc-other">其他</h2>'+cards:'<p class="tc-empty tc-noalarm">沒有鬧鐘</p>'),!!rest.length);
  }
  function sheetTop(t,sub=false,ok=true){
    return '<div class="tc-sheethead">'+circle(sub?'return':'cancelSheet',sub?'返回':'取消',sub?'back':'close','','',sub?21:18)+
      '<b>'+esc(t)+'</b>'+(ok?circle('save','完成','check','','tc-orange',22):'')+'</div>';
  }
  function showSheet(kind,html,extra=''){
    release();sheet=kind;main.inert=true;nav.inert=true;
    overlay.className='tc-overlay tc-visible '+extra;
    overlay.innerHTML='<button type="button" class="tc-scrim" data-tc="cancelSheet" aria-label="關閉選單"></button><section class="tc-sheet" role="dialog" aria-modal="true">'+html+'</section>';
    overlay.scrollTop=0;
  }
  function closeSheet(){
    if(!sheet)return;
    main.inert=false;nav.inert=false;hush();sheet='';overlay.className='tc-overlay';overlay.replaceChildren();release();draft=null;
    keyboard();
  }
  function chooseCity(){
    showSheet('cities',sheetTop('選擇城市',false,false)+'<label class="tc-search">'+icon('search',19)+'<input id="tc-search" type="search" placeholder="搜尋" aria-label="搜尋城市" autocomplete="off" autocapitalize="off"></label><div class="tc-results"></div><div class="tc-index"></div>','tc-place-sheet');
    const field=one('#tc-search'),results=one('.tc-results'),index=one('.tc-index'),items=entries();
    function fill(){
      const term=normal(field.value.trim()),used=new Set(s.cities.map(c=>{
        const zone=c.zone==='local'?localZone():c.zone;
        return (alias[zone]||zone)+'|'+(c.name||zoneName(zone));
      }));
      let letter='',html='',letters=[];
      items.forEach((p,i)=>{
        if(term&&!p.query.includes(term))return;
        if(!term&&letter!==p.letter){
          letter=p.letter;letters.push(letter);
          html+='<strong data-letter="'+esc(letter)+'">'+esc(letter)+'</strong>';
        }
        const added=used.has((alias[p.zone]||p.zone)+'|'+p.name);
        html+=button('city',p.name,'<span>'+esc(p.name)+(p.country&&p.country!==p.name?'，'+esc(p.country):'')+'</span>'+(added?icon('check',16):''),i,'tc-city-pick',added);
      });
      results.innerHTML=html||'<p class="tc-empty">找不到城市</p>';results.scrollTop=0;
      index.innerHTML=letters.map(l=>button('index',l,'',l)).join('');
    }
    field.oninput=fill;
    field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)results.querySelector('button:not(:disabled)')?.click()};
    index.onpointermove=e=>{
      if(e.buttons!==1)return;
      const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('button');
      if(b?.dataset.tc==='index')goLetter(b.dataset.key);
    };
    fill();
  }
  function goLetter(k){
    const el=all('[data-letter]').find(e=>e.dataset.letter===k);
    if(el)one('.tc-results').scrollTop=el.offsetTop;
  }
  function addCity(k){
    const p=entries()[+k];if(!p)return;
    try{wall(p.zone,new Date())}catch{toast('這個裝置未提供此時區');return}
    s.cities.push({id:id(),zone:p.zone,name:p.name});closeSheet();editing=false;commit();render();
  }
  // Native momentum scrolling with snap points and tappable adjacent values.
  function wheelHTML(n,unit,caption,zero=true){
    const cells=Array.from({length:n*3},(_,i)=>'<span data-pos="'+i+'">'+(zero?pad(i%n):i%n)+'</span>').join('');
    return '<div class="tc-spool"><div class="tc-wheel" tabindex="0" role="spinbutton" aria-label="'+caption+'" aria-valuemin="0" aria-valuemax="'+(n-1)+'" data-max="'+n+'">'+cells+'</div>'+(unit?'<b>'+unit+'</b>':'')+'</div>';
  }
  const hourPicker=(mode='')=>'<div class="tc-rollers tc-timepicker '+mode+'">'+wheelHTML(24,'','小時')+wheelHTML(60,'','分鐘')+'</div>';
  const lengthPicker=()=>'<div class="tc-rollers tc-length">'+wheelHTML(24,'小時','小時',false)+wheelHTML(60,'分鐘','分鐘',false)+wheelHTML(60,'秒','秒',false)+'</div>';
  function setupWheels(parent,values,fn){
    const controls=Array.from(parent.querySelectorAll('.tc-wheel'));
    const data=values.slice();
    controls.forEach((el,idx)=>{
      const n=Number(el.dataset.max);let step=el.firstElementChild.offsetHeight;
      let old=-20,done,buffer='',lastKey=0,disposed=false;
      const pick=()=>Math.max(0,Math.min(n*3-1,Math.round(el.scrollTop/step)));
      function sync(){
        if(disposed||!el.isConnected)return;
        const pos=pick(),value=pos%n;
        if(old!==pos){
          for(let i=old-3;i<=old+3;i++)el.children[i]?.removeAttribute('style');
          old=pos;
          for(let i=pos-3;i<=pos+3;i++){
            const item=el.children[i],d=Math.abs(i-pos);if(!item)continue;
            item.style.opacity=[1,.58,.32,.12][d];
            item.style.transform='scaleY('+[1,.96,.8,.58][d]+')';
          }
          el.setAttribute('aria-valuenow',String(value));
          if(data[idx]!==value){data[idx]=value;fn(...data);haptic(2)}
        }
        clearTimeout(done);
        done=setTimeout(()=>{
          if(!el.isConnected||disposed)return;
          if(pos<n/2||pos>n*2.5){el.scrollTop=(n+value)*step;sync()}
        },230);
      }
      function seek(value){
        el.scrollTop=((value%n+n)%n+n)*step;sync();
      }
      el.onscroll=sync;
      el.onclick=e=>{
        const target=e.target.closest('[data-pos]');if(!target)return;
        el.scrollTop=Number(target.dataset.pos)*step;sync();
      };
      el.onkeydown=e=>{
        const k=e.key;if(e.ctrlKey||e.altKey||e.metaKey)return;
        if(k==='ArrowUp'||k==='ArrowDown')seek(data[idx]+(k==='ArrowUp'?1:-1));
        else if(k==='Home'||k==='End')seek(k==='Home'?0:n-1);
        else if(/^\d$/.test(k)){
          if(Date.now()-lastKey>900||buffer.length>=2)buffer='';
          buffer+=k;if(+buffer>=n)buffer=k;lastKey=Date.now();seek(+buffer);
        }else return;
        e.preventDefault();
      };
      const size=new ResizeObserver(()=>{
        if(disposed||!el.isConnected)return;
        const px=el.firstElementChild.offsetHeight;
        if(px&&step!==px){step=px;seek(data[idx])}
      });
      size.observe(el.firstElementChild);
      wheels.push({el,sync,destroy:()=>{disposed=true;clearTimeout(done);size.disconnect();el.onscroll=null}});
      seek(values[idx]);
    });
  }
  function readWheels(){for(const w of wheels)if(w.el.isConnected)w.sync()}
  function release(){for(const w of wheels)w.destroy();wheels=[]}
  const numberParts=ms=>{const v=Math.round(ms/1000);return [Math.floor(v/3600),Math.floor(v/60)%60,v%60]};
  const timeParts=t=>t.split(':').map(Number);
  const labelField=(value,hint,fieldId='tc-label')=>'<label class="tc-item"><span>標籤</span><input aria-label="標籤" id="'+fieldId+'" enterkeyhint="done" maxlength="80" type="text" autocomplete="off" placeholder="'+esc(hint)+'" value="'+esc(value)+'"></label>';
  function connectField(container,d){
    const field=container.querySelector('.tc-item input');
    if(!field)return;
    field.oninput=()=>{d.label=field.value};
    field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)field.blur()};
  }
  function editAlarm(k,sleep=false){
    const src=sleep?s.alarms.find(a=>a.sleep):findAlarm(k);
    draft=src?alarm(src):alarm({sleep,days:sleep?[0,1,2,3,4,5,6]:[],time:'07:00'});
    if(!src&&!sleep)draft.time=stamp(new Date(Date.now()+60000));
    if(src&&!sleep)draft.enabled=true;
    alarmSheet();
  }
  function sleepControls(){
    const field=(k,title,glyph)=>button('pickSleep',title+'時間',icon(glyph,18)+'<span>'+title+'</span><time></time>',k,'tc-bed-time');
    const handle=(k,title,glyph)=>'<div class="tc-handle" tabindex="0" role="slider" aria-label="'+title+'時間" data-handle="'+k+'" aria-valuemin="0" aria-valuemax="1439">'+icon(glyph,21)+'</div>';
    let dial='';
    for(let j=0;j<96;j++){
      dial+='<path d="M0 -99v'+(j%4?3:7)+'" stroke="'+(j%4?'#636366':'#a5a5aa')+'" transform="rotate('+j*3.75+')"/>';
      if(j%12===0){
        const a=j*Math.PI/48;
        dial+='<text x="'+(Math.sin(a)*76)+'" y="'+(-Math.cos(a)*76)+'">'+(j/4||24)+'</text>';
      }
    }
    return '<div class="tc-sleep-times">'+field('bed','就寢','bed')+field('time','起床','alarm')+'</div>'+
      '<div class="tc-orbit"><svg viewBox="-150 -150 300 300" aria-hidden="true">'+
      '<circle r="125" stroke-width="38" stroke="#39393d" fill="none"/><g class="tc-range" fill="none">'+
      '<circle r="125" stroke-width="36" stroke="#97979e" stroke-linecap="round"/>'+
      '<path stroke-width="16" stroke="#bdbdc3" stroke-dasharray="2 3"/></g>'+dial+
      '<path fill="#eeeef1" d="M-4 -49a9 9 0 1 0 13 11A11 11 0 0 1-4 -49"/>'+
      '<circle cy="43" r="5.5" fill="#ffa10b"/><path d="M0 33v2m0 16v2M-10 43h2m16 0h2M-7 36l1.5 1.5m11 11L7 50m-14 0 1.5-1.5m11-11L7 36" stroke="#ffa10b" stroke-width="1.9" stroke-linecap="round"/></svg>'+
      handle('bed','就寢','bed')+handle('time','起床','alarm')+'</div><p class="tc-sleep-length"></p>';
  }
  function sleepDial(){
    const dial=one('.tc-orbit'),arc=one('.tc-range'),handles=all('[data-handle]'),length=one('.tc-sleep-length');
    const wrap=v=>(v%1440+1440)%1440,format=v=>pad(Math.floor(wrap(v)/60))+':'+pad(wrap(v)%60);
    function draw(){
      const start=mins(draft.bed),end=mins(draft.time),duration=wrap(end-start)||1440;
      arc.setAttribute('transform','rotate('+(start/4-90)+')');
      const path=250*Math.PI*duration/1440;
      arc.firstElementChild.setAttribute('stroke-dasharray',path+' 800');
      const a=Math.min(1439.99,duration)*Math.PI/720;
      arc.lastElementChild.setAttribute('d','M125 0 A125 125 0 '+(duration>720?1:0)+' 1 '+(125*Math.cos(a))+' '+(125*Math.sin(a)));
      handles.forEach(h=>{
        const k=h.dataset.handle,v=mins(draft[k]),a=v*Math.PI/720;
        h.setAttribute('aria-valuenow',String(v));h.setAttribute('aria-valuetext',draft[k]);
        h.style.left=(50+125/3*Math.sin(a))+'%';h.style.top=(50-125/3*Math.cos(a))+'%';
        const b=one('.tc-bed-time[data-key="'+k+'"]');
        b.querySelector('time').textContent=draft[k];b.setAttribute('aria-label',(k==='bed'?'就寢':'起床')+'時間 '+draft[k]);
      });
      length.textContent='睡眠時間 '+units(duration*60000);
    }
    let moving;
    const angle=(e,box)=>Math.atan2(e.clientX-box.left-box.width/2,box.top+box.height/2-e.clientY)*720/Math.PI;
    dial.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      const box=dial.getBoundingClientRect(),a=angle(e,box),k=e.target.closest('[data-handle]')?.dataset.handle;
      const radius=Math.hypot(e.clientX-box.left-box.width/2,e.clientY-box.top-box.height/2)/box.width;
      if(!k&&(radius<.34||wrap(a-mins(draft.bed))>(wrap(mins(draft.time)-mins(draft.bed))||1440)))return;
      moving={k,box,a,start:mins(draft.bed),end:mins(draft.time),delta:0};
      dial.setPointerCapture(e.pointerId);dial.classList.add('tc-turning');haptic(4);
    };
    dial.onpointermove=e=>{
      if(!moving||!e.isPrimary)return;
      const {box,a,k,start,end}=moving,delta=Math.round((angle(e,box)-a)/5)*5;
      if(delta===moving.delta)return;
      if(k!=='time')draft.bed=format(start+delta);
      if(k!=='bed')draft.time=format(end+delta);
      moving.delta=delta;draw();haptic(2);
    };
    dial.onpointerup=dial.onpointercancel=()=>{moving=null;dial.classList.remove('tc-turning')};
    for(const h of handles)h.onkeydown=e=>{
      if(!['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].includes(e.key))return;
      e.preventDefault();const k=h.dataset.handle;draft[k]=format(mins(draft[k])+(['ArrowUp','ArrowRight'].includes(e.key)?5:-5));draw();
    };
    draw();
  }
  function pickSleep(k){
    showSheet('pickSleep',sheetTop(k==='bed'?'就寢時間':'起床時間',true,false)+'<div class="tc-form">'+hourPicker()+'</div>');
    setupWheels(overlay,timeParts(draft[k]),(h,m)=>{draft[k]=pad(h)+':'+pad(m)});
  }
  function alarmSheet(){
    const old=!!findAlarm(draft.id),sleep=draft.sleep;
    showSheet('alarm',sheetTop(sleep?'睡眠與起床':old?'編輯鬧鐘':'加入鬧鐘')+
      '<div class="tc-form">'+(sleep?sleepControls():hourPicker())+
      group((sleep?'<div class="tc-item"><span>起床鬧鐘</span>'+toggle('wakeEnabled','起床鬧鐘',draft.enabled)+'</div>':'')+
        link('repeat','重複',summary(draft.days))+(!sleep?labelField(draft.label,'鬧鐘'):'')+link('sound','提示聲',sounds[draft.sound][0]))+
      group('<div class="tc-item"><span>稍後提醒</span>'+toggle('snooze','稍後提醒',draft.snooze)+'</div>'+
        (draft.snooze?link('delay','稍後提醒延續時間',draft.delay+' 分鐘'):''))+
      (old?group(button('deleteAlarm',sleep?'刪除睡眠排程':'刪除鬧鐘','','','tc-clear')):'')+
      '</div>');
    if(!sleep)setupWheels(overlay,timeParts(draft.time),(h,m)=>{draft.time=pad(h)+':'+pad(m)});
    else sleepDial();
    connectField(overlay,draft);
  }
  function subSheet(kind){
    readWheels();
    let title,rows;
    if(kind==='repeat'){
      title='重複';
      rows=dayWords.map((v,i)=>checkrow('day','每週'+v,i,draft.days.includes(i))).join('');
    }else if(kind==='delay'){
      title='稍後提醒延續時間';
      rows=Array.from({length:15},(_,i)=>checkrow('delayValue',(i+1)+' 分鐘',i+1,draft.delay===i+1)).join('');
    }else{
      title=draft?'提示聲':'當計時結束';
      rows=sounds.map(([name],i)=>checkrow('tone',name,i,(draft||timerDraft).sound===i)).join('');
    }
    showSheet(kind,sheetTop(title,true,false)+'<div class="tc-form">'+group(rows)+'</div>');
  }
  function goBack(){
    readWheels();hush();
    if(draft)alarmSheet();else if(timerDraft?.modal)timerSheet();else{closeSheet();render()}
  }
  function chooseDay(k){
    const d=+k,chosen=draft.days.includes(d);
    if(chosen)draft.days=draft.days.filter(n=>n!==d);else{draft.days.push(d);draft.days.sort()}
    const b=one('[data-tc="day"][data-key="'+k+'"]');
    b.classList.toggle('tc-chosen',!chosen);
    if(chosen)b.querySelector('svg')?.remove();else b.insertAdjacentHTML('beforeend',icon('check',18));
  }
  function saveAlarm(){
    readWheels();if(!draft)return;
    const i=s.alarms.findIndex(a=>a.id===draft.id);
    draft.label=draft.label.trim();arm(draft,draft.enabled);
    if(i>=0)s.alarms[i]=draft;else s.alarms.push(draft);
    editing=false;closeSheet();commit();render();
  }
  function analogFace(){
    const mark=(r,a,inner)=>'<path d="M0 -'+r+'v'+inner+'" transform="rotate('+a+')"/>';
    const text=(r,a,n)=>'<text x="'+(Math.sin(a*Math.PI/180)*r).toFixed(2)+'" y="'+(-Math.cos(a*Math.PI/180)*r).toFixed(2)+'">'+n+'</text>';
    let minor='',major='',numbers='',sub='',subtext='';
    for(let i=0;i<240;i++){if(i%4)minor+=mark(158,i*1.5,6);else major+=mark(158,i*1.5,i%20?10:14)}
    for(let j=1;j<=12;j++)numbers+=text(127,j*30,j*5);
    for(let j=0;j<60;j++)sub+=mark(34,j*6,j%10?3.5:6);
    for(let j=1;j<=6;j++)subtext+=text(21,j*60,j*5);
    return '<svg class="tc-face" viewBox="-162 -162 324 324" aria-label="指針碼錶"><g fill="none" stroke-width="1.1" stroke="#7b7b80">'+minor+'</g><g stroke="#fff" stroke-width="1.6">'+major+'</g>'+
      '<g class="tc-numbers">'+numbers+'</g><g transform="translate(0 -65)"><g stroke="#ccc" stroke-width=".95">'+sub+'</g><g class="tc-subnums">'+subtext+'</g>'+
      '<g class="tc-minute"><path d="M0 -33V7" stroke="#ff9f0a" stroke-width="1.5"/></g><circle r="2.6" fill="#ff9f0a"/></g>'+
      '<text class="tc-subdial" y="68"></text>'+
      '<g class="tc-laphand"><path d="M0 -158V27" stroke="#0a84ff" stroke-width="1.8"/></g><g class="tc-second"><path d="M0 -158V27" stroke="#ff9f0a" stroke-width="1.8"/></g><circle r="5" fill="#ff9f0a"/><circle r="2.3" fill="#161616"/></svg>';
  }
  function stopwatch(){
    const running=!!s.since,total=elapsed(s),laps=s.laps.map((v,i)=>v-(s.laps[i-1]||0));
    const slow=Math.max(...laps),fast=Math.min(...laps);
    const lap=(i,cls,content)=>'<div class="tc-lap '+cls+'"><span>第 '+i+' 圈</span><time>'+content+'</time></div>';
    main.innerHTML='<div class="tc-stopwatch"><div class="tc-faces" aria-live="off"><div class="tc-digital"><time></time></div><div class="tc-analog">'+analogFace()+'</div></div>'+
      '<div class="tc-dots">'+button('face','數位錶面','<i></i>',0)+button('face','指針錶面','<i></i>',1)+'</div>'+
      pair(big('lap',running?'分圈':'重置','',null,!total&&!running),big('startWatch',running?'停止':'開始',running?'tc-red':'tc-green'))+
      '<div class="tc-laps">'+(running||total?lap(laps.length+1,'tc-current',''):'')+
      laps.map((v,i)=>lap(i+1,fast===slow?'':v===fast?'tc-fast':v===slow?'tc-slow':'',duration(v,true))).reverse().join('')+
      '<div class="tc-lap-lines"></div></div></div>';
    const pages=one('.tc-faces');
    pages.scrollLeft=s.analog?pages.clientWidth:0;
    const dots=all('.tc-dots button');
    function updateDots(){dots.forEach((d,i)=>d.setAttribute('aria-pressed',String(!!i===s.analog)))}
    updateDots();
    // A thumb only needs a short pull. Follow it, then settle on a whole page.
    let pull=null;
    pages.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      pull={x:e.clientX,y:e.clientY,start:Number(s.analog),at:pages.scrollLeft};
      pages.setPointerCapture(e.pointerId);
    };
    pages.onpointermove=e=>{
      if(!pull||!e.isPrimary)return;
      const dx=e.clientX-pull.x;
      if(Math.abs(dx)>Math.abs(e.clientY-pull.y))pages.scrollLeft=pull.at-dx;
    };
    pages.onpointerup=pages.onpointercancel=e=>{
      if(!pull||!e.isPrimary)return;
      const dx=e.clientX-pull.x,dy=e.clientY-pull.y;
      const target=e.type==='pointerup'&&Math.abs(dx)>Math.max(32,Math.abs(dy))?+(dx<0):pull.start;
      pull=null;
      pages.scrollTo({left:pages.clientWidth*target,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    };
    pages.onscroll=()=>{
      if(!valid()||!pages.isConnected)return;
      const analog=pages.scrollLeft>pages.clientWidth*.5;
      if(analog!==s.analog){s.analog=analog;updateDots();commit();drawWatch()}
    };
    watchNodes={digital:one('.tc-digital time'),mini:one('.tc-subdial'),second:one('.tc-second'),minute:one('.tc-minute'),lap:one('.tc-laphand'),time:one('.tc-current time')};
    drawWatch();
  }
  let watchNodes;
  function drawWatch(){
    const el=watchNodes;if(!el?.digital.isConnected)return;
    const ms=elapsed(s),last=ms-(s.laps.at(-1)||0),text=duration(ms,true);
    el.digital.textContent=text;el.digital.classList.toggle('tc-long',text.length>8);
    if(el.time)el.time.textContent=duration(last,true);
    if(s.analog||!s.since||!el.mini.textContent){
      el.mini.textContent=text;
      el.second.setAttribute('transform','rotate('+(ms%60000*.006)+')');
      el.lap.setAttribute('transform','rotate('+(last%60000*.006)+')');
      el.minute.setAttribute('transform','rotate('+(ms%1800000*.0002)+')');
    }
  }
  function watchAction(key){
    if(key==='lap'){
      if(s.since)s.laps.push(elapsed(s));else{s.laps=[];s.elapsed=0}
    }else if(s.since){s.elapsed=elapsed(s);s.since=0}else s.since=Date.now();
    commit();haptic(7);render();
  }
  const timeText=t=>esc(t.label||units(t.length));
  const timerFields=d=>lengthPicker()+group(labelField(d.label,'計時器',d.modal?'tc-label':'tc-length-label')+link('sound','當計時結束',sounds[d.sound][0]));
  const freshTimer=modal=>({length:s.length,label:'',sound:s.tone,modal});
  function connectTimer(parent){
    setupWheels(parent,numberParts(timerDraft.length),(h,m,sec)=>{
      timerDraft.length=(h*3600+m*60+sec)*1000;
      const start=parent.querySelector('[data-tc=startTimer]');if(start)start.disabled=!timerDraft.length;
    });
    connectField(parent,timerDraft);
  }
  function recent(){
    if(!s.recent.length)return '';
    return '<h2>最近項目</h2>'+s.recent.map(t=>row(t.id,button('reuse',units(t.length),'<time>'+esc(duration(t.length))+'</time><span>'+timeText(t)+'</span>',t.id,'tc-reuse')+
      circle('quick','開始 '+units(t.length),'play',t.id,'tc-green',22),'tc-old')).join('');
  }
  const control=t=>circle('toggle',t.end?'暫停':'繼續',t.end?'pause':'play',t.id,'tc-amber',22);
  function timers(){
    const t=regular();
    if(t&&!editing){countdown(t);return}
    detail='';
    const running=s.timers.length>0;
    if(!running){
      if(!timerDraft||timerDraft.modal)timerDraft=freshTimer(false);
      page('<div class="tc-create">'+timerFields(timerDraft)+pair(big('resetPicker','取消'),big('startTimer','開始','tc-green','',!timerDraft.length))+'</div>'+recent(),s.recent.length>0,false);
      connectTimer(main);
    }else{
      page(s.timers.map(item=>row(item.id,button('detail','查看 '+(item.label||units(item.length)),'<time data-timer="'+esc(item.id)+'">'+duration(left(item))+'</time><span>'+timeText(item)+'</span>',item.id,'tc-running')+control(item),'tc-active-timer')).join('')+recent(),true);
    }
  }
  function timerSheet(from){
    if(from)timerDraft={...from,modal:true};
    if(!timerDraft?.modal)timerDraft=freshTimer(true);
    showSheet('timer',sheetTop('計時器',false,false)+'<div class="tc-form">'+timerFields(timerDraft)+
      pair(big('cancelSheet','取消'),big('startTimer','開始','tc-green','',!timerDraft.length))+
      '<h2>預設</h2><div class="tc-presets">'+[1,3,5,10,15,20,30,45,60].map(v=>button('preset',v+' 分鐘','<b>'+v+'</b><small>分鐘</small>',v)).join('')+'</div></div>');
    connectTimer(overlay);
  }
  function startTimer(d){
    const t=begin({...d,label:d.label.trim()});if(!t)return;
    editing=false;closeSheet();timerDraft=null;detail=s.timers.length===1?t.id:'';commit();render();
  }
  function countdown(t){
    main.innerHTML='<div class="tc-count"><header class="tc-nav">'+circle('timerList','計時器列表','back')+'<strong>'+esc(t.label||'計時器')+'</strong>'+
      circle('add','新增計時器','add','','tc-orange',25)+'</header>'+
      '<div class="tc-count-body"><div class="tc-ring"><svg viewBox="0 0 332 332"><circle cx="166" cy="166" r="161" class="tc-track"/>'+
      '<circle class="tc-progress" transform="rotate(-90 166 166)" cx="166" cy="166" r="161" stroke-dasharray="'+(2*Math.PI*161)+'"/></svg>'+
      '<div class="tc-runtext"><div>'+icon('bell',18)+'<span>'+(t.end?stamp(new Date(t.end)):'已暫停')+'</span></div>'+
      '<time data-timer="'+esc(t.id)+'">'+duration(left(t))+'</time></div></div>'+
      pair(big('cancelTimer','取消','',t.id),big('toggle',t.end?'暫停':'繼續','tc-amber',t.id))+
      group(link('timerSound','當計時結束',sounds[t.sound][0],t.id))+'</div></div>';
    renderTimers();
  }
  function renderTimers(){
    for(const el of main.querySelectorAll('[data-timer]')){
      const t=findTimer(el.dataset.timer);if(!t)continue;
      const ms=left(t),value=duration(ms);
      if(el.textContent!==value)el.textContent=value;
      el.classList.toggle('tc-hours',value.length>5);
      const circle=main.querySelector('.tc-progress');
      if(circle)circle.setAttribute('stroke-dashoffset',String(2*Math.PI*161*(1-Math.min(1,ms/t.length))));
    }
  }
  function loop(){
    cancelAnimationFrame(raf);clearTimeout(secondTick);
    if(!valid()||document.hidden)return;
    if(s.tab===0){zones();secondTick=setTimeout(loop,Math.min(12000,60000-Date.now()%60000+30))}
    if(s.tab===2){drawWatch();if(s.since)raf=requestAnimationFrame(loop)}
    if(s.tab===3&&s.timers.some(t=>t.end)){
      renderTimers();secondTick=setTimeout(loop,detail?100:230);
    }
  }
  function render(){
    if(!valid())return;
    if(!sheet)release();
    root.dataset.tab=s.tab;root.classList.toggle('tc-editing',editing);
    tabs();
    [world,alarms,stopwatch,timers][s.tab]();
    loop();
  }
  function discard(k){
    const pool=s.tab===0?s.cities:s.tab===1?s.alarms:findTimer(k)?s.timers:s.recent;
    const idx=pool.findIndex(x=>x.id===k);if(idx===-1)return;
    pool.splice(idx,1);if(!pool.length)editing=false;
    if(k===detail)detail='';
    haptic(6);commit();render();
  }
  function act(a,k,b){
    const subj=findAlarm(k);
    switch(a){
      case 'tab':
        if(sheet)return;
        if(s.tab===+k){
          if(detail){detail='';render()}else one('.tc-scroll')?.scrollTo({top:0,behavior:'smooth'});
          return;
        }
        s.tab=+k;editing=false;detail='';commit();render();break;
      case 'edit':editing=!editing;render();break;
      case 'add':
        editing=false;root.classList.remove('tc-editing');
        if(s.tab===0)chooseCity();else if(s.tab===1)editAlarm();else timerSheet(freshTimer(true));
        break;
      case 'cancelSheet':
        if(['delay','repeat','sound','pickSleep'].includes(sheet))goBack();
        else{closeSheet();if(timerDraft?.modal)timerDraft=null;render()}
        break;
      case 'city':addCity(k);break;
      case 'index':goLetter(k);break;
      case 'alarm':editAlarm(k);break;
      case 'pickSleep':pickSleep(k);break;
      case 'wake':editAlarm('',true);break;
      case 'save':saveAlarm();break;
      case 'enable':{
        if(!subj)break;
        arm(subj,!(subj.enabled||subj.nap));haptic(7);commit();
        b.setAttribute('aria-checked',String(subj.enabled));
        const row=b.closest('.tc-alarm');
        row.classList.toggle('tc-off',!subj.enabled);
        row.querySelector('.tc-alarm-open span').textContent=alarmCaption(subj);
        break;
      }
      case 'wakeEnabled':draft.enabled=!draft.enabled;b.setAttribute('aria-checked',String(draft.enabled));break;
      case 'snooze':readWheels();draft.snooze=!draft.snooze;haptic(5);alarmSheet();break;
      case 'day':chooseDay(k);break;
      case 'repeat':case 'delay':case 'sound':subSheet(a);break;
      case 'return':goBack();break;
      case 'delayValue':draft.delay=+k;alarmSheet();break;
      case 'tone':
        if(sheet==='runningSound'){
          const t=regular();if(t){t.sound=+k;commit()}
        }else (draft||timerDraft).sound=+k;
        preview(+k);
        for(const item of all('[data-tc=tone]')){
          item.classList.toggle('tc-chosen',item===b);
          item.querySelector('svg')?.remove();
        }
        b.insertAdjacentHTML('beforeend',icon('check',18));
        break;
      case 'deleteAlarm':{const aid=draft.id;closeSheet();discard(aid);break}
      case 'face':one('.tc-faces').scrollTo({left:one('.tc-faces').clientWidth*Number(k),behavior:'smooth'});break;
      case 'startWatch':case 'lap':watchAction(a);break;
      case 'startTimer':readWheels();startTimer(timerDraft);break;
      case 'reuse':{const t=s.recent.find(x=>x.id===k);if(t)timerSheet(t);break}
      case 'quick':{const t=s.recent.find(x=>x.id===k);if(t)startTimer(t);break}
      case 'resetPicker':timerDraft=freshTimer(false);render();break;
      case 'preset':startTimer({...timerDraft,length:Number(k)*60000});break;
      case 'timerList':detail='';render();break;
      case 'detail':if(!editing){detail=k;render()}break;
      case 'timerSound':{
        const t=regular();if(!t)break;
        showSheet('runningSound',sheetTop('當計時結束',true,false)+'<div class="tc-form">'+group(sounds.map(([name],i)=>checkrow('tone',name,i,t.sound===i)).join(''))+'</div>');
        break;
      }
      case 'cancelTimer':case 'toggle':
        timerAction(k,a==='toggle'?'toggle':'cancel');
        if(a==='cancelTimer')detail='';
        commit();render();break;
      case 'expose':closeRows();expose(b.closest('.tc-row'),-74);break;
      case 'delete':discard(k);break;
    }
  }
  function closeRows(){
    for(const el of all('.tc-reveal')){el.classList.remove('tc-reveal','tc-dragging');el.style.removeProperty('--shift')}
  }
  function expose(row,x){row.classList.add('tc-reveal');row.style.setProperty('--shift',x+'px')}
  function reorder(from,to){
    if(from<0||to<0||to>=s.cities.length||from===to)return;
    s.cities.splice(to,0,s.cities.splice(from,1)[0]);commit();render();haptic(6);
  }
  root.onpointerdown=e=>{
    if(!e.isPrimary)return;
    skip=false;
    const row=e.target.closest('.tc-row');
    if(e.target.closest('.tc-delete'))return;
    if(one('.tc-reveal')){closeRows();skip=true;return}
    if(!row||sheet)return;
    if(e.target.closest('.tc-drag')){
      drag={row,y:e.clientY,idx:s.cities.findIndex(c=>c.id===row.dataset.row),to:-1};
      row.classList.add('tc-lift');row.setPointerCapture(e.pointerId);
    }else if(!editing)swipe={row,x:e.clientX,y:e.clientY,dx:0};
  };
  root.onpointermove=e=>{
    if(!e.isPrimary)return;
    if(drag){
      const rows=all('.tc-city');let to=0;
      rows.forEach((r,i)=>{const box=r.getBoundingClientRect();if(e.clientY>=box.top)to=i;r.classList.remove('tc-target')});
      drag.to=to;rows[to]?.classList.add('tc-target');
      drag.row.firstElementChild.nextElementSibling.style.transform='translateY('+(e.clientY-drag.y)+'px)';
      const sc=one('.tc-scroll'),rect=sc.getBoundingClientRect();
      if(e.clientY<rect.top+78)sc.scrollTop-=12;else if(e.clientY>rect.bottom-105)sc.scrollTop+=12;
    }else if(swipe){
      const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;
      if(!swipe.dx&&(Math.abs(dy)>10||dx>10)){swipe=null;return}
      if(!swipe.dx&&dx>-8)return;
      swipe.dx=Math.min(0,Math.max(-98,dx));swipe.row.setPointerCapture(e.pointerId);swipe.row.classList.add('tc-dragging');
      expose(swipe.row,swipe.dx);skip=true;
    }
  };
  function finish(e){
    const cancel=e.type==='pointercancel';
    if(drag){
      const sc=one('.tc-scroll').scrollTop;
      drag.row.classList.remove('tc-lift');drag.row.querySelector('.tc-front').style.transform='';
      one('.tc-target')?.classList.remove('tc-target');
      if(!cancel)reorder(drag.idx,drag.to);
      one('.tc-scroll').scrollTop=sc;drag=null;
    }
    if(swipe){
      swipe.row.classList.remove('tc-dragging');
      if(!cancel&&swipe.dx<-28)expose(swipe.row,-74);else closeRows();
      swipe=null;
    }
  }
  root.onpointerup=finish;root.onpointercancel=finish;
  root.onclick=e=>{
    if(skip){skip=false;return}
    const b=e.target.closest('[data-tc]');if(b&&!b.disabled)act(b.dataset.tc,b.dataset.key||'',b);
  };
  root.onkeydown=e=>{
    if(e.key==='Escape'){
      if(sheet)act('cancelSheet');else if(detail){detail='';render()}else if(editing){editing=false;render()}
    }
    const grip=e.target.closest('.tc-drag');
    if(grip&&['ArrowUp','ArrowDown'].includes(e.key)){
      e.preventDefault();const i=s.cities.findIndex(c=>c.id===grip.dataset.key),j=i+(e.key==='ArrowUp'?-1:1);
      reorder(i,j);all('.tc-drag')[j]?.focus();
    }
  };
  function keyboard(){
    if(!valid())return;
    const v=window.visualViewport,rect=app.getBoundingClientRect();
    const typing=root.contains(document.activeElement)&&document.activeElement.matches('input');
    const gap=typing&&v&&v.scale<=1.05?Math.max(0,Math.round(rect.bottom-v.height-v.offsetTop)):0;
    const shift=typing&&v&&v.scale<=1.05?Math.max(0,Math.round(v.offsetTop-rect.top)):0;
    app.classList.toggle('tc-keyboard',gap+shift>100);
    root.style.marginBottom=gap+shift>100?gap+'px':'';
    root.style.marginTop=gap+shift>100?shift+'px':'';
    if(typing&&gap+shift>100&&document.activeElement.closest('.tc-item'))document.activeElement.scrollIntoView({block:'nearest'});
  }
  for(const event of ['resize','scroll'])window.visualViewport?.addEventListener(event,keyboard,{signal,passive:true});
  for(const event of ['focusin','focusout'])root.addEventListener(event,()=>requestAnimationFrame(keyboard),{signal});
  function changed(){
    if(!valid())return;
    if(!regular())detail='';
    if(!sheet)render();else loop();
  }
  render();
  return {changed,resume:loop,destroy(){
    controller.abort();cancelAnimationFrame(raf);clearTimeout(secondTick);release();
    if(root.contains(document.activeElement))document.activeElement.blur();
    root.remove();app.classList.remove('tc-keyboard');
  }};
}
window.PhoneClock={open,icon};
})();
